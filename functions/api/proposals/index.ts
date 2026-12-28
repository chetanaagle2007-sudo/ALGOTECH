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

  const auth = await requireAuth(context, correlationId);
  if (!auth.ok) return auth.response;

  const { limit, offset } = getPaginationParams(context.request.url);

  let query = auth.adminClient
    .from('proposals')
    .select(
      'id, client_id, enquiry_id, current_version, title, overview, currency, total_minor, advance_amount_minor, estimated_delivery, status, accepted_version, accepted_at, expires_at, created_at, updated_at',
      { count: 'exact' },
    )
    .order('updated_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (auth.actor.role !== 'admin') {
    query = query.eq('client_id', auth.actor.userId).neq('status', 'draft');
  }

  const { data, error, count } = await query;
  if (error) {
    return errorResponse(500, 'PROPOSALS_LOAD_FAILED', 'Unable to load proposals.', correlationId);
  }

  const includeArchived = shouldIncludeArchivedTest(context.request.url, auth.actor.role);
  const segregated = !includeArchived && auth.actor.role === 'admin'
    ? await loadSegregatedTestSets(auth.adminClient)
    : null;

  const proposals = segregated
    ? (data ?? []).filter(
        (p: { id?: unknown; client_id?: unknown }) =>
          !isSegregatedRecord('proposal', p.id, segregated) &&
          !isSegregatedUser(p.client_id, null, segregated),
      )
    : (data ?? []);

  return jsonResponse(
    {
      ok: true,
      proposals,
      total: segregated ? proposals.length : (count ?? 0),
    },
    200,
    correlationId,
  );
}
