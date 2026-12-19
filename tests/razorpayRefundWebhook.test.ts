import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { SupabaseClient } from '@supabase/supabase-js';
import { onRequest as handleWebhook } from '../functions/api/webhooks/razorpay.ts';
import type { ReconciliationInput, ReconciliationResult } from '../functions/_lib/paymentReconciliation.ts';
import type { PlatformEnv } from '../functions/_lib/supabase.ts';
import previewWebhookWorker from '../workers/razorpay-webhook-preview/index.ts';

const WEBHOOK_URL = 'https://fixture.invalid/api/webhooks/razorpay';
const FIXTURE_WEBHOOK_SECRET = 'fixture_webhook_secret_only';
const BASE_ENV: PlatformEnv = {
  RAZORPAY_WEBHOOK_SECRET: FIXTURE_WEBHOOK_SECRET,
  SUPABASE_URL: 'https://fixture.invalid',
  SUPABASE_SERVICE_ROLE_KEY: 'fixture_service_role_only',
};

async function signHmacSha256Hex(rawBody: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(rawBody));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}

async function sha256Hex(rawBody: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(rawBody));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

async function signedPost(rawBody: string, signatureOverride?: string | null): Promise<Request> {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  if (signatureOverride === undefined) {
    headers.set('x-razorpay-signature', await signHmacSha256Hex(rawBody, FIXTURE_WEBHOOK_SECRET));
  } else if (signatureOverride !== null) {
    headers.set('x-razorpay-signature', signatureOverride);
  }
  return new Request(WEBHOOK_URL, { method: 'POST', headers, body: rawBody });
}

interface MockPayment {
  id: string;
  invoiceId: string;
  orderId: string;
  providerPaymentId: string;
  amountMinor: number;
  currency: string;
  status: string;
  receiptNumber: string;
}

interface MockInvoice {
  id: string;
  totalMinor: number;
  paidMinor: number;
  refundedMinor: number;
  status: string;
  currency: string;
}

interface MockRefund {
  providerRefundId: string;
  paymentId: string;
  invoiceId: string;
  currency: string;
  amountMinor: number;
  status: string;
}

interface MockEvent {
  eventId: string;
  eventType: string;
  paymentId: string;
  invoiceId: string;
  payloadJson: string;
}

