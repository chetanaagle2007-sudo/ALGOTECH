import {
  errorResponse,
  generateCorrelationId,
  isUuid,
  jsonResponse,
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
  if (context.request.method !== 'PATCH') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only PATCH requests are accepted.', correlationId, {
      Allow: 'PATCH',
    });
  }

  const auth = await requireAuth(context, correlationId);
  if (!auth.ok) return auth.response;

  const messageId = context.params?.id;
  if (!isUuid(messageId)) {
    return errorResponse(400, 'INVALID_ID', 'Valid message ID is required.', correlationId);
  }

  const { data: msg, error: fetchErr } = await auth.adminClient
    .from('messages')
    .select('id, conversation_id, sender_id, read_at')
    .eq('id', messageId)
    .maybeSingle<{ id: string; conversation_id: string; sender_id: string; read_at: string | null }>();

  if (fetchErr || !msg) {
    return errorResponse(404, 'MESSAGE_NOT_FOUND', 'Message not found.', correlationId);
  }

  const { data: conv } = await auth.adminClient
    .from('conversations')
    .select('id, client_id')
    .eq('id', msg.conversation_id)
    .maybeSingle<{ id: string; client_id: string }>();

  if (!conv || (auth.actor.role !== 'admin' && conv.client_id !== auth.actor.userId)) {
    return errorResponse(403, 'FORBIDDEN', 'Unauthorized conversation read update.', correlationId);
  }

  if (msg.sender_id === auth.actor.userId) {
    return jsonResponse({ ok: true, alreadyHandled: true }, 200, correlationId);
  }

  const nowIso = new Date().toISOString();
  const { error: updateErr } = await auth.adminClient
    .from('messages')
    .update({ read_at: msg.read_at ?? nowIso, read_by: auth.actor.userId })
    .eq('id', msg.id);

  if (updateErr) {
    return errorResponse(500, 'READ_UPDATE_FAILED', 'Unable to mark message read.', correlationId);
  }

  return jsonResponse({ ok: true, readAt: msg.read_at ?? nowIso }, 200, correlationId);
}
