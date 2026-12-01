import { validateAttachmentMetadata } from '../../../shared/platform.ts';
import {
  cleanSingleLine,
  errorResponse,
  generateCorrelationId,
  isUuid,
  jsonResponse,
  parseJsonBody,
} from '../../_lib/http.ts';
import {
  requireAuth,
  type PlatformEnv,
  type PlatformTestContext,
} from '../../_lib/supabase.ts';

export async function onRequest(
  context: { request: Request; env: PlatformEnv } & PlatformTestContext,
): Promise<Response> {
  const correlationId = generateCorrelationId();
  if (context.request.method !== 'POST') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only POST requests are accepted.', correlationId, {
      Allow: 'POST',
    });
  }

  const auth = await requireAuth(context, correlationId);
  if (!auth.ok) return auth.response;

  const bodyRes = await parseJsonBody<{
    action?: unknown;
    conversationId?: unknown;
    fileName?: unknown;
    mimeType?: unknown;
    sizeBytes?: unknown;
    objectPath?: unknown;
  }>(context.request, 8192);

  if (!bodyRes.ok) {
    return errorResponse(bodyRes.status, bodyRes.code, bodyRes.message, correlationId);
  }

  const action = cleanSingleLine(bodyRes.data.action, 20) || 'upload-url';
  const conversationId = bodyRes.data.conversationId;
  if (!isUuid(conversationId)) {
    return errorResponse(400, 'VALIDATION_ERROR', 'Valid conversationId is required.', correlationId);
  }

  const { data: conv } = await auth.adminClient
    .from('conversations')
    .select('id, client_id')
    .eq('id', conversationId)
    .maybeSingle<{ id: string; client_id: string }>();

  if (!conv) {
    return errorResponse(404, 'CONVERSATION_NOT_FOUND', 'Conversation not found.', correlationId);
  }
  if (auth.actor.role !== 'admin' && conv.client_id !== auth.actor.userId) {
    return errorResponse(403, 'FORBIDDEN', 'Unauthorized conversation attachment access.', correlationId);
  }

  if (action === 'download-url') {
    const objectPath = cleanSingleLine(bodyRes.data.objectPath, 300);
    if (!objectPath.startsWith(`${conv.client_id}/${conversationId}/`)) {
      return errorResponse(403, 'FORBIDDEN', 'Attachment does not belong to this conversation.', correlationId);
    }

    const { data: signed, error } = await auth.adminClient.storage
      .from('message-attachments')
      .createSignedUrl(objectPath, 120);

    if (error || !signed) {
      return errorResponse(500, 'SIGNED_URL_FAILED', 'Unable to prepare attachment download link.', correlationId);
    }

    return jsonResponse({ ok: true, signedUrl: signed.signedUrl, expiresInSeconds: 120 }, 200, correlationId);
  }

  const fileName = cleanSingleLine(bodyRes.data.fileName, 160);
  const mimeType = cleanSingleLine(bodyRes.data.mimeType, 100);
  const sizeBytes = Number(bodyRes.data.sizeBytes);

  const check = validateAttachmentMetadata({ fileName, mimeType, sizeBytes });
  if ('reason' in check) {
    return errorResponse(400, 'INVALID_ATTACHMENT', check.reason, correlationId);
  }

  const objectPath = `${conv.client_id}/${conversationId}/${crypto.randomUUID()}-${check.sanitizedName}`;
  const { data: signedUpload, error: signErr } = await auth.adminClient.storage
    .from('message-attachments')
    .createSignedUploadUrl(objectPath);

  if (signErr || !signedUpload) {
    return errorResponse(500, 'UPLOAD_URL_FAILED', 'Unable to create private upload URL.', correlationId);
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