function createMockLedger(initialPaymentStatus = 'captured') {
  const invoice: MockInvoice = {
    id: 'inv_fixture_1',
    totalMinor: 10000,
    paidMinor: initialPaymentStatus === 'captured' ? 10000 : 0,
    refundedMinor: 0,
    status: initialPaymentStatus === 'captured' ? 'paid' : 'issued',
    currency: 'INR',
  };
  const payment: MockPayment = {
    id: 'pay_row_1',
    invoiceId: invoice.id,
    orderId: 'order_SIM001',
    providerPaymentId: 'pay_SIM001',
    amountMinor: 10000,
    currency: 'INR',
    status: initialPaymentStatus,
    receiptNumber: 'RCPT-pay_row_1',
  };
  const refunds = new Map<string, MockRefund>();
  const events = new Map<string, MockEvent>();
  const rpcCalls: ReconciliationInput[] = [];

  const supabaseAdmin = {
    async rpc(fnName: string, args: ReconciliationInput): Promise<{ data: ReconciliationResult | null; error: { message: string } | null }> {
      assert.equal(fnName, 'reconcile_razorpay_event');
      rpcCalls.push(args);

      if (args.p_refund_id === null) {
        return { data: null, error: { message: 'Unexpected payment event in refund fixture' } };
      }
      if (args.p_provider_payment_id !== payment.providerPaymentId) {
        return { data: null, error: { message: 'Unmatched provider event' } };
      }
      if (args.p_currency !== payment.currency || args.p_amount_minor > payment.amountMinor) {
        return { data: null, error: { message: 'Payment relationship or amount mismatch' } };
      }

      const payloadJson = JSON.stringify({
        order_id: args.p_order_id,
        payment_id: args.p_provider_payment_id,
        amount_minor: args.p_amount_minor,
        currency: args.p_currency,
        status: args.p_status,
        refund_id: args.p_refund_id,
      });

      const existingEvent = events.get(args.p_event_id);
      if (existingEvent) {
        if (
          existingEvent.eventType !== args.p_event_type ||
          existingEvent.paymentId !== payment.id ||
          existingEvent.invoiceId !== invoice.id ||
          existingEvent.payloadJson !== payloadJson
        ) {
          return { data: null, error: { message: 'Conflicting duplicate payment event' } };
        }
        return {
          data: {
            deduplicated: true,
            paymentStatus: payment.status,
            receiptNumber: payment.receiptNumber,
            invoiceStatus: invoice.status,
            firstCapture: false,
            requiresReview: invoice.paidMinor > invoice.totalMinor || ['void', 'draft'].includes(invoice.status),
          },
          error: null,
        };
      }

      if (!['captured', 'partially_refunded', 'refunded'].includes(payment.status)) {
        return { data: null, error: { message: 'Refund arrived before capture; retry after capture reconciliation' } };
      }

      const existingRefund = refunds.get(args.p_refund_id);
      if (existingRefund) {
        if (
          existingRefund.paymentId !== payment.id ||
          existingRefund.invoiceId !== invoice.id ||
          existingRefund.currency !== payment.currency ||
          existingRefund.amountMinor !== args.p_amount_minor
        ) {
          return { data: null, error: { message: 'Conflicting refund identity or amount' } };
        }
        if (
          existingRefund.status !== 'processed' &&
          (args.p_status === 'processed' || (existingRefund.status === 'pending' && args.p_status === 'failed'))
        ) {
          existingRefund.status = args.p_status;
        }
      } else {
        refunds.set(args.p_refund_id, {
          providerRefundId: args.p_refund_id,
          paymentId: payment.id,
          invoiceId: invoice.id,
          currency: payment.currency,
          amountMinor: args.p_amount_minor,
          status: args.p_status,
        });
      }

      const refundTotal = Array.from(refunds.values())
        .filter((r) => r.paymentId === payment.id && r.status === 'processed')
        .reduce((sum, r) => sum + r.amountMinor, 0);

      if (refundTotal > payment.amountMinor) {
        // Mirror DB transaction rollback: undo refund mutation before returning error.
        if (existingRefund) refunds.set(args.p_refund_id, existingRefund);
        else refunds.delete(args.p_refund_id);
        return { data: null, error: { message: 'Processed refunds exceed captured amount' } };
      }

      if (refundTotal > 0) {
        payment.status = refundTotal === payment.amountMinor ? 'refunded' : 'partially_refunded';
      }

      events.set(args.p_event_id, {
        eventId: args.p_event_id,
        eventType: args.p_event_type,
        paymentId: payment.id,
        invoiceId: invoice.id,
        payloadJson,
      });

      const gross = ['captured', 'partially_refunded', 'refunded'].includes(payment.status) ? payment.amountMinor : 0;
      const net = gross - refundTotal;
      invoice.paidMinor = net;
      invoice.refundedMinor = refundTotal;
      invoice.status =
        gross > 0 && refundTotal > 0 && net === 0
          ? 'refunded'
          : invoice.totalMinor > 0 && net >= invoice.totalMinor
            ? 'paid'
            : net > 0
              ? 'partially_paid'
              : 'issued';

      return {
        data: {
          deduplicated: false,
          paymentStatus: payment.status,
          receiptNumber: payment.receiptNumber,
          invoiceStatus: invoice.status,
          firstCapture: false,
          requiresReview: invoice.paidMinor > invoice.totalMinor || ['void', 'draft'].includes(invoice.status),
        },
        error: null,
      };
    },
  } as unknown as SupabaseClient;

  return { supabaseAdmin, invoice, payment, refunds, events, rpcCalls };
}

function refundPayload(event: string, overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    event,
    payload: {
      refund: {
        entity: {
          id: 'rfnd_SIM001',
          payment_id: 'pay_SIM001',
          amount: 10000,
          currency: 'INR',
          status: event === 'refund.processed' ? 'processed' : event === 'refund.failed' ? 'failed' : 'pending',
          ...overrides,
        },
      },
    },
  });
}

