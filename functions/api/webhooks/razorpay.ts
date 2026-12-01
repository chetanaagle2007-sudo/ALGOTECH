import type { SupabaseClient } from '@supabase/supabase-js';
import { stripWrappingQuotes } from '../emailService.ts';
import {
  errorResponse,
  generateCorrelationId,
  jsonResponse,
} from '../../_lib/http.ts';
import {
  syncInvoiceTotalsFromPayments,
  verifyRazorpayWebhookSignature,
} from '../../_lib/razorpay.ts';
import {
  createSupabaseAdminClient,
  hasSupabaseServerConfig,
  type PlatformEnv,
} from '../../_lib/supabase.ts';

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        currency?: string;
        status?: string;
        method?: string;
        error_description?: string;
      };
    };
    refund?: {
      entity?: {
        id?: string;
        payment_id?: string;
        amount?: number;
        currency?: string;
        status?: string;
      };
    };
  };
}

const STATUS_PRECEDENCE: Record<string, number> = {
  created: 1,
  pending: 2,
  failed: 2,
  authorized: 3,
  captured: 4,
  partially_refunded: 5,
  refunded: 6,
};

export async function onRequest(context: {
  request: Request;
  env: PlatformEnv;
  supabaseAdmin?: SupabaseClient;
}): Promise<Response> {
  const correlationId = generateCorrelationId();
  if (context.request.method !== 'POST') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only POST requests are accepted.', correlationId, {
      Allow: 'POST',
    });
  }

  const webhookSecret = stripWrappingQuotes(context.env.RAZORPAY_WEBHOOK_SECRET);
  if (!webhookSecret) {
    return errorResponse(503, 'WEBHOOK_NOT_CONFIGURED', 'Webhook secret is not configured.', correlationId);
  }

  if (!context.supabaseAdmin && !hasSupabaseServerConfig(context.env)) {
    return errorResponse(503, 'SUPABASE_NOT_CONFIGURED', 'Database backend is not configured.', correlationId);
  }

  const signature = context.request.headers.get('x-razorpay-signature') || '';
  const rawBody = await context.request.text();

  const validSignature = await verifyRazorpayWebhookSignature({
    rawBody,
    signature,
    webhookSecret,
  });

  if (!validSignature) {
    return errorResponse(401, 'INVALID_WEBHOOK_SIGNATURE', 'Webhook signature verification failed.', correlationId);
  }

  let parsed: RazorpayWebhookPayload;
  try {
    parsed = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    return errorResponse(400, 'INVALID_JSON', 'Malformed webhook payload.', correlationId);
  }

  const eventType = parsed.event || 'unknown';
  const paymentEntity = parsed.payload?.payment?.entity;
  const refundEntity = parsed.payload?.refund?.entity;
  const headerEventId = context.request.headers.get('x-razorpay-event-id');
  const derivedEventId =
    headerEventId ||
    `rzp:${eventType}:${paymentEntity?.id || refundEntity?.id || crypto.randomUUID()}`;

  const adminClient = context.supabaseAdmin ?? createSupabaseAdminClient(context.env);

  // Deduplicate provider webhook retries
  const { data: existingEvent } = await adminClient
    .from('payment_events')
    .select('id')
    .eq('provider_event_id', derivedEventId)
    .maybeSingle();

  if (existingEvent) {
    return jsonResponse({ ok: true, deduplicated: true }, 200, correlationId);
  }

  let matchedPaymentId: string | null = null;
  let matchedInvoiceId: string | null = null;

  if (paymentEntity?.order_id || paymentEntity?.id) {
    const query = paymentEntity.order_id
      ? adminClient.from('payments').select('*').eq('provider_order_id', paymentEntity.order_id)
      : adminClient.from('payments').select('*').eq('provider_payment_id', paymentEntity.id || '');

    const { data: paymentRow } = await query.maybeSingle<{
      id: string;
      invoice_id: string;
      amount_minor: number;
      currency: string;
      status: string;
      receipt_number: string | null;
    }>();

    if (paymentRow) {
      matchedPaymentId = paymentRow.id;
      matchedInvoiceId = paymentRow.invoice_id;

      const incomingStatus =
        eventType === 'payment.captured'
          ? 'captured'
          : eventType === 'payment.authorized'
            ? 'authorized'
            : eventType === 'payment.failed'
              ? 'failed'
              : paymentRow.status;

      const currentRank = STATUS_PRECEDENCE[paymentRow.status] ?? 0;
      const nextRank = STATUS_PRECEDENCE[incomingStatus] ?? 0;

      // Guard against out-of-order regression (e.g., delayed payment.authorized/failed after captured)
      if (nextRank >= currentRank && Number(paymentEntity.amount ?? paymentRow.amount_minor) === Number(paymentRow.amount_minor)) {
        const receiptNumber =
          incomingStatus === 'captured'
            ? paymentRow.receipt_number || `RCPT-${new Date().getUTCFullYear()}-${paymentRow.id.slice(0, 6).toUpperCase()}`
            : paymentRow.receipt_number;

        await adminClient
          .from('payments')
          .update({
            provider_payment_id: paymentEntity.id ?? null,
            status: incomingStatus,
            method: paymentEntity.method || '',
            receipt_number: receiptNumber,
            verified_at: incomingStatus === 'captured' ? new Date().toISOString() : null,
            failure_reason: incomingStatus === 'failed' ? paymentEntity.error_description || 'Payment failed' : '',
          })
          .eq('id', paymentRow.id);
      }
    }
  }

  if (refundEntity?.id && refundEntity.payment_id) {
    const { data: paymentRow } = await adminClient
      .from('payments')
      .select('id, invoice_id, amount_minor, currency, client_id')
      .eq('provider_payment_id', refundEntity.payment_id)
      .maybeSingle<{
        id: string;
        invoice_id: string;
        amount_minor: number;
        currency: string;
        client_id: string;
      }>();

    if (paymentRow) {
      matchedPaymentId = paymentRow.id;
      matchedInvoiceId = paymentRow.invoice_id;

      await adminClient.from('refunds').upsert(
        {
          payment_id: paymentRow.id,
          invoice_id: paymentRow.invoice_id,
          provider_refund_id: refundEntity.id,
          currency: (refundEntity.currency || paymentRow.currency).toUpperCase(),
          amount_minor: Number(refundEntity.amount ?? 0),
          status: refundEntity.status === 'processed' ? 'processed' : 'pending',
          initiated_by: paymentRow.client_id,
          reason: 'Provider webhook refund event',
        },
        { onConflict: 'provider_refund_id' },
      );

      if (refundEntity.status === 'processed') {
        const isFullRefund = Number(refundEntity.amount ?? 0) >= Number(paymentRow.amount_minor);
        await adminClient
          .from('payments')
          .update({ status: isFullRefund ? 'refunded' : 'partially_refunded' })
          .eq('id', paymentRow.id);
      }
    }
  }

  await adminClient.from('payment_events').insert({
    provider: 'razorpay',
    provider_event_id: derivedEventId,
    event_type: eventType,
    provider_order_id: paymentEntity?.order_id ?? null,
    provider_payment_id: paymentEntity?.id ?? refundEntity?.payment_id ?? null,
    payment_id: matchedPaymentId,
    invoice_id: matchedInvoiceId,
    signature_verified: true,
    payload: parsed as unknown as Record<string, unknown>,
  });

  if (matchedInvoiceId) {
    await syncInvoiceTotalsFromPayments(adminClient, matchedInvoiceId);
  }

  return jsonResponse({ ok: true, processed: true }, 200, correlationId);
}
