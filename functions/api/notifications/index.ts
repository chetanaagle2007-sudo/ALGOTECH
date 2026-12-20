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
import {
  isSegregatedRecord,
  loadSegregatedTestSets,
  shouldIncludeArchivedTest,
} from '../../_lib/testDataSegregation.ts';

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

  const includeArchived = shouldIncludeArchivedTest(context.request.url, auth.actor.role);
  const segregated = !includeArchived ? await loadSegregatedTestSets(auth.adminClient) : null;

  const notifications = segregated
    ? (data ?? []).filter((n: { id?: unknown }) => !isSegregatedRecord('notification', n.id, segregated))
    : (data ?? []);
  const segregatedUnreadInList = segregated
    ? (data ?? []).filter((n: { id?: unknown; read_at?: unknown }) => isSegregatedRecord('notification', n.id, segregated) && !n.read_at).length
    : 0;
  const adjustedUnread = Math.max(0, (unreadCount ?? 0) - segregatedUnreadInList);

  return jsonResponse(
    {
      ok: true,
      notifications,
      unreadCount: adjustedUnread,
    },
    200,
    correlationId,
  );
}
