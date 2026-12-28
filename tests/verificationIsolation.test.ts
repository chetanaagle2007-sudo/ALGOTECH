import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createSupabaseAdminClient } from '../functions/_lib/supabase.ts';
import { onRequest as enquiries } from '../functions/api/admin/enquiries.ts';
import { onRequest as payments } from '../functions/api/admin/payments.ts';
import { sendInvoiceNotification } from '../functions/api/emailNotifications.ts';
import { deliverLegacySubmission } from '../functions/api/submit.ts';

const env = {
  BREVO_API_KEY: 'fixture-not-a-credential', CONTACT_SENDER_EMAIL: 'sender@example.invalid',
  CONTACT_RECIPIENT_EMAIL: 'recipient@example.invalid', PUBLIC_PORTAL_URL: 'https://preview.example.invalid',
};
const actor = async () => ({ userId: 'fixture-admin', role: 'admin' as const, fullName: 'Fixture', email: 'user@example.invalid' });

test('outbound flags prevent invitations and outbox claims, including when the pause overrides enabled flags', async () => {
  const db = new Proxy({}, { get() { assert.fail('A paused operation must not access the database'); } }) as SupabaseClient;
  const cases = [
    { handler: enquiries, action: 'invite-client', flag: 'CLIENT_INVITATIONS_ENABLED', code: 'CLIENT_INVITES_DISABLED' },
    { handler: enquiries, action: 'dispatch-email', flag: 'ENQUIRY_EMAIL_DISPATCH_ENABLED', code: 'ENQUIRY_EMAIL_DISABLED' },
    { handler: payments, action: 'dispatch-email', flag: 'PAYMENT_EMAIL_DISPATCH_ENABLED', code: 'PAYMENT_EMAIL_DISABLED' },
  ];
  for (const { handler, action, flag, code } of cases) {
    for (const variant of [{ [flag]: 'false' }, { [flag]: 'true', OUTBOUND_COMMUNICATIONS_PAUSED: 'true' }]) {
      const response = await handler({
        request: new Request(`https://preview.example.invalid/api/admin/test?action=${action}`, { method: 'POST' }),
        env: { ...env, ...variant }, supabaseAdmin: db, authResolver: actor,
      });
      assert.equal(response.status, 503);
      assert.equal((await response.json() as { code: string }).code, code);
    }
  }
});

test('outbound pause covers direct notification and legacy webhook delivery', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => { throw new Error('unexpected network request'); });
  const paused = { ...env, OUTBOUND_COMMUNICATIONS_PAUSED: 'true' };
  const result = await sendInvoiceNotification({
    env: paused, correlationId: 'fixture', recipientEmail: 'client@example.invalid',
    invoiceNumber: 'Fixture-1', amountFormatted: '100', dueDate: '2027-01-01',
  });
  assert.deepEqual(result, { sent: false, skipped: true });
  const legacy = await deliverLegacySubmission({
    request: new Request('https://preview.example.invalid/api/submit', { method: 'POST' }),
    env: { CONTACT_WEBHOOK_URL: 'https://webhook.example.invalid', OUTBOUND_COMMUNICATIONS_PAUSED: 'true' },
  });
  assert.equal((await legacy.json() as { code: string }).code, 'DELIVERY_PAUSED');
  assert.equal(fetch.mock.callCount(), 0);
});

test('the server SDK sends a synthetic secret server key alongside the distinct end-user token', async (t) => {
  const secret = 'sb_secret_synthetic_fixture_only';
  const token = 'synthetic.user.token';
  const fetch = t.mock.method(globalThis, 'fetch', async (_url: Parameters<typeof globalThis.fetch>[0], options?: RequestInit) => {
    const headers = new Headers(options?.headers);
    assert.equal(headers.get('apikey'), secret);
    assert.equal(headers.get('authorization'), `Bearer ${token}`);
    return Response.json({ id: 'fixture-user' });
  });
  const db = createSupabaseAdminClient({ SUPABASE_URL: 'https://fixture.example.invalid', SUPABASE_SERVICE_ROLE_KEY: secret });
  const { data, error } = await db.auth.getUser(token);
  assert.equal(error, null);
  assert.equal(data.user?.id, 'fixture-user');
  assert.equal(fetch.mock.callCount(), 1);
});
