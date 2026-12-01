import {
  errorResponse,
  generateCorrelationId,
  getPaginationParams,
  jsonResponse,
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
  if (context.request.method !== 'GET') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only GET requests are accepted.', correlationId, {
      Allow: 'GET',
    });
  }

  const auth = await requireAuth(context, correlationId);
  if (!auth.ok) return auth.response;

  const { limit, offset } = getPaginationParams(context.request.url);
  const [{ data, error }, { count: unreadCount }] = await Promise.all([
    auth.adminClient
      .from('notifications')
      .select('id, type, title, body, link_path, entity_type, entity_id, read_at, created_at')
      .eq('user_id', auth.actor.userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1),
    auth.adminClient
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', auth.actor.userId)
      .is('read_at', null),
  ]);

  if (error) {
    return errorResponse(500, 'NOTIFICATIONS_LOAD_FAILED', 'Unable to load notifications.', correlationId);
  }

  return jsonResponse(
    {
      ok: true,
      notifications: data ?? [],
      unreadCount: unreadCount ?? 0,
    },
    200,
    correlationId,
  );
}
