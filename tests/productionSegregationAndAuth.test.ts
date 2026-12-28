import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { SupabaseClient } from '@supabase/supabase-js';
import { onRequest as adminOverview } from '../functions/api/admin/overview.ts';
import { onRequest as adminClients } from '../functions/api/admin/clients.ts';
import { onRequest as adminEnquiries } from '../functions/api/admin/enquiries.ts';
import { onRequest as adminInvoices } from '../functions/api/admin/invoices/index.ts';
import { onRequest as adminPayments } from '../functions/api/admin/payments.ts';
import { onRequest as adminProjects } from '../functions/api/admin/projects/index.ts';
import { onRequest as adminProjectDetail } from '../functions/api/admin/projects/[id].ts';
import { onRequest as adminProposals } from '../functions/api/admin/proposals/index.ts';
import { onRequest as adminProposalDetail } from '../functions/api/admin/proposals/[id].ts';
import { onRequest as adminSettings } from '../functions/api/admin/settings.ts';
import { onRequest as adminAuditLogs } from '../functions/api/admin/audit-logs.ts';
import { onRequest as listInvoices } from '../functions/api/invoices/index.ts';
import { onRequest as listProjects } from '../functions/api/projects/index.ts';
import { onRequest as listProposals } from '../functions/api/proposals/index.ts';
import { onRequest as listMessages } from '../functions/api/messages/index.ts';
import { onRequest as listNotifications } from '../functions/api/notifications/index.ts';
import { shouldIncludeArchivedTest } from '../functions/_lib/testDataSegregation.ts';

const TEST_ENV = {
  SUPABASE_URL: 'https://fixture.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_fixture',
  PUBLIC_PORTAL_URL: 'https://algotech-website.pages.dev',
};

const b64u = (v: unknown) => Buffer.from(JSON.stringify(v)).toString('base64url');
const FAKE_JWT = `${b64u({ alg: 'HS256', typ: 'JWT' })}.${b64u({ sub: 'google-client-fixture' })}.fixture_sig`;

function makeAuthMockAdminClient(tableData: Record<string, unknown[]>, role: 'client' | 'admin' = 'client'): SupabaseClient {
  const makeBuilder = (table: string) => {
    const rows = tableData[table] ?? [];
    let filtered = [...rows];
    const builder: Record<string, unknown> = {
      select: () => builder,
      eq: (col: string, val: unknown) => {
        filtered = filtered.filter((r) => (r as Record<string, unknown>)[col] === val);
        return builder;
      },
      neq: (col: string, val: unknown) => {
        filtered = filtered.filter((r) => (r as Record<string, unknown>)[col] !== val);
        return builder;
      },
      in: (col: string, vals: unknown[]) => {
        filtered = filtered.filter((r) => vals.includes((r as Record<string, unknown>)[col]));
        return builder;
      },
      is: (col: string, val: unknown) => {
        filtered = filtered.filter((r) => (r as Record<string, unknown>)[col] === val);
        return builder;
      },
      order: () => builder,
      limit: () => builder,
      range: () => Promise.resolve({ data: filtered, error: null, count: filtered.length }),
      maybeSingle: () => {
        if (table === 'user_roles') return Promise.resolve({ data: { role }, error: null });
        if (table === 'profiles') return Promise.resolve({ data: { full_name: 'Google User' }, error: null });
        return Promise.resolve({ data: filtered[0] ?? null, error: null });
      },
      single: () => Promise.resolve({ data: filtered[0] ?? null, error: null }),
      then: (resolve: (val: unknown) => void, reject?: (err: unknown) => void) =>
        Promise.resolve({ data: filtered, error: null, count: filtered.length }).then(resolve, reject),
    };
    return builder;
  };

  return {
    auth: {
      // Simulate a Google OAuth user with SPOOFED admin claims in user_metadata/app_metadata!
      getUser: async () => ({
        data: {
          user: {
            id: '11111111-1111-4111-8111-111111111111',
            email: role === 'admin' ? 'owner@example.com' : 'google-client@example.com',
            email_confirmed_at: '2026-12-20T00:00:00Z',
            is_anonymous: false,
            app_metadata: { provider: 'google', providers: ['google'], role: 'admin' },
            user_metadata: { role: 'admin', is_admin: true, full_name: 'Spoofed Google User' },
          },
        },
        error: null,
      }),
    },
    from: (table: string) => makeBuilder(table),
    rpc: async () => {
      throw new Error('Non-admin must NEVER reach admin RPCs');
    },
  } as unknown as SupabaseClient;
}

