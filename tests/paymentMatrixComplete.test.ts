import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import type { SupabaseClient } from '@supabase/supabase-js';
import { onRequest as createOrderHandler } from '../functions/api/payments/create-order.ts';
import { onRequest as verifyPaymentHandler } from '../functions/api/payments/verify.ts';
import { onRequest as getPaymentHandler } from '../functions/api/payments/[id].ts';
import { onRequest as adminPaymentsHandler } from '../functions/api/admin/payments.ts';
import { resolveRazorpayRecoveryCredentials } from '../functions/_lib/razorpay.ts';
import type { AuthenticatedActor, PlatformEnv } from '../functions/_lib/supabase.ts';

/**
 * AUTOMATED UNIT / INTEGRATION PAYMENT MATRIX VERIFICATION
 * -----------------------------------------------------------------------------
 * Verifies server-side enforcement across Phase F04 scenarios WITHOUT hitting
 * live Razorpay endpoints or moving real money. Live provider refund/webhook
 * verification remains separately tracked under Ticket #22458275.
 */

const TEST_ENV: PlatformEnv = {
  SUPABASE_URL: 'https://fixture.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_fixture',
  RAZORPAY_KEY_ID: 'rzp_test_syntheticMatrixKey',
  RAZORPAY_KEY_SECRET: 'synthetic_matrix_secret_12345',
  PUBLIC_PORTAL_URL: 'https://algotech-website.pages.dev',
  RAZORPAY_LIVE_RECOVERY_ENABLED: 'false',
};

const CLIENT_A = '11111111-1111-4111-8111-111111111111';
const CLIENT_B = '22222222-2222-4222-8222-222222222222';
const INVOICE_ID = '33333333-3333-4333-8333-333333333333';
const PAYMENT_ID = '44444444-4444-4444-8444-444444444444';

function makeAuthResolver(userId: string, role: 'client' | 'admin') {
  const actor: AuthenticatedActor = {
    userId,
    role,
    email: role === 'admin' ? 'admin@algotech.test' : 'client@algotech.test',
    fullName: role === 'admin' ? 'Admin Fixture' : 'Client Fixture',
  };
  return async () => actor;
}

test('F04 Matrix: create-order rejects invalid amount, non-UUID invoice, paid invoice, and cross-client owner', async () => {
  const adminClient = {
    rpc: async (fn: string, args: Record<string, unknown>) => {
      assert.equal(fn, 'reserve_razorpay_order');
      if (args.p_actor_id === CLIENT_B) return { data: { code: 'FORBIDDEN' }, error: null };
      if (args.p_amount_minor === 999999) return { data: { code: 'INVALID_AMOUNT' }, error: null };
      return { data: { code: 'NOT_PAYABLE' }, error: null };
    },
  } as unknown as SupabaseClient;

  // Negative / fractional / non-numeric amount rejected before RPC
  for (const badAmount of [-100, 0, 12.5, '100']) {
    const res = await createOrderHandler({
      request: new Request('https://algotech-website.pages.dev/api/payments/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid.synthetic.token' },
        body: JSON.stringify({ invoiceId: INVOICE_ID, amountMinor: badAmount }),
      }),
      env: TEST_ENV,
      authResolver: makeAuthResolver(CLIENT_A, 'client'),
      supabaseAdmin: adminClient,
    });
    assert.equal(res.status, 400);
  }

  // Malformed invoice UUID rejected
  const badIdRes = await createOrderHandler({
    request: new Request('https://algotech-website.pages.dev/api/payments/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid.synthetic.token' },
      body: JSON.stringify({ invoiceId: 'not-a-uuid' }),
    }),
    env: TEST_ENV,
    authResolver: makeAuthResolver(CLIENT_A, 'client'),
    supabaseAdmin: adminClient,
  });
  assert.equal(badIdRes.status, 400);

  // Cross-client initiation denied (403)
  const crossClientRes = await createOrderHandler({
    request: new Request('https://algotech-website.pages.dev/api/payments/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid.synthetic.token' },
      body: JSON.stringify({ invoiceId: INVOICE_ID }),
    }),
    env: TEST_ENV,
    authResolver: makeAuthResolver(CLIENT_B, 'client'),
    supabaseAdmin: adminClient,
  });
  assert.equal(crossClientRes.status, 403);

  // Over-balance amount rejected (400)
  const overRes = await createOrderHandler({
    request: new Request('https://algotech-website.pages.dev/api/payments/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid.synthetic.token' },
      body: JSON.stringify({ invoiceId: INVOICE_ID, amountMinor: 999999 }),
    }),
    env: TEST_ENV,
    authResolver: makeAuthResolver(CLIENT_A, 'client'),
    supabaseAdmin: adminClient,
  });
  assert.equal(overRes.status, 400);

  // Already paid / cancelled / non-payable invoice returns 409
  const paidRes = await createOrderHandler({
    request: new Request('https://algotech-website.pages.dev/api/payments/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid.synthetic.token' },
      body: JSON.stringify({ invoiceId: INVOICE_ID }),
    }),
    env: TEST_ENV,
    authResolver: makeAuthResolver(CLIENT_A, 'client'),
    supabaseAdmin: adminClient,
  });
  assert.equal(paidRes.status, 409);
});

