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

  const targetId = context.params?.id;
  const nowIso = new Date().toISOString();

  if (targetId === 'all') {
    const { error } = await auth.adminClient
      .from('notifications')
      .update({ read_at: nowIso })
      .eq('user_id', auth.actor.userId)
      .is('read_at', null);

    if (error) {
      return errorResponse(500, 'NOTIFICATION_UPDATE_FAILED', 'Unable to mark notifications read.', correlationId);
    }
    return jsonResponse({ ok: true, readAt: nowIso }, 200, correlationId);
  }

  if (!isUuid(targetId)) {
    return errorResponse(400, 'INVALID_ID', 'Valid notification ID is required.', correlationId);
  }

  const { data, error } = await auth.adminClient
    .from('notifications')
    .update({ read_at: nowIso })
    .eq('id', targetId)
    .eq('user_id', auth.actor.userId)
    .select('id, read_at')
    .maybeSingle();

  if (error || !data) {
    return errorResponse(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found.', correlationId);
  }

  return jsonResponse({ ok: true, notification: data }, 200, correlationId);
}