test('non-admin Google OAuth user (even with spoofed admin metadata) gets 403 on ALL 11 /api/admin/* endpoints', async () => {
  const db = makeAuthMockAdminClient({}, 'client');
  const headers = { Authorization: `Bearer ${FAKE_JWT}`, 'Content-Type': 'application/json' };
  const sampleId = '22222222-2222-4222-8222-222222222222';

  const calls: Array<{ name: string; res: Response }> = [
    { name: 'overview', res: await adminOverview({ request: new Request('https://algotech.test/api/admin/overview', { headers }), env: TEST_ENV, supabaseAdmin: db }) },
    { name: 'clients', res: await adminClients({ request: new Request('https://algotech.test/api/admin/clients', { headers }), env: TEST_ENV, supabaseAdmin: db }) },
    { name: 'enquiries', res: await adminEnquiries({ request: new Request('https://algotech.test/api/admin/enquiries', { headers }), env: TEST_ENV, supabaseAdmin: db }) },
    { name: 'invoices POST', res: await adminInvoices({ request: new Request('https://algotech.test/api/admin/invoices', { method: 'POST', headers, body: '{}' }), env: TEST_ENV, supabaseAdmin: db }) },
    { name: 'payments GET', res: await adminPayments({ request: new Request('https://algotech.test/api/admin/payments', { headers }), env: TEST_ENV, supabaseAdmin: db }) },
    { name: 'projects POST', res: await adminProjects({ request: new Request('https://algotech.test/api/admin/projects', { method: 'POST', headers, body: '{}' }), env: TEST_ENV, supabaseAdmin: db }) },
    { name: 'projects/[id] PATCH', res: await adminProjectDetail({ request: new Request(`https://algotech.test/api/admin/projects/${sampleId}`, { method: 'PATCH', headers, body: '{}' }), env: TEST_ENV, params: { id: sampleId }, supabaseAdmin: db }) },
    { name: 'proposals POST', res: await adminProposals({ request: new Request('https://algotech.test/api/admin/proposals', { method: 'POST', headers, body: '{}' }), env: TEST_ENV, supabaseAdmin: db }) },
    { name: 'proposals/[id] PATCH', res: await adminProposalDetail({ request: new Request(`https://algotech.test/api/admin/proposals/${sampleId}`, { method: 'PATCH', headers, body: '{}' }), env: TEST_ENV, params: { id: sampleId }, supabaseAdmin: db }) },
    { name: 'settings GET', res: await adminSettings({ request: new Request('https://algotech.test/api/admin/settings', { headers }), env: TEST_ENV, supabaseAdmin: db }) },
    { name: 'audit-logs GET', res: await adminAuditLogs({ request: new Request('https://algotech.test/api/admin/audit-logs', { headers }), env: TEST_ENV, supabaseAdmin: db }) },
  ];

  for (const c of calls) {
    assert.equal(c.res.status, 403, `${c.name} should return 403 for non-admin Google user, got ${c.res.status}`);
    const body = (await c.res.json()) as { code?: string };
    assert.equal(body.code, 'FORBIDDEN', `${c.name} should return FORBIDDEN code`);
  }
});

test('shouldIncludeArchivedTest allows ONLY admin with explicit query param', () => {
  assert.equal(shouldIncludeArchivedTest('https://algotech.test/api/invoices?includeArchivedTest=true', 'client'), false);
  assert.equal(shouldIncludeArchivedTest('https://algotech.test/api/invoices', 'admin'), false);
  assert.equal(shouldIncludeArchivedTest('https://algotech.test/api/invoices?includeArchivedTest=false', 'admin'), false);
  assert.equal(shouldIncludeArchivedTest('https://algotech.test/api/invoices?includeArchivedTest=true', 'admin'), true);
});

