import { hasRazorpayCheckoutConfig } from '../../../_lib/razorpay.ts';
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
  if (context.request.method !== 'GET') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only GET requests are accepted.', correlationId, {
      Allow: 'GET',
    });
  }

  const auth = await requireAuth(context, correlationId);
  if (!auth.ok) return auth.response;

  const invoiceId = context.params?.id;
  if (!isUuid(invoiceId)) {
    return errorResponse(400, 'INVALID_ID', 'Valid invoice ID is required.', correlationId);
  }

  const { data: invoice } = await auth.adminClient
    .from('invoices')
    .select('*')
    .eq('id', invoiceId)
    .maybeSingle<{ id: string; client_id: string; status: string; [key: string]: unknown }>();

  if (!invoice) {
    return errorResponse(404, 'INVOICE_NOT_FOUND', 'Invoice not found.', correlationId);
  }
  if (auth.actor.role !== 'admin' && (invoice.client_id !== auth.actor.userId || invoice.status === 'draft')) {
    return errorResponse(403, 'FORBIDDEN', 'Unauthorized invoice access.', correlationId);
  }

  const [{ data: items }, { data: payments }, { data: refunds }, { data: settings }] = await Promise.all([
    auth.adminClient
      .from('invoice_items')
      .select('*')
      .eq('invoice_id', invoiceId)
      .order('sort_order', { ascending: true }),
    auth.adminClient
      .from('payments')
      .select('id, provider, provider_order_id, provider_payment_id, currency, amount_minor, status, method, receipt_number, verified_at, failure_reason, created_at')
      .eq('invoice_id', invoiceId)
      .order('created_at', { ascending: false }),
    auth.adminClient
      .from('refunds')
      .select('id, payment_id, currency, amount_minor, reason, status, created_at')
      .eq('invoice_id', invoiceId)
      .order('created_at', { ascending: false }),
    auth.adminClient
      .from('billing_settings')
      .select('business_display_name, tax_registration_label, tax_registration_id')
      .eq('id', 'default')
      .maybeSingle(),
  ]);

  return jsonResponse(
    {
      ok: true,
      invoice,
      items: items ?? [],
      payments: payments ?? [],
      refunds: refunds ?? [],
      billingSettings: settings ?? null,
      razorpayConfigured: hasRazorpayCheckoutConfig(context.env),
    },
    200,
    correlationId,
  );
}
