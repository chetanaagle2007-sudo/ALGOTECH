import {
  isValidProjectStatus,
  isValidProjectTransition,
  MAX_PROJECT_DOCUMENT_BYTES,
  validateAttachmentMetadata,
  type ProjectStatus,
} from '../../../../shared/platform.ts';
import { sendProjectUpdateNotification } from '../../emailNotifications.ts';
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
  recordAdminAuditLog,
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

  if (action === 'upsert_milestone') {
    const milestoneId = isUuid(body.milestoneId) ? body.milestoneId : null;
    const title = cleanSingleLine(body.title, 180);
    const status = cleanSingleLine(body.status, 30) || 'pending';
    if (!title || !['pending', 'in_progress', 'in_review', 'completed'].includes(status)) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Valid milestone title and status are required.', correlationId);
    }

    const payload = {
      project_id: projectId,
      title,
      description: cleanMultiLine(body.description, 1000),
      deliverable: cleanSingleLine(body.deliverable, 240),
      status,
      due_date: typeof body.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.dueDate) ? body.dueDate : null,
      completed_at: status === 'completed' ? new Date().toISOString() : null,
    };

    const query = milestoneId
      ? auth.adminClient.from('project_milestones').update(payload).eq('id', milestoneId).eq('project_id', projectId)
      : auth.adminClient.from('project_milestones').insert(payload);

    const { data: milestone, error } = await query.select('*').single();
    if (error || !milestone) {
      return errorResponse(500, 'MILESTONE_SAVE_FAILED', 'Unable to save milestone.', correlationId);
    }

    await auth.adminClient.from('project_activity').insert({
      project_id: projectId,
      actor_id: auth.actor.userId,
      actor_role: 'admin',
      activity_type: status === 'completed' ? 'milestone_completed' : 'milestone_updated',
      summary: `Milestone "${title}" marked ${status.replace('_', ' ')}.`,
    });

    await createNotificationRecord(auth.adminClient, {
      userId: project.client_id,
      type: 'milestone_updated',
      title: `${project.title}: Milestone update`,
      body: `"${title}" is now ${status.replace('_', ' ')}.`,
      linkPath: '/client/projects',
      entityType: 'project',
      entityId: projectId,
    });

    return jsonResponse({ ok: true, milestone }, 200, correlationId);
  }

  if (action === 'upsert_task') {
    const taskId = isUuid(body.taskId) ? body.taskId : null;
    const title = cleanSingleLine(body.title, 180);
    const status = cleanSingleLine(body.status, 30) || 'todo';
    if (!title || !['todo', 'in_progress', 'blocked', 'done'].includes(status)) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Valid task title and status are required.', correlationId);
    }

    const payload = {
      project_id: projectId,
      milestone_id: isUuid(body.milestoneId) ? body.milestoneId : null,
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
    const sizeBytes = Number(body.sizeBytes);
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
    const title = cleanSingleLine(body.title, 180);
    const objectPath = cleanSingleLine(body.objectPath, 300);
    const mimeType = cleanSingleLine(body.mimeType, 100);
    const sizeBytes = Math.trunc(Number(body.sizeBytes));
    const category = cleanSingleLine(body.category, 30) || 'deliverable';

    if (
      !title ||
      !objectPath.startsWith(`${project.client_id}/${projectId}/`) ||
      !['deliverable', 'specification', 'contract', 'nda', 'receipt', 'other'].includes(category)
    ) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Valid document title, path, and category are required.', correlationId);
    }

    const { data: doc, error } = await auth.adminClient
      .from('project_documents')
      .insert({
        project_id: projectId,
        uploaded_by: auth.actor.userId,
        uploader_role: 'admin',
        category,
        title,
        object_path: objectPath,
        mime_type: mimeType,
        size_bytes: sizeBytes,
        client_visible: body.clientVisible !== false,
      })
      .select('*')
      .single();

    if (error || !doc) {
      return errorResponse(500, 'DOCUMENT_REGISTER_FAILED', 'Unable to register document.', correlationId);
    }

    await auth.adminClient.from('project_activity').insert({
      project_id: projectId,
      actor_id: auth.actor.userId,
      actor_role: 'admin',
      activity_type: 'document_uploaded',
      summary: `Document added (${category}): ${title}`,
    });

    if (body.clientVisible !== false) {
      await createNotificationRecord(auth.adminClient, {
        userId: project.client_id,
        type: 'document_uploaded',
        title: `New document on ${project.title}`,
        body: `${title} (${category}) is available in your project workspace.`,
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

    await auth.adminClient.from('project_activity').insert({
      project_id: projectId,
      actor_id: auth.actor.userId,
      actor_role: 'admin',
      activity_type: 'admin_update',
      summary,
    });

    await createNotificationRecord(auth.adminClient, {
      userId: project.client_id,
      type: 'project_update',
      title: `Update on ${project.title}`,
      body: summary.slice(0, 140),
      linkPath: '/client/projects',
      entityType: 'project',
      entityId: projectId,
    });

    return jsonResponse({ ok: true }, 200, correlationId);
  }

  // Default: project metadata & status transition update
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
    if (candidate === 'Completed') updates.completed_at = new Date().toISOString();
    if (candidate === 'Delivered') updates.delivered_at = new Date().toISOString();
  }

  if (typeof body.overview === 'string') updates.overview = cleanMultiLine(body.overview, 3000);
  if (typeof body.description === 'string') updates.description = cleanMultiLine(body.description, 6000);
  if (typeof body.targetEndDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.targetEndDate)) {
    updates.target_end_date = body.targetEndDate;
  }

  if (Object.keys(updates).length === 0) {
    return errorResponse(400, 'NO_CHANGES', 'No valid project fields provided.', correlationId);
  }

  const { data: updated, error: updateErr } = await auth.adminClient
    .from('projects')
    .update(updates)
    .eq('id', projectId)
    .select('*')
    .single();

  if (updateErr || !updated) {
    return errorResponse(500, 'PROJECT_UPDATE_FAILED', 'Unable to update project.', correlationId);
  }

  const statusChanged = nextStatus !== project.status;
  const note = cleanMultiLine(body.note, 500);

  await auth.adminClient.from('project_activity').insert({
    project_id: projectId,
    actor_id: auth.actor.userId,
    actor_role: 'admin',
    activity_type: statusChanged ? 'status_changed' : 'project_updated',
    summary: statusChanged
      ? `Status changed from "${project.status}" to "${nextStatus}".${note ? ` ${note}` : ''}`
      : note || 'Project details updated by administrator.',
    metadata: statusChanged ? { from: project.status, to: nextStatus } : {},
  });

  await recordAdminAuditLog(auth.adminClient, {
    actorUserId: auth.actor.userId,
    action: statusChanged ? 'project_status_changed' : 'project_updated',
    targetType: 'project',
    targetId: projectId,
    metadata: updates,
  });

  if (statusChanged) {
    await createNotificationRecord(auth.adminClient, {
      userId: project.client_id,
      type: 'project_status_changed',
      title: `${project.title} → ${nextStatus}`,
      body: note || `Project status moved from ${project.status} to ${nextStatus}.`,
      linkPath: '/client/projects',
      entityType: 'project',
      entityId: projectId,
    });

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