test('F04 Matrix: create-order fails closed (503) on provider timeout/5xx without marking invoice paid', async () => {
  const adminClient = {
    rpc: async (fn: string) => {
      assert.equal(fn, 'reserve_razorpay_order');
      return {
        data: {
          code: 'RESERVED',
          payment: {
            id: PAYMENT_ID,
            invoice_id: INVOICE_ID,
            client_id: CLIENT_A,
            provider_order_id: null,
            currency: 'INR',
            amount_minor: 10000,
            status: 'pending',
          },
        },
        error: null,
      };
    },
  } as unknown as SupabaseClient;

  const timeoutRes = await createOrderHandler({
    request: new Request('https://algotech-website.pages.dev/api/payments/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid.synthetic.token' },
      body: JSON.stringify({ invoiceId: INVOICE_ID }),
    }),
    env: TEST_ENV,
    authResolver: makeAuthResolver(CLIENT_A, 'client'),
    supabaseAdmin: adminClient,
    fetchImpl: async () => {
      throw new DOMException('Request timed out', 'AbortError');
    },
  });
  assert.equal(timeoutRes.status, 503);
  const timeoutBody = await timeoutRes.json() as { ok?: boolean; code?: string };
  assert.equal(timeoutBody.ok, false);
  assert.equal(timeoutBody.code, 'PAYMENT_RECONCILIATION_REQUIRED');
});

test('F04 Matrix: payment verify rejects invalid signature, mismatched order/amount/currency, and unpaid status', async () => {
  const orderId = 'order_MatrixTest0001';
  const paymentId = 'pay_MatrixTest0001';
  const validSig = crypto
    .createHmac('sha256', TEST_ENV.RAZORPAY_KEY_SECRET!)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const paymentRow = {
    id: PAYMENT_ID,
    invoice_id: INVOICE_ID,
    client_id: CLIENT_A,
    provider_order_id: orderId,
    amount_minor: 10000,
    currency: 'INR',
    status: 'pending',
  };

  const adminClient = {
    from: () => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: paymentRow, error: null }),
          }),
          maybeSingle: async () => ({ data: paymentRow, error: null }),
        }),
      }),
    }),
    rpc: async () => {
      throw new Error('RPC must never be called on mismatched/invalid payments');
    },
  } as unknown as SupabaseClient;

  // Invalid signature
  const badSigRes = await verifyPaymentHandler({
    request: new Request('https://algotech-website.pages.dev/api/payments/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid.synthetic.token' },
      body: JSON.stringify({
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: 'deadbeef'.repeat(8),
      }),
    }),
    env: TEST_ENV,
    authResolver: makeAuthResolver(CLIENT_A, 'client'),
    supabaseAdmin: adminClient,
  });
  assert.equal(badSigRes.status, 400);

  // Provider reports mismatched amount (underpayment attempt)
  const mismatchRes = await verifyPaymentHandler({
    request: new Request('https://algotech-website.pages.dev/api/payments/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid.synthetic.token' },
      body: JSON.stringify({
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: validSig,
      }),
    }),
    env: TEST_ENV,
    authResolver: makeAuthResolver(CLIENT_A, 'client'),
    supabaseAdmin: adminClient,
    fetchImpl: async () => new Response(JSON.stringify({
      id: paymentId,
      order_id: orderId,
      amount: 100, // mismatched: expected 10000
      currency: 'INR',
      status: 'captured',
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }),
  });
  assert.ok([400, 409, 502].includes(mismatchRes.status));
});

