import {
  isValidProjectStatus,
  isValidProjectTransition,
  MAX_PROJECT_DOCUMENT_BYTES,
  validateAttachmentMetadata,
  type ProjectStatus,
} from '../../../../shared/platform.ts';
import { sendProjectUpdateNotification } from '../../emailNotifications.ts';
import { verifyDocumentBytes } from '../../../_lib/documentIntegrity.ts';
import {
  cleanMultiLine,
  cleanSingleLine,
  errorResponse,
  generateCorrelationId,
  isUuid,
  jsonResponse,
  parseJsonBody,
} from '../../../_lib/http.ts';
import {
  createNotificationRecord,
  requireAuth,
  type PlatformEnv,
  type PlatformTestContext,
} from '../../../_lib/supabase.ts';

export async function onRequest(
  context: {
    request: Request;
    env: PlatformEnv;
    params?: { id?: string };
  } & PlatformTestContext,
): Promise<Response> {
  const correlationId = generateCorrelationId();
  if (context.request.method !== 'PATCH') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only PATCH requests are accepted.', correlationId, {
      Allow: 'PATCH',
    });
  }

  const auth = await requireAuth(context, correlationId, { requireAdmin: true });
  if (!auth.ok) return auth.response;

  const projectId = context.params?.id;
  if (!isUuid(projectId)) {
    return errorResponse(400, 'INVALID_ID', 'Valid project ID is required.', correlationId);
  }

  const { data: project } = await auth.adminClient
    .from('projects')
    .select('id, client_id, title, status')
    .eq('id', projectId)
    .maybeSingle<{ id: string; client_id: string; title: string; status: ProjectStatus }>();

  if (!project) {
    return errorResponse(404, 'PROJECT_NOT_FOUND', 'Project not found.', correlationId);
  }

  const bodyRes = await parseJsonBody<Record<string, unknown>>(context.request, 32768);
  if (!bodyRes.ok) {
    return errorResponse(bodyRes.status, bodyRes.code, bodyRes.message, correlationId);
  }

  const body = bodyRes.data;
  const action = cleanSingleLine(body.action, 40) || 'update_project';
  const portalBase = context.env.PUBLIC_PORTAL_URL || 'https://algotech-website.pages.dev';

  if (action === 'create_document_folder' || action === 'set_document_access') {
    const folderId = body.folderId ?? null;
    if (folderId !== null && !isUuid(folderId)) {
      return errorResponse(400, 'INVALID_FOLDER_ID', 'Valid folder ID is required.', correlationId);
    }
    if (action === 'create_document_folder') {
      const name = cleanSingleLine(body.name, 80);
      if (!name || typeof body.clientVisible !== 'boolean') {
        return errorResponse(400, 'INVALID_FOLDER', 'Folder name and visibility are required.', correlationId);
      }
      const result = await auth.adminClient.rpc('create_document_folder', {
        p_project_id: projectId, p_actor_id: auth.actor.userId, p_parent_id: folderId,
        p_name: name, p_client_visible: body.clientVisible,
      });
      if (result.error || !isUuid(result.data)) return errorResponse(409, 'FOLDER_SAVE_FAILED', 'Unable to create folder. Check the parent and folder name.', correlationId);
      return jsonResponse({ ok: true, folderId: result.data }, 201, correlationId);
    }
    if (!isUuid(body.documentId) || typeof body.accessMode !== 'string' ||
      !['client', 'admin_only', 'restricted'].includes(body.accessMode) || typeof body.grantClient !== 'boolean') {
      return errorResponse(400, 'INVALID_DOCUMENT_ACCESS', 'Valid document access settings are required.', correlationId);
    }
    const result = await auth.adminClient.rpc('set_document_workspace_access', {
      p_project_id: projectId, p_actor_id: auth.actor.userId, p_document_id: body.documentId,
      p_folder_id: folderId, p_access_mode: body.accessMode, p_grant_client: body.grantClient,
    });
    if (result.error?.message === 'Moving this document would remove inherited protection') {
      return errorResponse(409, 'DOCUMENT_INHERITED_PROTECTION', 'This document cannot move to a folder with weaker inherited protection.', correlationId);
    }
    if (result.error || result.data !== true) return errorResponse(409, 'DOCUMENT_ACCESS_SAVE_FAILED', 'Unable to save document settings for this project.', correlationId);
    return jsonResponse({ ok: true }, 200, correlationId);
  }

  if (action === 'upsert_milestone') {
    const milestoneId = isUuid(body.milestoneId) ? body.milestoneId : null;
    if (body.milestoneId != null && !milestoneId) return errorResponse(400, 'INVALID_MILESTONE_ID', 'A valid milestone ID is required.', correlationId);
    const dueDate = body.dueDate == null || body.dueDate === '' ? null : body.dueDate;
    if (dueDate !== null && (typeof dueDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate))) {
      return errorResponse(400, 'INVALID_DUE_DATE', 'Valid milestone due date is required.', correlationId);
    }
    const title = cleanSingleLine(body.title, 180);
    const status = cleanSingleLine(body.status, 30) || 'pending';
    if (!title || !['pending', 'in_progress', 'in_review', 'completed'].includes(status)) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Valid milestone title and status are required.', correlationId);
    }

    const { data: milestone, error } = await auth.adminClient.rpc('save_project_milestone', {
      p_project_id: projectId, p_actor_id: auth.actor.userId, p_milestone_id: milestoneId,
      p_title: title, p_description: cleanMultiLine(body.description, 1000),
      p_deliverable: cleanSingleLine(body.deliverable, 240), p_status: status, p_due_date: dueDate,
    });
    if (error?.code === '22008' || error?.code === '22007') {
      return errorResponse(400, 'INVALID_DUE_DATE', 'Valid milestone due date is required.', correlationId);
    }
    if (error) return errorResponse(500, 'MILESTONE_SAVE_FAILED', 'Unable to save milestone.', correlationId);
    if (!milestone) return errorResponse(404, 'MILESTONE_NOT_FOUND', 'Milestone not found in this project.', correlationId);
    return jsonResponse({ ok: true, milestone }, 200, correlationId);
  }

  if (action === 'upsert_task') {
    const taskId = isUuid(body.taskId) ? body.taskId : null;
    if (body.taskId != null && !taskId) return errorResponse(400, 'INVALID_TASK_ID', 'A valid task ID is required.', correlationId);
    const title = cleanSingleLine(body.title, 180);
    const status = cleanSingleLine(body.status, 30) || 'todo';

    if (!title || !['todo', 'in_progress', 'blocked', 'done'].includes(status)) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Valid task title and status are required.', correlationId);
    }

    const rawMilestoneId = body.milestoneId;
    const milestoneId = isUuid(rawMilestoneId) ? rawMilestoneId : null;

    if (
      rawMilestoneId !== undefined &&
      rawMilestoneId !== null &&
      rawMilestoneId !== '' &&
      !milestoneId
    ) {
      return errorResponse(400, 'INVALID_MILESTONE_ID', 'A valid milestone ID is required.', correlationId);
    }

    if (milestoneId) {
      const { data: milestone, error: milestoneError } = await auth.adminClient
        .from('project_milestones')
        .select('id')
        .eq('id', milestoneId)
        .eq('project_id', projectId)
        .maybeSingle();

      if (milestoneError) {
        return errorResponse(500, 'MILESTONE_LOOKUP_FAILED', 'Unable to verify the selected milestone.', correlationId);
      }

      if (!milestone) {
        return errorResponse(400, 'INVALID_MILESTONE', 'The selected milestone does not belong to this project.', correlationId);
      }
    }

    const payload = {
      project_id: projectId,
      milestone_id: milestoneId,
      title,
      description: cleanMultiLine(body.description, 1000),
      status,
      client_visible: body.clientVisible !== false,
      completed_at: status === 'done' ? new Date().toISOString() : null,
    };
    const query = taskId
      ? auth.adminClient.from('project_tasks').update(payload).eq('id', taskId).eq('project_id', projectId)
      : auth.adminClient.from('project_tasks').insert(payload);

    const { data: task, error } = await query.select('*').single();
    if (error || !task) {
      return errorResponse(500, 'TASK_SAVE_FAILED', 'Unable to save task.', correlationId);
    }

    return jsonResponse({ ok: true, task }, 200, correlationId);
  }

  if (action === 'document_upload_url') {
    const fileName = cleanSingleLine(body.fileName, 160);
    const mimeType = cleanSingleLine(body.mimeType, 100);
    const sizeBytes = body.sizeBytes;
    if (typeof sizeBytes !== 'number' || !Number.isSafeInteger(sizeBytes)) {
      return errorResponse(400, 'INVALID_DOCUMENT', 'Invalid document size.', correlationId);
    }
    const check = validateAttachmentMetadata({
      fileName,
      mimeType,
      sizeBytes,
      maxBytes: MAX_PROJECT_DOCUMENT_BYTES,
    });
    if ('reason' in check) {
      return errorResponse(400, 'INVALID_DOCUMENT', check.reason, correlationId);
    }

    const objectPath = `${project.client_id}/${projectId}/${crypto.randomUUID()}-${check.sanitizedName}`;
    const { data: signedUpload, error: signErr } = await auth.adminClient.storage
      .from('project-documents')
      .createSignedUploadUrl(objectPath);

    if (signErr || !signedUpload) {
      return errorResponse(500, 'UPLOAD_URL_FAILED', 'Unable to generate document upload URL.', correlationId);
    }

    return jsonResponse(
      {
        ok: true,
        objectPath,
        signedUploadUrl: signedUpload.signedUrl,
        token: signedUpload.token,
        sanitizedFileName: check.sanitizedName,
      },
      200,
      correlationId,
    );
  }

  if (action === 'register_document') {
    const versionOf = body.versionOf;
    const expectedVersion = body.expectedVersion;
    const sha256 = body.sha256;
    if ((sha256 !== undefined || versionOf !== undefined) && (typeof sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(sha256))) {
      return errorResponse(400, 'INVALID_DOCUMENT_DIGEST', 'Valid SHA-256 document digest is required.', correlationId);
    }
    if ((versionOf !== undefined || expectedVersion !== undefined) &&
        (!isUuid(versionOf) || typeof expectedVersion !== 'number' || !Number.isInteger(expectedVersion)
          || expectedVersion < 1 || expectedVersion >= 2147483647)) {
      return errorResponse(400, 'INVALID_VERSION', 'Valid document and expected version are required.', correlationId);
    }
    const title = cleanSingleLine(body.title, 180);
    const objectPath = typeof body.objectPath === 'string' ? body.objectPath : '';
    const mimeType = typeof body.mimeType === 'string' ? body.mimeType.toLowerCase() : '';
    const sizeBytes = body.sizeBytes;
    const category = cleanSingleLine(body.category, 30) || 'deliverable';

    if (
      !title ||
      !['deliverable', 'specification', 'contract', 'nda', 'receipt', 'other'].includes(category)
    ) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Valid document title and category are required.', correlationId);
    }

    if (
      typeof sizeBytes !== 'number' ||
      !Number.isSafeInteger(sizeBytes) ||
      sizeBytes < 1 ||
      sizeBytes > MAX_PROJECT_DOCUMENT_BYTES
    ) {
      return errorResponse(400, 'INVALID_DOCUMENT', 'Invalid document size.', correlationId);
    }

    const pathParts = objectPath.split('/');
    const filePart = pathParts[2] ?? '';
    const generatedNameMatch = filePart.match(
      /^([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})-([A-Za-z0-9._-]{1,100})$/i,
    );

    if (
      pathParts.length !== 3 ||
      pathParts[0] !== project.client_id ||
      pathParts[1] !== projectId ||
      !generatedNameMatch
    ) {
      return errorResponse(400, 'INVALID_DOCUMENT_PATH', 'Document storage path is invalid.', correlationId);
    }

    const metadataCheck = validateAttachmentMetadata({
      fileName: generatedNameMatch[2],
      mimeType,
      sizeBytes,
      maxBytes: MAX_PROJECT_DOCUMENT_BYTES,
    });

    if (!metadataCheck.valid || metadataCheck.sanitizedName !== generatedNameMatch[2]) {
      return errorResponse(400, 'INVALID_DOCUMENT', 'Invalid document metadata.', correlationId);
    }

    try {
      const { data: storedFiles, error: storageError } = await auth.adminClient.storage
        .from('project-documents')
        .list(`${project.client_id}/${projectId}`, {
          search: filePart,
          limit: 10,
        });

      if (storageError) {
        return errorResponse(500, 'DOCUMENT_VERIFY_FAILED', 'Unable to verify uploaded document.', correlationId);
      }

      const storedFile = storedFiles?.find(
        (file) => file.name === filePart && typeof file.id === 'string' && file.id.length > 0,
      );

      if (!storedFile) {
        return errorResponse(400, 'DOCUMENT_NOT_UPLOADED', 'Document upload could not be verified.', correlationId);
      }

      const rawStoredSize = storedFile.metadata?.size;
      const storedSize = typeof rawStoredSize === 'number'
        ? rawStoredSize
        : typeof rawStoredSize === 'string' && /^\d+$/.test(rawStoredSize)
          ? Number(rawStoredSize)
          : NaN;

      const storedMimeType = typeof storedFile.metadata?.mimetype === 'string'
        ? storedFile.metadata.mimetype.toLowerCase()
        : '';

      if (
        !Number.isSafeInteger(storedSize) ||
        storedSize !== sizeBytes ||
        storedMimeType !== mimeType
      ) {
        return errorResponse(400, 'DOCUMENT_METADATA_MISMATCH', 'Uploaded document metadata does not match the submitted file.', correlationId);
      }
      if (typeof sha256 === 'string') {
        const readOptions = { signal: context.request.signal, cache: 'no-store', redirect: 'manual' } satisfies RequestInit;
        const { data: stream, error: readError } = await auth.adminClient.storage.from('project-documents')
          .download(objectPath, {}, readOptions).asStream();
        if (readError || !stream) return errorResponse(502, 'DOCUMENT_VERIFY_FAILED', 'Unable to verify document bytes.', correlationId);
        if (!await verifyDocumentBytes(stream, sizeBytes, sha256)) {
          return errorResponse(400, 'DOCUMENT_DIGEST_MISMATCH', 'Uploaded document bytes do not match the selected file.', correlationId);
        }
      }
    } catch {
      return errorResponse(500, 'DOCUMENT_VERIFY_FAILED', 'Unable to verify uploaded document.', correlationId);
    }

    if (versionOf !== undefined) {
      const { data, error } = await auth.adminClient.rpc('append_project_document_version', {
        p_project_id: projectId, p_document_id: versionOf, p_actor_id: auth.actor.userId,
        p_expected_version: expectedVersion, p_object_path: objectPath, p_mime_type: mimeType, p_size_bytes: sizeBytes,
      });
      if (!error && data?.code === 'NOT_FOUND') return errorResponse(404, 'DOCUMENT_NOT_FOUND', 'Document not found.', correlationId);
      if (!error && data?.code === 'STALE_VERSION') return errorResponse(409, 'STALE_VERSION', 'The document changed. Refresh before registering another version.', correlationId);
      if (error || data?.code !== 'APPENDED') return errorResponse(500, 'DOCUMENT_REGISTER_FAILED', 'Unable to register document version.', correlationId);
      return jsonResponse({ ok: true, document: data.document }, 201, correlationId);
    }

    const { data: doc, error } = await auth.adminClient.rpc('register_project_document', {
      p_project_id: projectId,
      p_actor_id: auth.actor.userId,
      p_title: title,
      p_category: category,
      p_object_path: objectPath,
      p_mime_type: mimeType,
      p_size_bytes: sizeBytes,
      p_client_visible: body.clientVisible !== false,
    });

    if (error || !doc) {
      return errorResponse(500, 'DOCUMENT_REGISTER_FAILED', 'Unable to register document.', correlationId);
    }

    if (body.clientVisible !== false) {
      await createNotificationRecord(auth.adminClient, {
        userId: project.client_id,
        type: 'document_uploaded',
        title: `New document on ${project.title}`,
        body: 'A document was shared in your project workspace.',
        linkPath: '/client/projects',
        entityType: 'project',
        entityId: projectId,
      });
    }

    return jsonResponse({ ok: true, document: doc }, 201, correlationId);
  }

  if (action === 'add_update') {
    const summary = cleanMultiLine(body.summary, 2000);
    if (summary.length < 3) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Update summary cannot be empty.', correlationId);
    }

    const result = await auth.adminClient.rpc('update_portal_project', {
      p_project_id: projectId, p_actor_id: auth.actor.userId, p_expected_status: project.status,
      p_changes: {}, p_note: summary, p_announcement: true,
    });
    if (result.error) return errorResponse(500, 'PROJECT_UPDATE_FAILED', 'Unable to post project update.', correlationId);
    if (!result.data) return errorResponse(409, 'PROJECT_CHANGED', 'Refresh the project before applying this update.', correlationId);

    return jsonResponse({ ok: true }, 200, correlationId);
  }

  if (action !== 'update_project') return errorResponse(400, 'INVALID_ACTION', 'Unsupported project action.', correlationId);

  // Project metadata and status transition update.
  const updates: Record<string, unknown> = {};
  let nextStatus: ProjectStatus = project.status;

  if (typeof body.status === 'string') {
    const candidate = cleanSingleLine(body.status, 60);
    if (!isValidProjectStatus(candidate)) {
      return errorResponse(400, 'INVALID_STATUS', 'Unsupported project status.', correlationId);
    }
    if (!isValidProjectTransition(project.status, candidate)) {
      return errorResponse(
        409,
        'INVALID_TRANSITION',
        `Transition from "${project.status}" to "${candidate}" is not permitted.`,
        correlationId,
      );
    }
    nextStatus = candidate;
    updates.status = candidate;
  }

  if (typeof body.overview === 'string') updates.overview = cleanMultiLine(body.overview, 3000);
  if (typeof body.description === 'string') updates.description = cleanMultiLine(body.description, 6000);
  if (typeof body.targetEndDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.targetEndDate)) {
    updates.target_end_date = body.targetEndDate;
  }

  if (Object.keys(updates).length === 0) {
    return errorResponse(400, 'NO_CHANGES', 'No valid project fields provided.', correlationId);
  }

  const note = cleanMultiLine(body.note, 500);
  const { data: updated, error: updateErr } = await auth.adminClient.rpc('update_portal_project', {
    p_project_id: projectId, p_actor_id: auth.actor.userId, p_expected_status: project.status,
    p_changes: updates, p_note: note, p_announcement: false,
  });
  if (updateErr) return errorResponse(500, 'PROJECT_UPDATE_FAILED', 'Unable to update project.', correlationId);
  if (!updated) return errorResponse(409, 'PROJECT_CHANGED', 'Refresh the project before applying this update.', correlationId);

  if (nextStatus !== project.status) {
    const { data: client } = await auth.adminClient
      .from('profiles')
      .select('email, full_name')
      .eq('id', project.client_id)
      .maybeSingle<{ email: string; full_name: string }>();

    if (client?.email) {
      await sendProjectUpdateNotification({
        env: context.env,
        recipientEmail: client.email,
        recipientName: client.full_name || 'Client',
        projectTitle: project.title,
        statusLabel: nextStatus,
        updateSummary: note || `Status updated from ${project.status} to ${nextStatus}.`,
        portalUrl: `${portalBase}/client/projects`,
        correlationId,
      });
    }
  }

  return jsonResponse({ ok: true, project: updated }, 200, correlationId);
}
