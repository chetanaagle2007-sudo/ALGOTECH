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

  const requested = bodyRes.data.amountMinor;
  if (requested !== undefined &&
      (typeof requested !== 'number' || !Number.isSafeInteger(requested) || requested <= 0)) {
    return errorResponse(400, 'INVALID_AMOUNT', 'Payment amount must be a positive integer in minor currency units.', correlationId);
  }

  type ReservedPayment = {
    id: string; invoice_id: string; client_id: string; provider_order_id: string | null;
    currency: string; amount_minor: number; status: string;
  };
  type Reservation = { code: string; payment?: ReservedPayment };
  const unavailable = () => errorResponse(503, 'PAYMENT_RECONCILIATION_REQUIRED',
    'Payment order is not ready. Do not start another payment; contact support if this persists.', correlationId);
  const keyId = stripWrappingQuotes(context.env.RAZORPAY_KEY_ID);
  const keySecret = stripWrappingQuotes(context.env.RAZORPAY_KEY_SECRET);

  try {
    const { data, error } = await auth.adminClient.rpc('reserve_razorpay_order', {
      p_invoice_id: invoiceId, p_actor_id: auth.actor.userId, p_amount_minor: requested ?? null,
    });
    if (error || !data) return unavailable();
    const reservation = data as Reservation;
    if (reservation.code === 'NOT_FOUND') return errorResponse(404, 'INVOICE_NOT_FOUND', 'Invoice not found.', correlationId);
    if (reservation.code === 'FORBIDDEN') return errorResponse(403, 'FORBIDDEN', 'Unauthorized payment initiation.', correlationId);
    if (reservation.code === 'NOT_PAYABLE') return errorResponse(409, 'INVOICE_NOT_PAYABLE', 'Invoice cannot accept payment.', correlationId);
    if (reservation.code === 'INVALID_AMOUNT') return errorResponse(400, 'INVALID_AMOUNT', 'Payment exceeds available invoice balance.', correlationId);
    if (reservation.code === 'BUSY') return errorResponse(409, 'PAYMENT_ORDER_IN_PROGRESS', 'An existing payment order must be reconciled before starting another.', correlationId);
    const payment = reservation.payment;
    if (!payment || !isUuid(payment.id) || payment.invoice_id !== invoiceId || !isUuid(payment.client_id) ||
        (auth.actor.role !== 'admin' && payment.client_id !== auth.actor.userId) ||
        !Number.isSafeInteger(payment.amount_minor) || payment.amount_minor <= 0 ||
        !/^[A-Z]{3}$/.test(payment.currency)) return unavailable();

    if (reservation.code === 'REUSE' && typeof payment.provider_order_id === 'string' &&
        /^order_[A-Za-z0-9_]+$/.test(payment.provider_order_id) && ['created', 'failed'].includes(payment.status)) {
      return jsonResponse({ ok: true, keyId, orderId: payment.provider_order_id,
        amountMinor: payment.amount_minor, currency: payment.currency, payment }, 200, correlationId);
    }
    if (reservation.code !== 'RESERVED' || payment.provider_order_id !== null || payment.status !== 'pending') return unavailable();

    // Reservation is durable before the provider call. A timeout is ambiguous, not a cancellation.
    // No automatic release or second POST on failure; recover the same receipt after provider review.
    const order = await createRazorpayOrder({
      keyId, keySecret, amountMinor: payment.amount_minor, currency: payment.currency,
      receipt: `A-${payment.id}`,
      notes: { invoice_id: invoiceId, client_id: payment.client_id, reservation_id: payment.id },
      fetchImpl: context.fetchImpl,
    });
    if (order.amount !== payment.amount_minor || order.currency !== payment.currency ||
        order.status !== 'created' || !/^order_[A-Za-z0-9_]+$/.test(order.id)) return unavailable();

    const { data: finalized, error: finalizeError } = await auth.adminClient.rpc('finalize_razorpay_order', {
      p_payment_id: payment.id, p_order_id: order.id, p_amount_minor: order.amount, p_currency: order.currency,
    });
    const saved = finalized as ReservedPayment | null;
    if (finalizeError || !saved || saved.id !== payment.id || saved.invoice_id !== invoiceId ||
        saved.client_id !== payment.client_id || saved.provider_order_id !== order.id || saved.status !== 'created' ||
        saved.amount_minor !== payment.amount_minor || saved.currency !== payment.currency) return unavailable();
    return jsonResponse({ ok: true, keyId, orderId: order.id, amountMinor: saved.amount_minor,
      currency: saved.currency, payment: saved }, 201, correlationId);
  } catch {
    return unavailable();
  }
}