test('simulated refund.created (pending) records pending refund without altering paid invoice balance', async () => {
  const ledger = createMockLedger('captured');
  const rawBody = refundPayload('refund.created', { id: 'rfnd_SIM_PEND', amount: 10000, status: 'pending' });
  const res = await handleWebhook({ request: await signedPost(rawBody), env: BASE_ENV, supabaseAdmin: ledger.supabaseAdmin });
  assert.equal(res.status, 200);
  const body = (await res.json()) as { ok: boolean; processed: boolean; deduplicated: boolean };
  assert.deepEqual({ ok: body.ok, processed: body.processed, deduplicated: body.deduplicated }, { ok: true, processed: true, deduplicated: false });
  assert.equal(ledger.refunds.get('rfnd_SIM_PEND')?.status, 'pending');
  assert.equal(ledger.payment.status, 'captured');
  assert.equal(ledger.invoice.status, 'paid');
  assert.equal(ledger.invoice.paidMinor, 10000);
  assert.equal(ledger.invoice.refundedMinor, 0);
  const expectedEventId = `webhook:v2:${await sha256Hex(rawBody)}`;
  assert.equal(ledger.events.has(expectedEventId), true);
  assert.equal(ledger.rpcCalls[0]?.p_actor_id, null);
  assert.equal(ledger.rpcCalls[0]?.p_order_id, null);
});

test('simulated partial then remaining refund.processed transitions payment and invoice cleanly with receipt preserved', async () => {
  const ledger = createMockLedger('captured');

  const partialBody = refundPayload('refund.processed', { id: 'rfnd_SIM_P1', amount: 4000, status: 'processed' });
  const partialRes = await handleWebhook({ request: await signedPost(partialBody), env: BASE_ENV, supabaseAdmin: ledger.supabaseAdmin });
  assert.equal(partialRes.status, 200);
  assert.equal(ledger.payment.status, 'partially_refunded');
  assert.equal(ledger.payment.receiptNumber, 'RCPT-pay_row_1');
  assert.equal(ledger.invoice.status, 'partially_paid');
  assert.equal(ledger.invoice.paidMinor, 6000);
  assert.equal(ledger.invoice.refundedMinor, 4000);

  const restBody = refundPayload('refund.processed', { id: 'rfnd_SIM_P2', amount: 6000, status: 'processed' });
  const restRes = await handleWebhook({ request: await signedPost(restBody), env: BASE_ENV, supabaseAdmin: ledger.supabaseAdmin });
  assert.equal(restRes.status, 200);
  assert.equal(ledger.payment.status, 'refunded');
  assert.equal(ledger.payment.receiptNumber, 'RCPT-pay_row_1');
  assert.equal(ledger.invoice.status, 'refunded');
  assert.equal(ledger.invoice.paidMinor, 0);
  assert.equal(ledger.invoice.refundedMinor, 10000);
  assert.equal(ledger.refunds.size, 2);
  assert.equal(ledger.events.size, 2);
});

test('simulated refund.failed records failure without mutating captured payment or downgrading processed refund', async () => {
  const ledger = createMockLedger('captured');

  const failedBody = refundPayload('refund.failed', { id: 'rfnd_SIM_FAIL', amount: 10000, status: 'failed' });
  const failedRes = await handleWebhook({ request: await signedPost(failedBody), env: BASE_ENV, supabaseAdmin: ledger.supabaseAdmin });
  assert.equal(failedRes.status, 200);
  assert.equal(ledger.refunds.get('rfnd_SIM_FAIL')?.status, 'failed');
  assert.equal(ledger.payment.status, 'captured');
  assert.equal(ledger.invoice.status, 'paid');
  assert.equal(ledger.invoice.refundedMinor, 0);

  const processedBody = refundPayload('refund.processed', { id: 'rfnd_SIM_DONE', amount: 4000, status: 'processed' });
  assert.equal(
    (await handleWebhook({ request: await signedPost(processedBody), env: BASE_ENV, supabaseAdmin: ledger.supabaseAdmin })).status,
    200,
  );
  const lateFailBody = refundPayload('refund.failed', { id: 'rfnd_SIM_DONE', amount: 4000, status: 'failed' });
  assert.equal(
    (await handleWebhook({ request: await signedPost(lateFailBody), env: BASE_ENV, supabaseAdmin: ledger.supabaseAdmin })).status,
    200,
  );
  assert.equal(ledger.refunds.get('rfnd_SIM_DONE')?.status, 'processed');
  assert.equal(ledger.invoice.refundedMinor, 4000);
});

