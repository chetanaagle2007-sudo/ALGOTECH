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
  const { data, error, count } = await auth.adminClient
    .from('enquiries')
    .select(
      'id, form_type, full_name, email, company_name, country, service_required, subject_or_title, details, currency, budget_range, expected_timeline, status, created_at',
      { count: 'exact' },
    )
    .eq('client_id', auth.actor.userId)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    return errorResponse(500, 'ENQUIRIES_LOAD_FAILED', 'Unable to load enquiries.', correlationId);
  }

  return jsonResponse(
    {
      ok: true,
      enquiries: data ?? [],
      total: count ?? 0,
      limit,
      offset,
    },
    200,
    correlationId,
  );
}
