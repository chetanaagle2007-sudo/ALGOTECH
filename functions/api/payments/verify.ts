import { providerId, validMoney, reconcilePaymentEvent } from '../../_lib/paymentReconciliation.ts';
import { stripWrappingQuotes } from '../emailService.ts';
import {
  cleanSingleLine,
  errorResponse,
  generateCorrelationId,
  jsonResponse,
  parseJsonBody,
} from '../../_lib/http.ts';
import {
  fetchRazorpayPayment,
  hasRazorpayCheckoutConfig,
  verifyRazorpayPaymentSignature,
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
    return errorResponse(503, 'PAYMENT_NOT_CONFIGURED', 'Razorpay payment verification is not configured.', correlationId);
  }

  const bodyRes = await parseJsonBody<{
    razorpay_order_id?: unknown;
    razorpay_payment_id?: unknown;
    razorpay_signature?: unknown;
  }>(context.request, 4096);

  if (!bodyRes.ok) {
    return errorResponse(bodyRes.status, bodyRes.code, bodyRes.message, correlationId);
  }
  if (!bodyRes.data || typeof bodyRes.data !== 'object') return errorResponse(400, 'VALIDATION_ERROR', 'Payment fields are required.', correlationId);

  const orderId = cleanSingleLine(bodyRes.data.razorpay_order_id, 120);
  const paymentId = cleanSingleLine(bodyRes.data.razorpay_payment_id, 120);
  const signature = cleanSingleLine(bodyRes.data.razorpay_signature, 256);

  if (!providerId(orderId, 'order') || !providerId(paymentId, 'pay') || !signature) {
    return errorResponse(
      400,
      'VALIDATION_ERROR',
      'razorpay_order_id, razorpay_payment_id, and razorpay_signature are required.',
      correlationId,
    );
  }

  const keyId = stripWrappingQuotes(context.env.RAZORPAY_KEY_ID);
  const keySecret = stripWrappingQuotes(context.env.RAZORPAY_KEY_SECRET);

  const signatureValid = await verifyRazorpayPaymentSignature({
    orderId,
    paymentId,
    signature,
    keySecret,
  });

  if (!signatureValid) {
    return errorResponse(400, 'INVALID_SIGNATURE', 'Payment signature verification failed.', correlationId);
  }

  const { data: paymentRow, error: lookupError } = await auth.adminClient
    .from('payments')
    .select('id, invoice_id, client_id, currency, amount_minor, status')
    .eq('provider_order_id', orderId)
    .eq('provider', 'razorpay')
    .maybeSingle<{
      id: string;
      invoice_id: string;
      client_id: string;
      currency: string;
      amount_minor: number;
      status: string;
    }>();

  if (lookupError) return errorResponse(503, 'PAYMENT_LOOKUP_FAILED', 'Unable to look up payment.', correlationId);
  if (!paymentRow) {
    return errorResponse(404, 'PAYMENT_ORDER_NOT_FOUND', 'Matching payment order was not found.', correlationId);
  }
  if (paymentRow.client_id !== auth.actor.userId && auth.actor.role !== 'admin') {
    return errorResponse(403, 'FORBIDDEN', 'Unauthorized payment verification.', correlationId);
  }

  let providerPayment: Awaited<ReturnType<typeof fetchRazorpayPayment>>;
  try {
    providerPayment = await fetchRazorpayPayment({
      keyId,
      keySecret,
      paymentId,
      fetchImpl: context.fetchImpl,
    });
  } catch {
    return errorResponse(502, 'PROVIDER_LOOKUP_FAILED', 'Unable to verify payment status with Razorpay.', correlationId);
  }

  if (!providerPayment || providerPayment.id !== paymentId || providerPayment.order_id !== orderId ||
      !validMoney(providerPayment.amount, providerPayment.currency) ||
      providerPayment.amount !== Number(paymentRow.amount_minor) || providerPayment.currency !== paymentRow.currency) {
    return errorResponse(400, 'PAYMENT_MISMATCH', 'Provider payment identity, order, currency, or amount mismatch.', correlationId);
  }
  if (!['created','pending','failed','authorized','captured'].includes(providerPayment.status)) {
    return errorResponse(503, 'PAYMENT_RECONCILIATION_REQUIRED', 'Payment status requires reconciliation. Do not pay again.', correlationId);
  }
  const result = await reconcilePaymentEvent(auth.adminClient, {
    p_event_id: `verify:v2:${paymentId}:${providerPayment.status}`,
    p_event_type: `client_verify.${providerPayment.status}`,
    p_actor_id: auth.actor.userId,
    p_order_id: orderId, p_provider_payment_id: paymentId,
    p_amount_minor: providerPayment.amount, p_currency: providerPayment.currency,
    p_status: providerPayment.status, p_refund_id: null,
    p_method: cleanSingleLine(providerPayment.method, 60),
  });
  if (!result) return errorResponse(503, 'PAYMENT_RECONCILIATION_FAILED', 'Unable to confirm payment reconciliation. Do not pay again.', correlationId);
  // The committed ledger and queued email intent are authoritative; delivery needs an outbox worker.
  return jsonResponse({
    ok: !result.requiresReview && ['captured','authorized'].includes(result.paymentStatus),
    paymentStatus: result.paymentStatus, receiptNumber: result.receiptNumber,
    invoiceStatus: result.invoiceStatus, requiresReview: result.requiresReview,
  }, 200, correlationId);
}
