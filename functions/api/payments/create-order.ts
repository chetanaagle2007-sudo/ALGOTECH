import { stripWrappingQuotes } from '../emailService.ts';
import {
  errorResponse,
  generateCorrelationId,
  isUuid,
  jsonResponse,
  parseJsonBody,
} from '../../_lib/http.ts';
import {
  createRazorpayOrder,
  hasRazorpayCheckoutConfig,
} from '../../_lib/razorpay.ts';
import {
  requireAuth,
  type PlatformEnv,
  type PlatformTestContext,
} from '../../_lib/supabase.ts';

export async function onRequest(
  context: {
    request: Request;
    env: PlatformEnv;
    fetchImpl?: typeof fetch;
  } & PlatformTestContext,
): Promise<Response> {
  const correlationId = generateCorrelationId();
  if (context.request.method !== 'POST') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only POST requests are accepted.', correlationId, {
      Allow: 'POST',
    });
  }

  const auth = await requireAuth(context, correlationId);
  if (!auth.ok) return auth.response;

  if (!hasRazorpayCheckoutConfig(context.env)) {
    return errorResponse(
      503,
      'PAYMENT_NOT_CONFIGURED',
      'Online payment checkout is not enabled on this deployment yet because Razorpay credentials are not configured.',
      correlationId,
    );
  }

  const bodyRes = await parseJsonBody<{ invoiceId?: unknown; amountMinor?: unknown }>(context.request, 4096);
  if (!bodyRes.ok) {
    return errorResponse(bodyRes.status, bodyRes.code, bodyRes.message, correlationId);
  }

  const invoiceId = bodyRes.data.invoiceId;
  if (!isUuid(invoiceId)) {
    return errorResponse(400, 'INVALID_ID', 'Valid invoiceId is required.', correlationId);
  }

  const { data: invoice } = await auth.adminClient
    .from('invoices')
    .select('id, invoice_number, client_id, currency, total_minor, paid_minor, status')
    .eq('id', invoiceId)
    .maybeSingle<{
      id: string;
      invoice_number: string;
      client_id: string;
      currency: string;
      total_minor: number;
      paid_minor: number;
      status: string;
    }>();

  if (!invoice) {
    return errorResponse(404, 'INVOICE_NOT_FOUND', 'Invoice not found.', correlationId);
  }
  if (invoice.client_id !== auth.actor.userId && auth.actor.role !== 'admin') {
    return errorResponse(403, 'FORBIDDEN', 'Unauthorized invoice payment initiation.', correlationId);
  }
  if (!['issued', 'partially_paid', 'overdue'].includes(invoice.status)) {
    return errorResponse(
      409,
      'INVOICE_NOT_PAYABLE',
      `Invoice in status "${invoice.status}" cannot accept payment.`,
      correlationId,
    );
  }

  const remainingMinor = Math.max(0, Number(invoice.total_minor) - Number(invoice.paid_minor));
  if (remainingMinor <= 0) {
    return errorResponse(409, 'INVOICE_ALREADY_PAID', 'Invoice has no remaining balance.', correlationId);
  }

  const requestedMinor =
    bodyRes.data.amountMinor != null ? Math.trunc(Number(bodyRes.data.amountMinor)) : remainingMinor;
  if (!Number.isInteger(requestedMinor) || requestedMinor <= 0 || requestedMinor > remainingMinor) {
    return errorResponse(
      400,
      'INVALID_AMOUNT',
      'Payment amount must be greater than zero and cannot exceed remaining invoice balance.',
      correlationId,
    );
  }

  const keyId = stripWrappingQuotes(context.env.RAZORPAY_KEY_ID);
  const keySecret = stripWrappingQuotes(context.env.RAZORPAY_KEY_SECRET);

  try {
    const order = await createRazorpayOrder({
      keyId,
      keySecret,
      amountMinor: requestedMinor,
      currency: invoice.currency,
      receipt: invoice.invoice_number,
      notes: {
        invoice_id: invoice.id,
        client_id: invoice.client_id,
      },
      fetchImpl: context.fetchImpl,
    });

    const { data: paymentRow, error: insertErr } = await auth.adminClient
      .from('payments')
      .insert({
        invoice_id: invoice.id,
        client_id: invoice.client_id,
        provider: 'razorpay',
        provider_order_id: order.id,
        currency: order.currency,
        amount_minor: order.amount,
        status: 'created',
      })
      .select('id, provider_order_id, currency, amount_minor, status')
      .single();

    if (insertErr || !paymentRow) {
      return errorResponse(500, 'PAYMENT_RECORD_FAILED', 'Unable to persist payment order.', correlationId);
    }

    return jsonResponse(
      {
        ok: true,
        keyId,
        orderId: order.id,
        amountMinor: order.amount,
        currency: order.currency,
        payment: paymentRow,
      },
      201,
      correlationId,
    );
  } catch {
    return errorResponse(502, 'PAYMENT_ORDER_FAILED', 'Unable to create payment order with Razorpay.', correlationId);
  }
}
