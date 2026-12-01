import { hasRazorpayCheckoutConfig } from '../../_lib/razorpay.ts';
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
  let query = auth.adminClient
    .from('invoices')
    .select(
      'id, invoice_number, client_id, project_id, proposal_id, invoice_kind, currency, subtotal_minor, tax_minor, total_minor, paid_minor, refunded_minor, due_date, status, issued_at, paid_at, created_at',
      { count: 'exact' },
    )
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (auth.actor.role !== 'admin') {
    query = query.eq('client_id', auth.actor.userId).neq('status', 'draft');
  }

  const { data: invoices, error, count } = await query;
  if (error) {
    return errorResponse(500, 'INVOICES_LOAD_FAILED', 'Unable to load invoices.', correlationId);
  }

  return jsonResponse(
    {
      ok: true,
      invoices: invoices ?? [],
      total: count ?? 0,
      razorpayConfigured: hasRazorpayCheckoutConfig(context.env),
    },
    200,
    correlationId,
  );
}