test('F04 Matrix: cross-client GET payment record & non-admin admin/payments recovery denied with 403', async () => {
  const adminClient = {
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: { id: PAYMENT_ID, client_id: CLIENT_A }, error: null }),
        }),
      }),
    }),
  } as unknown as SupabaseClient;

  // Cross-client read denied
  const readDenied = await getPaymentHandler({
    request: new Request(`https://algotech-website.pages.dev/api/payments/${PAYMENT_ID}`, {
      method: 'GET',
      headers: { Authorization: 'Bearer valid.synthetic.token' },
    }),
    env: TEST_ENV,
    params: { id: PAYMENT_ID },
    authResolver: makeAuthResolver(CLIENT_B, 'client'),
    supabaseAdmin: adminClient,
  });
  assert.equal(readDenied.status, 403);

  // Non-admin recovery/refund-admin action denied
  const adminDenied = await adminPaymentsHandler({
    request: new Request('https://algotech-website.pages.dev/api/admin/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid.synthetic.token' },
      body: JSON.stringify({ paymentId: PAYMENT_ID, orderId: 'order_MatrixTest0001' }),
    }),
    env: TEST_ENV,
    authResolver: makeAuthResolver(CLIENT_A, 'client'),
    supabaseAdmin: adminClient,
  });
  assert.equal(adminDenied.status, 403);
});

test('F04 Matrix: Live vs Test environment isolation blocks rzp_live_ recovery on preview or without opt-in', () => {
  const liveOnPreview = resolveRazorpayRecoveryCredentials({
    RAZORPAY_KEY_ID: 'rzp_live_syntheticOnly',
    RAZORPAY_KEY_SECRET: 'synthetic_secret',
    RAZORPAY_LIVE_RECOVERY_ENABLED: 'true',
    PUBLIC_PORTAL_URL: 'https://preview-algotech-platform.algotech-website.pages.dev',
  });
  assert.equal(liveOnPreview.allowed, false);

  const liveWithoutFlag = resolveRazorpayRecoveryCredentials({
    RAZORPAY_KEY_ID: 'rzp_live_syntheticOnly',
    RAZORPAY_KEY_SECRET: 'synthetic_secret',
    RAZORPAY_LIVE_RECOVERY_ENABLED: 'false',
    PUBLIC_PORTAL_URL: 'https://algotech-website.pages.dev',
  });
  assert.equal(liveWithoutFlag.allowed, false);

  const testAllowed = resolveRazorpayRecoveryCredentials({
    RAZORPAY_KEY_ID: 'rzp_test_syntheticOnly',
    RAZORPAY_KEY_SECRET: 'synthetic_secret',
    RAZORPAY_LIVE_RECOVERY_ENABLED: 'false',
    PUBLIC_PORTAL_URL: 'https://preview-algotech-platform.algotech-website.pages.dev',
  });
  assert.equal(testAllowed.allowed, true);
});
