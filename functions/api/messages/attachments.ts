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

  const action = bodyRes.data.action === undefined ? 'upload-url' : bodyRes.data.action;
  if (action !== 'upload-url' && action !== 'download-url') {
    return errorResponse(400, 'INVALID_ACTION', 'Unsupported attachment action.', correlationId);
  }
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
    const objectPath = typeof bodyRes.data.objectPath === 'string' ? bodyRes.data.objectPath : '';
    const parts = objectPath.split('/');
    const filePart = parts[2] ?? '';
    if (
      parts.length !== 3 || parts[0] !== conv.client_id || parts[1] !== conversationId ||
      !/^[A-Za-z0-9._-]{1,160}$/.test(filePart) || filePart === '.' || filePart === '..'
    ) {
      return errorResponse(403, 'FORBIDDEN', 'Attachment does not belong to this conversation.', correlationId);
    }

    // Only issue download links for files registered against this conversation.
    const { data: attachment, error: attachmentErr } = await auth.adminClient
      .from('message_attachments')
      .select('id')
      .eq('conversation_id', conversationId)
      .eq('bucket_id', 'message-attachments')
      .eq('object_path', objectPath)
      .maybeSingle();

    if (attachmentErr) {
      return errorResponse(500, 'ATTACHMENT_LOOKUP_FAILED', 'Unable to verify attachment.', correlationId);
    }

    if (!attachment) {
      return errorResponse(404, 'ATTACHMENT_NOT_FOUND', 'Registered attachment not found.', correlationId);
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
  const sizeBytes = bodyRes.data.sizeBytes;
  if (typeof sizeBytes !== 'number' || !Number.isSafeInteger(sizeBytes)) {
    return errorResponse(400, 'INVALID_ATTACHMENT', 'Invalid attachment size.', correlationId);
  }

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