test('simulated refund webhook replay is deduplicated by raw body SHA-256 without double-refunding', async () => {
  const ledger = createMockLedger('captured');
  const rawBody = refundPayload('refund.processed', { id: 'rfnd_SIM_REPLAY', amount: 5000, status: 'processed' });

  const first = await handleWebhook({ request: await signedPost(rawBody), env: BASE_ENV, supabaseAdmin: ledger.supabaseAdmin });
  assert.equal(first.status, 200);
  assert.equal(((await first.json()) as { deduplicated: boolean }).deduplicated, false);

  const replay = await handleWebhook({ request: await signedPost(rawBody), env: BASE_ENV, supabaseAdmin: ledger.supabaseAdmin });
  assert.equal(replay.status, 200);
  assert.equal(((await replay.json()) as { deduplicated: boolean }).deduplicated, true);
  assert.equal(ledger.refunds.size, 1);
  assert.equal(ledger.events.size, 1);
  assert.equal(ledger.invoice.refundedMinor, 5000);
  assert.equal(ledger.invoice.paidMinor, 5000);
});

test('webhook rejects missing, invalid, tampered, malformed, oversized, and invalid refund payloads', async () => {
  const ledger = createMockLedger('captured');
  const validBody = refundPayload('refund.processed');

  // Missing signature header
  const noSig = await handleWebhook({ request: await signedPost(validBody, null), env: BASE_ENV, supabaseAdmin: ledger.supabaseAdmin });
  assert.equal(noSig.status, 401);
  assert.equal(((await noSig.json()) as { code: string }).code, 'INVALID_WEBHOOK_SIGNATURE');

  // Wrong signature
  const badSig = await handleWebhook({ request: await signedPost(validBody, '00'.repeat(32)), env: BASE_ENV, supabaseAdmin: ledger.supabaseAdmin });
  assert.equal(badSig.status, 401);

  // 1-byte body tamper after signing
  const sig = await signHmacSha256Hex(validBody, FIXTURE_WEBHOOK_SECRET);
  const tampered = validBody.replace('10000', '10001');
  const tamperRes = await handleWebhook({ request: await signedPost(tampered, sig), env: BASE_ENV, supabaseAdmin: ledger.supabaseAdmin });
  assert.equal(tamperRes.status, 401);

  // Malformed JSON
  const badJson = await handleWebhook({ request: await signedPost('{not-json'), env: BASE_ENV, supabaseAdmin: ledger.supabaseAdmin });
  assert.equal(badJson.status, 400);
  assert.equal(((await badJson.json()) as { code: string }).code, 'INVALID_JSON');

  // Oversized body (> 256 KiB)
  const huge = 'x'.repeat(256 * 1024 + 1);
  const hugeRes = await handleWebhook({ request: await signedPost(huge), env: BASE_ENV, supabaseAdmin: ledger.supabaseAdmin });
  assert.equal(hugeRes.status, 400);
  assert.equal(((await hugeRes.json()) as { code: string }).code, 'INVALID_WEBHOOK_BODY');

  // Invalid IDs, event/status mismatches, bad money
  const badPayloads = [
    refundPayload('refund.processed', { id: 'pay_wrong_prefix' }),
    refundPayload('refund.processed', { payment_id: 'order_wrong_prefix' }),
    refundPayload('refund.processed', { status: 'pending' }),
    refundPayload('refund.failed', { status: 'processed' }),
    refundPayload('refund.processed', { amount: 0 }),
    refundPayload('refund.processed', { amount: -100 }),
    refundPayload('refund.processed', { amount: 100.5 }),
    refundPayload('refund.processed', { currency: 'inr' }),
    refundPayload('refund.processed', { currency: '123' }),
  ];
  for (const raw of badPayloads) {
    const r = await handleWebhook({ request: await signedPost(raw), env: BASE_ENV, supabaseAdmin: ledger.supabaseAdmin });
    assert.equal(r.status, 400);
    assert.equal(((await r.json()) as { code: string }).code, 'INVALID_EVENT');
  }
  assert.equal(ledger.rpcCalls.length, 0);
});

