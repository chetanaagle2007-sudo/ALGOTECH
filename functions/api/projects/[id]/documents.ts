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

  const { data: project } = await auth.adminClient
    .from('projects')
    .select('id, client_id')
    .eq('id', projectId)
    .maybeSingle<{ id: string; client_id: string }>();

  if (!project) {
    return errorResponse(404, 'PROJECT_NOT_FOUND', 'Project not found.', correlationId);
  }
  if (auth.actor.role !== 'admin' && project.client_id !== auth.actor.userId) {
    return errorResponse(403, 'FORBIDDEN', 'Unauthorized project document access.', correlationId);
  }

  if (method === 'GET') {
    let docsQuery = auth.adminClient
      .from('project_documents')
      .select('*')
      .eq('project_id', projectId)
      .order('created_at', { ascending: false });

    if (auth.actor.role !== 'admin') {
      docsQuery = docsQuery.eq('client_visible', true);
    }

    const { data: documents, error } = await docsQuery;
    if (error) {
      return errorResponse(500, 'DOCUMENTS_LOAD_FAILED', 'Unable to load project documents.', correlationId);
    }
    return jsonResponse({ ok: true, documents: documents ?? [] }, 200, correlationId);
  }

  const bodyRes = await parseJsonBody<{ documentId?: unknown }>(context.request, 4096);
  if (!bodyRes.ok) {
    return errorResponse(bodyRes.status, bodyRes.code, bodyRes.message, correlationId);
  }

  const documentId = cleanSingleLine(bodyRes.data.documentId, 64);
  if (!isUuid(documentId)) {
    return errorResponse(400, 'INVALID_ID', 'Valid documentId is required.', correlationId);
  }

  let docQuery = auth.adminClient
    .from('project_documents')
    .select('id, object_path, client_visible, title')
    .eq('id', documentId)
    .eq('project_id', projectId);

  if (auth.actor.role !== 'admin') {
    docQuery = docQuery.eq('client_visible', true);
  }

  const { data: doc } = await docQuery.maybeSingle<{
    id: string;
    object_path: string;
    client_visible: boolean;
    title: string;
  }>();

  if (!doc) {
    return errorResponse(404, 'DOCUMENT_NOT_FOUND', 'Document not found or restricted.', correlationId);
  }

  const { data: signed, error: signErr } = await auth.adminClient.storage
    .from('project-documents')
    .createSignedUrl(doc.object_path, 120);

  if (signErr || !signed) {
    return errorResponse(500, 'SIGNED_URL_FAILED', 'Unable to generate secure document download URL.', correlationId);
  }

  return jsonResponse({ ok: true, signedUrl: signed.signedUrl, expiresInSeconds: 120 }, 200, correlationId);
}
