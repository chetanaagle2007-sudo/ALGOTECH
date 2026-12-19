import assert from 'node:assert/strict';
import { test } from 'node:test';
import { verifyRecoveryOrder } from '../functions/_lib/paymentOrderRecovery.ts';
import { paymentEmailOutcome } from '../functions/_lib/paymentEmailOutbox.ts';
import { parseJsonBody } from '../functions/_lib/http.ts';

const payment = { id: 'reservation', invoice_id: 'invoice', client_id: 'client', amount_minor: 1000, currency: 'INR' };
const credentials = { keyId: 'rzp_test_fixture', keySecret: 'fixture-secret' };
const order = {
  entity: 'order', id: 'order_fixture', amount: 1000, currency: 'INR', receipt: 'A-reservation',
  status: 'created', attempts: 0, amount_paid: 0,
  notes: { reservation_id: 'reservation', invoice_id: 'invoice', client_id: 'client' },
};

test('recovery fetches the exact provider order through a read', async () => {
  assert.equal(await verifyRecoveryOrder(payment, order.id, credentials, async (input, init) => {
    assert.equal(input, 'https://api.razorpay.com/v1/orders/order_fixture');
    assert.equal(init?.method ?? 'GET', 'GET');
    assert.equal(init?.redirect, 'manual');
    return Response.json(order);
  }), true);
});

test('attempt recovery requires provider order state and totals to corroborate payment evidence', async () => {
  const paid = { ...order, status: 'paid', attempts: 3, amount_paid: 1000 };
  const authorized = { ...order, status: 'attempted', attempts: 2 };
  assert.equal(await verifyRecoveryOrder(payment, order.id, credentials, async () => Response.json(paid), 'captured'), true);
  assert.equal(await verifyRecoveryOrder(payment, order.id, credentials, async () => Response.json(authorized), 'authorized'), true);
  assert.equal(await verifyRecoveryOrder(payment, order.id, credentials, async () => Response.json(paid), 'authorized'), false);
  assert.equal(await verifyRecoveryOrder(payment, order.id, credentials,
    async () => Response.json({ ...paid, amount_paid: 500 }), 'captured'), false);
});

test('outbox retries explicit throttling and holds uncertain delivery for review', () => {
  assert.equal(paymentEmailOutcome({ sent: false, skipped: false, providerStatus: 429 }), 'retry');
  assert.equal(paymentEmailOutcome({ sent: false, skipped: false, providerStatus: 503 }), 'review');
  assert.equal(paymentEmailOutcome({ sent: true, skipped: false }), 'review');
  assert.equal(paymentEmailOutcome({ sent: true, skipped: false, messageId: 'provider-fixture' }), 'accepted');
});

test('JSON request parsing cancels a streamed body when it exceeds the byte limit', async () => {
  let cancelled = false;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) { controller.enqueue(new TextEncoder().encode('ééé')); },
    cancel() { cancelled = true; },
  });
  const request = new Request('https://fixture.invalid', {
    method: 'POST', body: stream, ...{ duplex: 'half' },
  });
  const result = await parseJsonBody(request, 8);
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.status, 413);
  assert.equal(cancelled, true);
});

test('recovery rejects unrelated, attempted, paid and unverifiable orders', async () => {
  for (const patch of [
    { id: 'order_other' }, { amount: 999 }, { currency: 'USD' }, { receipt: 'A-other' },
    { status: 'attempted' }, { status: 'paid' }, { attempts: 1 }, { amount_paid: 1000 },
    { notes: { ...order.notes, client_id: 'other' } },
  ]) {
    assert.equal(await verifyRecoveryOrder(payment, order.id, credentials,
      async () => Response.json({ ...order, ...patch })), false);
  }
  assert.equal(await verifyRecoveryOrder(payment, order.id, credentials, async () => new Response(null, { status: 404 })), false);
  assert.equal(await verifyRecoveryOrder(payment, 'order_../other', credentials, async () => {
    assert.fail('Invalid order ID must stop before provider lookup');
  }), false);
});