test('default admin API views exclude preserved Test Mode invoices, payments, events, clients, audit logs, enquiries, projects, proposals, conversations & QA notifications', async () => {
  const qaUser = '63ad5ef8-2571-4777-9072-f103873f1369';
  const realUser = '99999999-9999-4999-8999-999999999999';
  const ownerId = '11111111-1111-4111-8111-111111111111';
  const qaInvoice = '9da4a2f0-366b-4a9c-8d21-17f7876c4f84';
  const realInvoice = '88888888-8888-4888-8888-888888888888';
  const qaPayment = '48ac684f-0280-414e-bdb1-1a2da9045e04';
  const realPayment = '77777777-7777-4777-8777-777777777777';
  const qaAudit = 'ab5ec6e8-e413-4d1c-904b-401a977da994';
  const realAudit = '220bd978-9847-4bbd-9d0e-d33942f4aff2';
  const qaEnquiry = 'ec66910a-d225-4d23-b7aa-ae5538caaf87';
  const realEnquiry = '66666666-6666-4666-8666-666666666666';
  const qaProject = '258d4ca9-3825-4231-8e80-ea65935ce8a3';
  const realProject = '55555555-5555-4555-8555-555555555555';
  const qaProposal = '2b191d17-11e8-4267-b6aa-0028d6569e18';
  const realProposal = '44444444-4444-4444-8444-444444444444';
  const qaConv = 'd11f75b2-8f4e-4ecf-a19e-d6ee726e2536';
  const realConv = '33333333-3333-4333-8333-333333333333';
  const qaNotif = '2b375b7e-d7b5-4f00-9181-34accbfec749';
  const realNotif = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

  const db = makeAuthMockAdminClient({
    production_segregated_entities: [
      { entity_type: 'user', entity_id: qaUser },
      { entity_type: 'invoice', entity_id: qaInvoice },
      { entity_type: 'payment', entity_id: qaPayment },
      { entity_type: 'audit_log', entity_id: qaAudit },
      { entity_type: 'enquiry', entity_id: qaEnquiry },
      { entity_type: 'project', entity_id: qaProject },
      { entity_type: 'proposal', entity_id: qaProposal },
      { entity_type: 'conversation', entity_id: qaConv },
      { entity_type: 'notification', entity_id: qaNotif },
    ],
    profiles: [
      { id: qaUser, email: 'qa-gate2-client-a@algotech-qa.invalid' },
      { id: realUser, email: 'real-client@example.com' },
    ],
    user_roles: [
      { user_id: qaUser, role: 'client' },
      { user_id: realUser, role: 'client' },
    ],
    invoices: [
      { id: qaInvoice, client_id: qaUser, invoice_number: 'ALG-G4TEST-100INR', total_minor: 10000, paid_minor: 10000, status: 'paid' },
      { id: realInvoice, client_id: realUser, invoice_number: 'ALG-2026-REAL01', total_minor: 2500000, paid_minor: 0, status: 'issued' },
    ],
    payments: [
      { id: qaPayment, invoice_id: qaInvoice, client_id: qaUser, amount_minor: 10000, status: 'captured' },
      { id: realPayment, invoice_id: realInvoice, client_id: realUser, amount_minor: 2500000, status: 'captured' },
    ],
    payment_events: [
      { id: 'e1', payment_id: qaPayment, invoice_id: qaInvoice },
      { id: 'e2', payment_id: realPayment, invoice_id: realInvoice },
    ],
    refunds: [],
    payment_email_outbox: [
      { payment_id: qaPayment },
      { payment_id: realPayment },
    ],
    admin_audit_logs: [
      { id: qaAudit, actor_user_id: qaUser, action: 'invoice_issued' },
      { id: realAudit, actor_user_id: ownerId, action: 'bootstrap_first_admin' },
    ],
    enquiries: [
      { id: qaEnquiry, client_id: null, email: 'demo@example.invalid', subject_or_title: 'demo' },
      { id: realEnquiry, client_id: realUser, email: 'real-client@example.com', subject_or_title: 'Real Project' },
    ],
    projects: [
      { id: qaProject, client_id: qaUser, title: 'QA Project' },
      { id: realProject, client_id: realUser, title: 'Real Project' },
    ],
    proposals: [
      { id: qaProposal, client_id: qaUser, title: 'QA Proposal' },
      { id: realProposal, client_id: realUser, title: 'Real Proposal' },
    ],
    conversations: [
      { id: qaConv, client_id: qaUser, subject: 'QA Thread' },
      { id: realConv, client_id: realUser, subject: 'Real Thread' },
    ],
    notifications: [
      { id: qaNotif, user_id: ownerId, read_at: null, title: 'QA Alert' },
      { id: realNotif, user_id: ownerId, read_at: null, title: 'Real Alert' },
    ],
  }, 'admin');

  const headers = { Authorization: `Bearer ${FAKE_JWT}` };

  // Default admin views MUST exclude all segregated Test Mode records
  const invRes = (await (await listInvoices({ request: new Request('https://algotech.test/api/invoices', { headers }), env: TEST_ENV, supabaseAdmin: db })).json()) as { invoices: Array<{ id: string }>; total: number };
  assert.deepEqual(invRes.invoices.map((i) => i.id), [realInvoice]);
  assert.equal(invRes.total, 1);

  const payRes = (await (await adminPayments({ request: new Request('https://algotech.test/api/admin/payments', { headers }), env: TEST_ENV, supabaseAdmin: db })).json()) as { payments: Array<{ id: string }>; events: Array<{ id: string }> };
  assert.deepEqual(payRes.payments.map((p) => p.id), [realPayment]);
  assert.deepEqual(payRes.events.map((e) => e.id), ['e2']);

  const cliRes = (await (await adminClients({ request: new Request('https://algotech.test/api/admin/clients', { headers }), env: TEST_ENV, supabaseAdmin: db })).json()) as { clients: Array<{ id: string }>; total: number };
  assert.deepEqual(cliRes.clients.map((c) => c.id), [realUser]);
  assert.equal(cliRes.total, 1);

  const audRes = (await (await adminAuditLogs({ request: new Request('https://algotech.test/api/admin/audit-logs', { headers }), env: TEST_ENV, supabaseAdmin: db })).json()) as { logs: Array<{ id: string }>; total: number };
  assert.deepEqual(audRes.logs.map((l) => l.id), [realAudit]);

  const enqRes = (await (await adminEnquiries({ request: new Request('https://algotech.test/api/admin/enquiries', { headers }), env: TEST_ENV, supabaseAdmin: db })).json()) as { enquiries: Array<{ id: string }> };
  assert.deepEqual(enqRes.enquiries.map((e) => e.id), [realEnquiry]);

  const projRes = (await (await listProjects({ request: new Request('https://algotech.test/api/projects', { headers }), env: TEST_ENV, supabaseAdmin: db })).json()) as { projects: Array<{ id: string }> };
  assert.deepEqual(projRes.projects.map((p) => p.id), [realProject]);

  const propRes = (await (await listProposals({ request: new Request('https://algotech.test/api/proposals', { headers }), env: TEST_ENV, supabaseAdmin: db })).json()) as { proposals: Array<{ id: string }> };
  assert.deepEqual(propRes.proposals.map((p) => p.id), [realProposal]);

  const msgRes = (await (await listMessages({ request: new Request('https://algotech.test/api/messages', { headers }), env: TEST_ENV, supabaseAdmin: db })).json()) as { conversations: Array<{ id: string }> };
  assert.deepEqual(msgRes.conversations.map((c) => c.id), [realConv]);

  const notifRes = (await (await listNotifications({ request: new Request('https://algotech.test/api/notifications', { headers }), env: TEST_ENV, supabaseAdmin: db })).json()) as { notifications: Array<{ id: string }>; unreadCount: number };
  assert.deepEqual(notifRes.notifications.map((n) => n.id), [realNotif]);
  assert.equal(notifRes.unreadCount, 1);

  // Admin WITH ?includeArchivedTest=true CAN inspect preserved historical evidence
  const archivedInvRes = (await (await listInvoices({ request: new Request('https://algotech.test/api/invoices?includeArchivedTest=true', { headers }), env: TEST_ENV, supabaseAdmin: db })).json()) as { invoices: Array<{ id: string }> };
  assert.equal(archivedInvRes.invoices.length, 2);

  const archivedPayRes = (await (await adminPayments({ request: new Request('https://algotech.test/api/admin/payments?includeArchivedTest=true', { headers }), env: TEST_ENV, supabaseAdmin: db })).json()) as { payments: Array<{ id: string }>; events: Array<{ id: string }> };
  assert.equal(archivedPayRes.payments.length, 2);
  assert.equal(archivedPayRes.events.length, 2);
});
