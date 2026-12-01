import { formatMinorCurrency } from '../../../shared/platform.ts';
import { stripWrappingQuotes } from '../emailService.ts';
import { sendPaymentNotification } from '../emailNotifications.ts';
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
  syncInvoiceTotalsFromPayments,
  verifyRazorpayPaymentSignature,
} from '../../_lib/razorpay.ts';
import {
  createNotificationRecord,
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

  const orderId = cleanSingleLine(bodyRes.data.razorpay_order_id, 120);
  const paymentId = cleanSingleLine(bodyRes.data.razorpay_payment_id, 120);
  const signature = cleanSingleLine(bodyRes.data.razorpay_signature, 256);

  if (!orderId || !paymentId || !signature) {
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

  const { data: paymentRow } = await auth.adminClient
    .from('payments')
    .select('id, invoice_id, client_id, currency, amount_minor, status')
    .eq('provider_order_id', orderId)
    .maybeSingle<{
      id: string;
      invoice_id: string;
      client_id: string;
      currency: string;
      amount_minor: number;
      status: string;
    }>();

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

  if (
    providerPayment.order_id !== orderId ||
    Number(providerPayment.amount) !== Number(paymentRow.amount_minor) ||
    String(providerPayment.currency).toUpperCase() !== String(paymentRow.currency).toUpperCase()
  ) {
    return errorResponse(400, 'PAYMENT_MISMATCH', 'Provider payment order, currency, or amount mismatch.', correlationId);
  }

  const nextStatus =
    providerPayment.status === 'captured'
      ? 'captured'
      : providerPayment.status === 'authorized'
        ? 'authorized'
        : providerPayment.status === 'failed'
          ? 'failed'
          : 'pending';

  const receiptNumber =
    nextStatus === 'captured' ? `RCPT-${new Date().getUTCFullYear()}-${paymentRow.id.slice(0, 6).toUpperCase()}` : null;

  await auth.adminClient
    .from('payments')
    .update({
      provider_payment_id: paymentId,
      status: nextStatus,
      method: cleanSingleLine(providerPayment.method, 60),
      receipt_number: receiptNumber,
      verified_at: nextStatus === 'captured' ? new Date().toISOString() : null,
    })
    .eq('id', paymentRow.id);

  await auth.adminClient
    .from('payment_events')
    .insert({
      provider: 'razorpay',
      provider_event_id: `verify:${paymentId}:${nextStatus}`,
      event_type: `client_verify.${nextStatus}`,
      provider_order_id: orderId,
      provider_payment_id: paymentId,
      payment_id: paymentRow.id,
      invoice_id: paymentRow.invoice_id,
      signature_verified: true,
      payload: {
        status: providerPayment.status,
        amount: providerPayment.amount,
        currency: providerPayment.currency,
      },
    });

  const synced = await syncInvoiceTotalsFromPayments(auth.adminClient, paymentRow.invoice_id);

  if (nextStatus === 'captured') {
    const { data: invoice } = await auth.adminClient
      .from('invoices')
      .select('invoice_number')
      .eq('id', paymentRow.invoice_id)
      .maybeSingle<{ invoice_number: string }>();

    await createNotificationRecord(auth.adminClient, {
      userId: paymentRow.client_id,
      type: 'payment_verified',
      title: `Payment Confirmed for ${invoice?.invoice_number || 'Invoice'}`,
      body: `Verified payment of ${formatMinorCurrency(paymentRow.amount_minor, paymentRow.currency)} (${receiptNumber}).`,
      linkPath: '/client/invoices',
      entityType: 'invoice',
      entityId: paymentRow.invoice_id,
    });

    const { data: client } = await auth.adminClient
      .from('profiles')
      .select('email, full_name')
      .eq('id', paymentRow.client_id)
      .maybeSingle<{ email: string; full_name: string }>();

    if (client?.email && invoice) {
      const portalBase = context.env.PUBLIC_PORTAL_URL || 'https://algotech-website.pages.dev';
      await sendPaymentNotification({
        env: context.env,
        recipientEmail: client.email,
        recipientName: client.full_name || 'Client',
        invoiceNumber: invoice.invoice_number,
        amountFormatted: formatMinorCurrency(paymentRow.amount_minor, paymentRow.currency),
        paymentStatusLabel: 'Confirmed',
        referenceId: receiptNumber || paymentId,
        portalUrl: `${portalBase}/client/invoices`,
        correlationId,
      });
    }
  }

  return jsonResponse(
    {
      ok: nextStatus === 'captured' || nextStatus === 'authorized',
      paymentStatus: nextStatus,
      receiptNumber,
      invoiceStatus: synced?.status ?? null,
    },
    200,
    correlationId,
  );
}
