import { stripWrappingQuotes } from '../emailService.ts';
import {
  errorResponse,
  generateCorrelationId,
  getPaginationParams,
  jsonResponse,
} from '../../_lib/http.ts';
import { hasRazorpayCheckoutConfig } from '../../_lib/razorpay.ts';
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

  const { limit, offset } = getPaginationParams(context.request.url);
  const [{ data: payments, error }, { data: events }, { data: refunds }] = await Promise.all([
    auth.adminClient
      .from('payments')
      .select('*')
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1),
    auth.adminClient
      .from('payment_events')
      .select('id, provider, provider_event_id, event_type, payment_id, invoice_id, signature_verified, processed_at')
      .order('processed_at', { ascending: false })
      .limit(50),
    auth.adminClient
      .from('refunds')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50),
  ]);

  if (error) {
    return errorResponse(500, 'PAYMENTS_LOAD_FAILED', 'Unable to load payment records.', correlationId);
  }

  return jsonResponse(
    {
      ok: true,
      payments: payments ?? [],
      events: events ?? [],
      refunds: refunds ?? [],
      razorpayConfigured: hasRazorpayCheckoutConfig(context.env),
      webhookConfigured: Boolean(stripWrappingQuotes(context.env.RAZORPAY_WEBHOOK_SECRET)),
    },
    200,
    correlationId,
  );
}
