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
  isSegregatedUser,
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

  const auth = await requireAuth(context, correlationId, { requireAdmin: true });
  if (!auth.ok) return auth.response;

  const { limit, offset } = getPaginationParams(context.request.url);
  const { data, error, count } = await auth.adminClient
    .from('admin_audit_logs')
    .select('id, actor_user_id, action, target_type, target_id, metadata, created_at', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    return errorResponse(500, 'AUDIT_LOAD_FAILED', 'Unable to load audit logs.', correlationId);
  }

  const includeArchived = shouldIncludeArchivedTest(context.request.url, auth.actor.role);
  const segregated = !includeArchived ? await loadSegregatedTestSets(auth.adminClient) : null;

  const logs = segregated
    ? (data ?? []).filter(
        (l: { id?: unknown; actor_user_id?: unknown }) =>
          !isSegregatedRecord('audit_log', l.id, segregated) &&
          !isSegregatedUser(l.actor_user_id, null, segregated),
      )
    : (data ?? []);

  return jsonResponse({ ok: true, logs, total: segregated ? logs.length : (count ?? 0) }, 200, correlationId);
}
