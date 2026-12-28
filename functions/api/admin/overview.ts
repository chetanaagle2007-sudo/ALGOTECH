import {
  errorResponse,
  generateCorrelationId,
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

  const auth = await requireAuth(context, correlationId, { requireAdmin: true });
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.adminClient.rpc('admin_operational_overview');
  if (error || !data?.metrics || !Array.isArray(data.recentAuditLogs)) {
    return errorResponse(500, 'OVERVIEW_LOAD_FAILED', 'Unable to verify dashboard metrics.', correlationId);
  }
  return jsonResponse({ ok: true, metrics: data.metrics, recentAuditLogs: data.recentAuditLogs }, 200, correlationId);
}
