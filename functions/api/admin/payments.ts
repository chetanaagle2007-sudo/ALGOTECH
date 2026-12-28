import { outboundPaused } from '../../_lib/outbound.ts';
import { stripWrappingQuotes } from '../emailService.ts';
import {
  errorResponse,
  generateCorrelationId,
  getPaginationParams,
  isUuid,
  jsonResponse,
  parseJsonBody,
} from '../../_lib/http.ts';
import { verifyRecoveryOrder } from '../../_lib/paymentOrderRecovery.ts';
import { providerId } from '../../_lib/paymentReconciliation.ts';
import { dispatchPaymentEmail } from '../../_lib/paymentEmailOutbox.ts';
import { fetchRazorpayPayment, hasRazorpayCheckoutConfig, resolveRazorpayRecoveryCredentials } from '../../_lib/razorpay.ts';
import {
  isSegregatedRecord,
  isSegregatedUser,
  loadSegregatedTestSets,
  shouldIncludeArchivedTest,
} from '../../_lib/testDataSegregation.ts';
import {
  requireAuth,
  type PlatformEnv,
  type PlatformTestContext,
} from '../../_lib/supabase.ts';

export async function onRequest(
  context: { request: Request; env: PlatformEnv; fetchImpl?: typeof fetch } & PlatformTestContext,
): Promise<Response> {
  const correlationId = generateCorrelationId();
  if (!['GET', 'POST'].includes(context.request.method)) {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only GET and POST requests are accepted.', correlationId, {
      Allow: 'GET, POST',
    });
  }

  const auth = await requireAuth(context, correlationId, { requireAdmin: true });
  if (!auth.ok) return auth.response;

  if (context.request.method === 'POST') {
    if (new URL(context.request.url).searchParams.get('action') === 'dispatch-email') {
      if (outboundPaused(context.env) || context.env.PAYMENT_EMAIL_DISPATCH_ENABLED !== 'true' ||
          !stripWrappingQuotes(context.env.BREVO_API_KEY) || !stripWrappingQuotes(context.env.CONTACT_SENDER_EMAIL)) {
        return errorResponse(503, 'PAYMENT_EMAIL_DISABLED', 'Payment email dispatch is disabled.', correlationId);
      }
      try {
        const outcome = await dispatchPaymentEmail(auth.adminClient, context.env, correlationId);
        return jsonResponse({ ok: true, outcome }, 200, correlationId);
      } catch {
        return errorResponse(503, 'PAYMENT_EMAIL_REVIEW_REQUIRED', 'Review the email outbox before retrying.', correlationId);
      }
    }
    const body = await parseJsonBody<{ paymentId?: unknown; orderId?: unknown; providerPaymentId?: unknown }>(context.request, 4096);
    if (!body.ok) return errorResponse(body.status, body.code, body.message, correlationId);
    const { paymentId, orderId, providerPaymentId } = body.data ?? {};
    if (!isUuid(paymentId) || !providerId(orderId, 'order') ||
        (providerPaymentId !== undefined && !providerId(providerPaymentId, 'pay'))) {
      return errorResponse(400, 'INVALID_RECOVERY_REFERENCE', 'Valid payment and provider order IDs are required.', correlationId);
    }
    const creds = resolveRazorpayRecoveryCredentials(context.env);
    const unresolved = () => errorResponse(409, 'PAYMENT_RECOVERY_UNRESOLVED',
      'The reservation could not be safely linked. Review the existing order and attempts.', correlationId);
    if (!creds.allowed) return unresolved();
    const { keyId, keySecret } = creds;
    try {
      const { data: payment, error: loadError } = await auth.adminClient.from('payments')
        .select('id,invoice_id,client_id,amount_minor,currency,status,provider_order_id')
        .eq('id', paymentId).eq('provider', 'razorpay').maybeSingle();
      if (loadError || !payment || (payment.provider_order_id !== orderId &&
          !(payment.status === 'pending' && payment.provider_order_id === null))) return unresolved();
      if (typeof providerPaymentId === 'string') {
        const attempt = await fetchRazorpayPayment({ keyId, keySecret, paymentId: providerPaymentId, fetchImpl: context.fetchImpl });
        if (attempt?.id !== providerPaymentId || attempt.order_id !== orderId ||
            attempt.amount !== payment.amount_minor || attempt.currency !== payment.currency ||
            (attempt.status !== 'captured' && attempt.status !== 'authorized') ||
            !await verifyRecoveryOrder(payment, orderId, { keyId, keySecret }, context.fetchImpl, attempt.status)) return unresolved();
        const { data: result, error } = await auth.adminClient.rpc('recover_razorpay_attempt', {
          p_payment_id: paymentId, p_order_id: orderId, p_actor_id: auth.actor.userId,
          p_provider_payment_id: providerPaymentId, p_amount_minor: attempt.amount,
          p_currency: attempt.currency, p_status: attempt.status,
          p_method: typeof attempt.method === 'string' ? attempt.method : '',
        });
        if (error || !result) return unresolved();
        return jsonResponse({ ok: true, paymentId, orderId, result }, 200, correlationId);
      }
      if (!['created', 'pending'].includes(payment.status) ||
          !await verifyRecoveryOrder(payment, orderId, { keyId, keySecret }, context.fetchImpl)) return unresolved();
      const { data: linked, error: linkError } = await auth.adminClient.rpc('finalize_razorpay_order', {
        p_payment_id: paymentId, p_order_id: orderId,
        p_amount_minor: payment.amount_minor, p_currency: payment.currency,
      });
      if (linkError || linked?.id !== paymentId || linked?.provider_order_id !== orderId) return unresolved();
      return jsonResponse({ ok: true, paymentId, orderId }, 200, correlationId);
    } catch {
      return unresolved();
    }
  }

  const { limit, offset } = getPaginationParams(context.request.url);
  const view = new URL(context.request.url).searchParams.get('view');
  const includeArchived = shouldIncludeArchivedTest(context.request.url, auth.actor.role);
  const segregated = !includeArchived ? await loadSegregatedTestSets(auth.adminClient) : null;
  if (view === 'email-outbox') {
    const { data, error } = await auth.adminClient.from('payment_email_outbox')
      .select('payment_id,created_at,delivered_at,attempts,claimed_at,next_attempt_at,review_required,provider_message_id')
      .order('created_at', { ascending: false }).order('payment_id').range(offset, offset + limit - 1);
    if (error) return errorResponse(500, 'PAYMENT_EMAIL_LOAD_FAILED', 'Unable to load payment email delivery records.', correlationId);
    const deliveries = segregated
      ? (data ?? []).filter((d: { payment_id?: unknown }) => !isSegregatedRecord('payment', d.payment_id, segregated))
      : (data ?? []);
    return jsonResponse({ ok: true, deliveries }, 200, correlationId);
  }
  if (view === 'unresolved') {
    const { data, error } = await auth.adminClient.from('payments')
      .select('id,invoice_id,provider_order_id,currency,amount_minor,status,created_at')
      .eq('provider', 'razorpay').in('status', ['pending', 'created', 'authorized', 'failed'])
      .order('created_at').order('id').range(offset, offset + limit - 1);
    if (error) return errorResponse(500, 'PAYMENTS_LOAD_FAILED', 'Unable to load unresolved reservations.', correlationId);
    const reservations = segregated
      ? (data ?? []).filter(
          (p: { id?: unknown; invoice_id?: unknown }) =>
            !isSegregatedRecord('payment', p.id, segregated) &&
            !isSegregatedRecord('invoice', p.invoice_id, segregated),
        )
      : (data ?? []);
    return jsonResponse({ ok: true, reservations }, 200, correlationId);
  }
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

  const visiblePayments = segregated
    ? (payments ?? []).filter(
        (p: { id?: unknown; invoice_id?: unknown; client_id?: unknown }) =>
          !isSegregatedRecord('payment', p.id, segregated) &&
          !isSegregatedRecord('invoice', p.invoice_id, segregated) &&
          !isSegregatedUser(p.client_id, null, segregated),
      )
    : (payments ?? []);
  const visibleEvents = segregated
    ? (events ?? []).filter(
        (e: { id?: unknown; payment_id?: unknown; invoice_id?: unknown }) =>
          !isSegregatedRecord('payment_event', e.id, segregated) &&
          !isSegregatedRecord('payment', e.payment_id, segregated) &&
          !isSegregatedRecord('invoice', e.invoice_id, segregated),
      )
    : (events ?? []);
  const visibleRefunds = segregated
    ? (refunds ?? []).filter(
        (r: { id?: unknown; payment_id?: unknown; invoice_id?: unknown }) =>
          !isSegregatedRecord('refund', r.id, segregated) &&
          !isSegregatedRecord('payment', r.payment_id, segregated) &&
          !isSegregatedRecord('invoice', r.invoice_id, segregated),
      )
    : (refunds ?? []);

  return jsonResponse(
    {
      ok: true,
      payments: visiblePayments,
      events: visibleEvents,
      refunds: visibleRefunds,
      razorpayConfigured: hasRazorpayCheckoutConfig(context.env),
      webhookConfigured: Boolean(stripWrappingQuotes(context.env.RAZORPAY_WEBHOOK_SECRET)),
    },
    200,
    correlationId,
  );
}