test('webhook fails closed with 503 when reconciliation RPC rejects over-refund, pre-capture, unmatched, or currency mismatch', async () => {
  // Over-refund
  const overLedger = createMockLedger('captured');
  assert.equal(
    (await handleWebhook({
      request: await signedPost(refundPayload('refund.processed', { id: 'rfnd_SIM_A', amount: 8000 })),
      env: BASE_ENV,
      supabaseAdmin: overLedger.supabaseAdmin,
    })).status,
    200,
  );
  const overRes = await handleWebhook({
    request: await signedPost(refundPayload('refund.processed', { id: 'rfnd_SIM_B', amount: 3000 })),
    env: BASE_ENV,
    supabaseAdmin: overLedger.supabaseAdmin,
  });
  assert.equal(overRes.status, 503);
  assert.equal(((await overRes.json()) as { code: string }).code, 'RECONCILIATION_RETRY');
  assert.equal(overLedger.invoice.refundedMinor, 8000);

  // Pre-capture refund
  const preCaptureLedger = createMockLedger('created');
  const preRes = await handleWebhook({
    request: await signedPost(refundPayload('refund.processed', { id: 'rfnd_SIM_PRE', amount: 1000 })),
    env: BASE_ENV,
    supabaseAdmin: preCaptureLedger.supabaseAdmin,
  });
  assert.equal(preRes.status, 503);

  // Unmatched payment
  const unmatchedRes = await handleWebhook({
    request: await signedPost(refundPayload('refund.processed', { id: 'rfnd_SIM_U', payment_id: 'pay_UNKNOWN' })),
    env: BASE_ENV,
    supabaseAdmin: overLedger.supabaseAdmin,
  });
  assert.equal(unmatchedRes.status, 503);

  // Currency mismatch
  const currencyRes = await handleWebhook({
    request: await signedPost(refundPayload('refund.processed', { id: 'rfnd_SIM_C', currency: 'USD' })),
    env: BASE_ENV,
    supabaseAdmin: overLedger.supabaseAdmin,
  });
  assert.equal(currencyRes.status, 503);
});

test('valid signed non-financial event returns 200 ignored without invoking RPC', async () => {
  const ledger = createMockLedger('captured');
  const res = await handleWebhook({
    request: await signedPost(JSON.stringify({ event: 'ping.ignored' })),
    env: BASE_ENV,
    supabaseAdmin: ledger.supabaseAdmin,
  });
  assert.equal(res.status, 200);
  const body = (await res.json()) as { ok: boolean; ignored: boolean; correlationId?: string };
  assert.deepEqual({ ok: body.ok, ignored: body.ignored }, { ok: true, ignored: true });
  assert.equal(typeof body.correlationId, 'string');
  assert.equal(ledger.rpcCalls.length, 0);
});

test('dedicated webhook Worker isolates path and rejects unsupported HTTP methods with security headers', async () => {
  for (const path of ['/', '/health', '/api/webhooks/razorpay/extra', '/client']) {
    const res = await previewWebhookWorker.fetch(new Request(`https://fixture.invalid${path}`, { method: 'POST' }), BASE_ENV);
    assert.equal(res.status, 404);
    assert.equal(res.headers.get('Cache-Control'), 'no-store');
    assert.equal(res.headers.get('X-Content-Type-Options'), 'nosniff');
    assert.equal(res.headers.get('X-Frame-Options'), 'DENY');
    assert.equal(res.headers.get('Referrer-Policy'), 'no-referrer');
  }

  for (const method of ['GET', 'PUT', 'DELETE', 'PATCH']) {
    const res = await previewWebhookWorker.fetch(new Request(WEBHOOK_URL, { method }), BASE_ENV);
    assert.equal(res.status, 405);
    assert.equal(res.headers.get('Allow'), 'POST');
  }
});
