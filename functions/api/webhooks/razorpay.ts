import type { SupabaseClient } from '@supabase/supabase-js';
import { stripWrappingQuotes } from '../emailService.ts';
import { cleanSingleLine, errorResponse, generateCorrelationId, jsonResponse } from '../../_lib/http.ts';
import { verifyRazorpayWebhookSignature } from '../../_lib/razorpay.ts';
import { providerId, validMoney, readWebhookBody, reconcilePaymentEvent, type ReconciliationInput } from '../../_lib/paymentReconciliation.ts';
import { createSupabaseAdminClient, hasSupabaseServerConfig, type PlatformEnv } from '../../_lib/supabase.ts';

interface ProviderEntity {
  id?: string; order_id?: string; payment_id?: string;
  amount?: number; currency?: string; status?: string; method?: string;
}
interface WebhookPayload {
  event?: string;
  payload?: { payment?: { entity?: ProviderEntity }; refund?: { entity?: ProviderEntity } };
}

export async function onRequest(context: {
  request: Request; env: PlatformEnv; supabaseAdmin?: SupabaseClient;
}): Promise<Response> {
  const correlationId = generateCorrelationId();
  if (context.request.method !== 'POST') return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only POST requests are accepted.', correlationId, { Allow: 'POST' });
  const webhookSecret = stripWrappingQuotes(context.env.RAZORPAY_WEBHOOK_SECRET);
  if (!webhookSecret) return errorResponse(503, 'WEBHOOK_NOT_CONFIGURED', 'Webhook secret is not configured.', correlationId);
  if (!context.supabaseAdmin && !hasSupabaseServerConfig(context.env)) return errorResponse(503, 'SUPABASE_NOT_CONFIGURED', 'Database backend is not configured.', correlationId);

  let rawBody: string;
  try { rawBody = await readWebhookBody(context.request); }
  catch { return errorResponse(400, 'INVALID_WEBHOOK_BODY', 'Invalid or oversized webhook body.', correlationId); }
  const signature = context.request.headers.get('x-razorpay-signature') || '';
  if (!await verifyRazorpayWebhookSignature({ rawBody, signature, webhookSecret })) {
    return errorResponse(401, 'INVALID_WEBHOOK_SIGNATURE', 'Webhook signature verification failed.', correlationId);
  }
  let parsed: WebhookPayload;
  try { parsed = JSON.parse(rawBody) as WebhookPayload; }
  catch { return errorResponse(400, 'INVALID_JSON', 'Malformed webhook payload.', correlationId); }
  if (!parsed || typeof parsed.event !== 'string') return errorResponse(400, 'INVALID_EVENT', 'Missing webhook event type.', correlationId);
  const eventType = parsed.event;
  const paymentEvent = ['payment.failed','payment.authorized','payment.captured','order.paid'].includes(eventType);
  const refundEvent = ['refund.created','refund.processed','refund.failed'].includes(eventType);
  if (!paymentEvent && !refundEvent) return jsonResponse({ ok: true, ignored: true }, 200, correlationId);

  const invalid = () => errorResponse(400, 'INVALID_EVENT', 'Invalid payment or refund event fields.', correlationId);
  const entity = paymentEvent ? parsed.payload?.payment?.entity : parsed.payload?.refund?.entity;
  if (!entity || !validMoney(entity.amount, entity.currency) || typeof entity.currency !== 'string' || typeof entity.status !== 'string') return invalid();
  let args: ReconciliationInput;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(rawBody));
  const bodyHash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('');
  // The raw signed body is the stable identity; the unsigned header cannot override it.
  const common = { p_event_id: `webhook:v2:${bodyHash}`, p_event_type: eventType, p_actor_id: null,
    p_amount_minor: entity.amount, p_currency: entity.currency, p_status: entity.status,
    p_method: cleanSingleLine(entity.method, 60) };
  if (paymentEvent) {
    if (!providerId(entity.id,'pay') || !providerId(entity.order_id,'order')) return invalid();
    const validStatus = (eventType === 'payment.failed' && entity.status === 'failed') ||
      (eventType === 'payment.authorized' && ['authorized','captured'].includes(entity.status)) ||
      (['payment.captured','order.paid'].includes(eventType) && entity.status === 'captured');
    if (!validStatus) return invalid();
    args = { ...common, p_order_id: entity.order_id, p_provider_payment_id: entity.id, p_refund_id: null };
  } else {
    if (!providerId(entity.id,'rfnd') || !providerId(entity.payment_id,'pay') ||
        !['pending','processed','failed'].includes(entity.status) ||
        (eventType === 'refund.processed' && entity.status !== 'processed') ||
        (eventType === 'refund.failed' && entity.status !== 'failed')) return invalid();
    args = { ...common, p_order_id: null, p_provider_payment_id: entity.payment_id, p_refund_id: entity.id };
  }
  const db = context.supabaseAdmin ?? createSupabaseAdminClient(context.env);
  const result = await reconcilePaymentEvent(db,args);
  if (!result) return errorResponse(503, 'RECONCILIATION_RETRY', 'Event has not been confirmed as durably reconciled.', correlationId);
  return jsonResponse({ ok: true, processed: true, deduplicated: result.deduplicated, requiresReview: result.requiresReview }, 200, correlationId);
}
