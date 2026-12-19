import {
  ALLOWED_ATTACHMENT_MIME_TYPES,
  MAX_PROJECT_DOCUMENT_BYTES,
  sanitizeStorageFileName,
} from '../../../../shared/platform.ts';
import {
  cleanSingleLine,
  errorResponse,
  generateCorrelationId,
  isUuid,
  jsonResponse,
  parseJsonBody,
} from '../../../_lib/http.ts';
import {
  requireAuth,
  type PlatformEnv,
  type PlatformTestContext,
} from '../../../_lib/supabase.ts';
import {
  getAuthorizedProjectDocumentForDownload,
  listAuthorizedProjectDocuments,
} from '../../../_lib/projectDocuments.ts';

export async function onRequest(
  context: {
    request: Request;
    env: PlatformEnv;
    params?: { id?: string };
  } & PlatformTestContext,
): Promise<Response> {
  const correlationId = generateCorrelationId();
  const method = context.request.method;

  if (method !== 'GET' && method !== 'POST') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only GET and POST requests are accepted.', correlationId, {
      Allow: 'GET, POST',
    });
  }

  const auth = await requireAuth(context, correlationId);
  if (!auth.ok) return auth.response;

  const projectId = context.params?.id;
  if (!isUuid(projectId)) {
    return errorResponse(400, 'INVALID_ID', 'Valid project ID is required.', correlationId);
  }

  const { data: project, error: projectError } = await auth.adminClient
    .from('projects')
    .select('id, client_id')
    .eq('id', projectId)
    .maybeSingle<{ id: string; client_id: string }>();

  if (projectError) {
    return errorResponse(500, 'PROJECT_LOOKUP_FAILED', 'Unable to verify project access.', correlationId);
  }

  if (!project) {
    return errorResponse(404, 'PROJECT_NOT_FOUND', 'Project not found.', correlationId);
  }

  if (auth.actor.role !== 'admin' && project.client_id !== auth.actor.userId) {
    return errorResponse(403, 'FORBIDDEN', 'Unauthorized project document access.', correlationId);
  }

  if (method === 'GET') {
    const historyId = new URL(context.request.url).searchParams.get('history');
    if (historyId !== null) {
      if (!isUuid(historyId)) return errorResponse(400, 'INVALID_ID', 'Valid documentId is required.', correlationId);
      const { data, error } = await auth.adminClient.rpc('list_authorized_document_versions', {
        p_project_id: projectId, p_document_id: historyId, p_actor_id: auth.actor.userId,
      });
      if (error) return errorResponse(500, 'DOCUMENTS_LOAD_FAILED', 'Unable to load document history.', correlationId);
      if (!Array.isArray(data)) return errorResponse(404, 'DOCUMENT_NOT_FOUND', 'Document not found or restricted.', correlationId);
      return jsonResponse({ ok: true, versions: data }, 200, correlationId);
    }
    const result = await listAuthorizedProjectDocuments(
      auth.adminClient,
      projectId,
      auth.actor,
    );

    if (result.error || !result.documents) {
      return errorResponse(500, 'DOCUMENTS_LOAD_FAILED', 'Unable to load project documents.', correlationId);
    }

    if (auth.actor.role === 'admin' && new URL(context.request.url).searchParams.get('workspace') === '1') {
      const [folders, grants] = await Promise.all([
        auth.adminClient.from('project_document_folders').select('id,parent_folder_id,name,client_visible')
          .eq('project_id', projectId).order('name').order('id').limit(250),
        auth.adminClient.from('project_document_access').select('document_id')
          .eq('project_id', projectId).eq('user_id', project.client_id).limit(1000),
      ]);
      if (folders.error || grants.error) return errorResponse(500, 'DOCUMENTS_LOAD_FAILED', 'Unable to load document workspace.', correlationId);
      return jsonResponse({ ok: true, documents: result.documents, folders: folders.data,
        grantedDocumentIds: grants.data?.map((grant) => grant.document_id) ?? [] }, 200, correlationId);
    }
    return jsonResponse({ ok: true, documents: result.documents }, 200, correlationId);
  }

  const bodyRes = await parseJsonBody<{ documentId?: unknown; version?: unknown }>(context.request, 4096);
  if (!bodyRes.ok) {
    return errorResponse(bodyRes.status, bodyRes.code, bodyRes.message, correlationId);
  }

  const documentId = cleanSingleLine(bodyRes.data.documentId, 64);
  if (!isUuid(documentId)) {
    return errorResponse(400, 'INVALID_ID', 'Valid documentId is required.', correlationId);
  }
  const requestedVersion = bodyRes.data.version;
  if (requestedVersion !== undefined && (typeof requestedVersion !== 'number'
    || !Number.isInteger(requestedVersion) || requestedVersion < 1 || requestedVersion > 2147483647)) {
    return errorResponse(400, 'INVALID_VERSION', 'Valid document version is required.', correlationId);
  }

  const result = await getAuthorizedProjectDocumentForDownload(
    auth.adminClient,
    projectId,
    documentId,
    auth.actor,
    requestedVersion,
  ).catch((error: unknown) => ({ document: null, error }));

  if (result.error) {
    return errorResponse(500, 'DOCUMENT_LOOKUP_FAILED', 'Unable to verify document access.', correlationId);
  }

  if (!result.document) {
    return errorResponse(404, 'DOCUMENT_NOT_FOUND', 'Document not found or restricted.', correlationId);
  }

  const { object_path: objectPath, mime_type: mimeType, current_version: version, size_bytes: expectedSize } = result.document;
  const [owner, storedProject, storedName, extra] = objectPath.split('/');
  if (owner !== project.client_id || !isUuid(storedProject) || storedProject.toLowerCase() !== projectId.toLowerCase()
    || extra !== undefined
    || !storedName || storedName === '.' || storedName === '..'
    || !/^[A-Za-z0-9._-]{1,160}$/.test(storedName)) {
    return errorResponse(404, 'DOCUMENT_NOT_FOUND', 'Document not found or restricted.', correlationId);
  }

  let stream: ReadableStream<Uint8Array> | null = null;
  try {
    const storageRequest = {
      signal: context.request.signal,
      cache: 'no-store',
      redirect: 'manual',
    } satisfies RequestInit;
    const { data, error } = await auth.adminClient.storage.from('project-documents')
      .download(objectPath, {}, storageRequest)
      .asStream();
    if (!error) stream = data;
  } catch {
    // Storage failures are returned without upstream details.
  }

  if (!stream) {
    return errorResponse(502, 'DOCUMENT_RETRIEVAL_FAILED', 'Unable to retrieve the document.', correlationId);
  }

  // Storage may take time to open the body. Keep it private until a fresh
  // authorization decision confirms the same document version and object.
  const current = await getAuthorizedProjectDocumentForDownload(
    auth.adminClient, projectId, documentId, auth.actor, requestedVersion,
  ).catch((error: unknown) => ({ document: null, error }));
  if (current.error || current.document?.object_path !== objectPath
    || current.document.current_version !== version || current.document.mime_type !== mimeType
    || current.document.size_bytes !== expectedSize || (expectedSize ?? 0) > MAX_PROJECT_DOCUMENT_BYTES) {
    void stream.cancel().catch(() => undefined);
    return current.error
      ? errorResponse(500, 'DOCUMENT_LOOKUP_FAILED', 'Unable to verify document access.', correlationId)
      : errorResponse(404, 'DOCUMENT_NOT_FOUND', 'Document not found or restricted.', correlationId);
  }

  let bytes = 0;
  const body = stream.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      bytes += chunk.byteLength;
      if (bytes > (expectedSize ?? MAX_PROJECT_DOCUMENT_BYTES)) {
        controller.error(new Error('Document exceeded its size limit.'));
        return;
      }
      controller.enqueue(chunk);
    },
    flush(controller) {
      if (expectedSize !== undefined && bytes !== expectedSize) controller.error(new Error('Document length mismatch.'));
    },
  }));
  const originalName = storedName.slice(37);
  const safeName = isUuid(storedName.slice(0, 36)) && storedName[36] === '-' && originalName
    ? sanitizeStorageFileName(originalName)
    : sanitizeStorageFileName(storedName);
  return new Response(body, {
    headers: {
      'Cache-Control': 'private, no-store, max-age=0',
      'Content-Disposition': `attachment; filename="${/^\.+$/.test(safeName) ? 'document' : safeName}"`,
      'Content-Type': ALLOWED_ATTACHMENT_MIME_TYPES.has(mimeType) ? mimeType : 'application/octet-stream',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'X-Content-Type-Options': 'nosniff',
      'X-Correlation-Id': correlationId,
    },
  });
}
