import fs from 'node:fs';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  sendAccountNotification,
  sendContactEnquiry,
  sendInvoiceNotification,
  sendNewMessageNotification,
  sendPaymentNotification,
  sendProjectUpdateNotification,
  sendProposalNotification,
  sendQuoteEnquiry,
} from '../functions/api/emailNotifications.ts';
import type { EmailProvider } from '../functions/api/emailService.ts';
import { onRequest as adminClientsHandler } from '../functions/api/admin/clients.ts';
import { onRequest as adminOverviewHandler } from '../functions/api/admin/overview.ts';
import { onRequest as adminProjectDetailHandler } from '../functions/api/admin/projects/[id].ts';
import { onRequest as adminProposalDetailHandler } from '../functions/api/admin/proposals/[id].ts';
import { onRequest as adminSettingsHandler } from '../functions/api/admin/settings.ts';
import { onRequest as invoicePdfHandler } from '../functions/api/invoices/[id]/pdf.ts';
import { onRequest as messageAttachmentsHandler } from '../functions/api/messages/attachments.ts';
import { onRequest as messagesHandler } from '../functions/api/messages/index.ts';
import { onRequest as paymentCreateOrderHandler } from '../functions/api/payments/create-order.ts';
import { onRequest as paymentVerifyHandler } from '../functions/api/payments/verify.ts';
import { onRequest as projectDetailHandler } from '../functions/api/projects/[id]/index.ts';
import { onRequest as proposalAcceptHandler } from '../functions/api/proposals/[id]/accept.ts';
import { onRequest as proposalPdfHandler } from '../functions/api/proposals/[id]/pdf.ts';
import { onRequest as razorpayWebhookHandler } from '../functions/api/webhooks/razorpay.ts';
import {
  hmacSha256Hex,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from '../functions/_lib/razorpay.ts';
import type { AuthenticatedActor, PlatformEnv } from '../functions/_lib/supabase.ts';
import { buildInvoicePdfBytes, buildProposalPdfBytes } from '../shared/pdfDocument.ts';
import {
  calculateProjectProgress,
  formatMinorCurrency,
  isValidProjectTransition,
  PROJECT_STATUSES,
  validateAttachmentMetadata,
} from '../shared/platform.ts';

type TableRows = Record<string, Array<Record<string, unknown>>>;

/**
 * Minimal deterministic Supabase query builder mock for isolated authorization, state, and webhook tests.
 */
function createMockSupabase(initialTables: TableRows = {}) {
  const tables: TableRows = structuredClone(initialTables);
  const rpcCalls: Array<{ fn: string; args: Record<string, unknown> }> = [];

  class MockQuery {
    private table: string;
    private filters: Array<(row: Record<string, unknown>) => boolean> = [];
    private pendingInsert: Array<Record<string, unknown>> | null = null;
    private pendingUpdate: Record<string, unknown> | null = null;
    private limitCount: number | null = null;

    constructor(table: string) {
      this.table = table;
    }

    select() {
      return this;
    }
    insert(payload: Record<string, unknown> | Array<Record<string, unknown>>) {
      this.pendingInsert = Array.isArray(payload) ? payload : [payload];
      return this;
    }
    update(payload: Record<string, unknown>) {
      this.pendingUpdate = payload;
      return this;
    }
    upsert(payload: Record<string, unknown>) {
      this.pendingInsert = [payload];
      return this;
    }
    eq(col: string, val: unknown) {
      this.filters.push((r) => r[col] === val);
      return this;
    }
    neq(col: string, val: unknown) {
      this.filters.push((r) => r[col] !== val);
      return this;
    }
    in(col: string, vals: unknown[]) {
      this.filters.push((r) => vals.includes(r[col]));
      return this;
    }
    is(col: string, val: unknown) {
      this.filters.push((r) => (r[col] ?? null) === val);
      return this;
    }
    order() {
      return this;
    }
    range() {
      return this;
    }
    limit(n: number) {
      this.limitCount = n;
      return this;
    }

    private executeRows(): { data: Array<Record<string, unknown>>; error: null; count: number } {
      const store = tables[this.table] ?? (tables[this.table] = []);

      if (this.pendingInsert) {
        const inserted = this.pendingInsert.map((item) => ({
          id: item.id || crypto.randomUUID(),
          created_at: new Date().toISOString(),
          ...item,
        }));
        store.push(...inserted);
        return { data: inserted, error: null, count: inserted.length };
      }

      if (this.pendingUpdate) {
        const updated: Array<Record<string, unknown>> = [];
        for (const row of store) {
          if (this.filters.every((fn) => fn(row))) {
            Object.assign(row, this.pendingUpdate);
            updated.push(row);
          }
        }
        return { data: updated, error: null, count: updated.length };
      }

      let matched = store.filter((row) => this.filters.every((fn) => fn(row)));
      if (this.limitCount != null) matched = matched.slice(0, this.limitCount);
      return { data: matched, error: null, count: matched.length };
    }

    async maybeSingle() {
      const res = this.executeRows();
      return { data: res.data[0] ?? null, error: null };
    }
    async single() {
      const res = this.executeRows();
      return { data: res.data[0] ?? null, error: res.data[0] ? null : { message: 'Not found' } };
    }
    then<TResult1 = unknown, TResult2 = never>(
      onfulfilled?: ((value: { data: Array<Record<string, unknown>>; error: null; count: number }) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
    ) {
      return Promise.resolve(this.executeRows()).then(onfulfilled, onrejected);
    }
  }

  const client = {
    tables,
    rpcCalls,
    from(table: string) {
      return new MockQuery(table);
    },
    storage: {
      from() {
        return {
          async createSignedUrl(path: string, expires: number) {
            return { data: { signedUrl: `https://storage.local/${path}?exp=${expires}` }, error: null };
          },
          async createSignedUploadUrl(path: string) {
            return { data: { signedUrl: `https://storage.local/upload/${path}`, token: 'mock-tok' }, error: null };
          },
        };
      },
    },
    async rpc(fn: string, args: Record<string, unknown>) {
      rpcCalls.push({ fn, args });
      return { data: { id: args.p_proposal_id, status: args.p_decision }, error: null };
    },
  };

  return client as unknown as import('@supabase/supabase-js').SupabaseClient & {
    tables: TableRows;
    rpcCalls: Array<{ fn: string; args: Record<string, unknown> }>;
  };
}

const CLIENT_A_ID = '11111111-1111-4111-8111-111111111111';
const CLIENT_B_ID = '22222222-2222-4222-8222-222222222222';
const ADMIN_ID = '33333333-3333-4333-8333-333333333333';
const CONV_B_ID = '44444444-4444-4444-8444-444444444444';
const PROPOSAL_B_ID = '55555555-5555-4555-8555-555555555555';
const PROJECT_A_ID = '66666666-6666-4666-8666-666666666666';
const INVOICE_A_ID = '77777777-7777-4777-8777-777777777777';

const clientActorA: AuthenticatedActor = {
  userId: CLIENT_A_ID,
  email: 'clienta@example.com',
  role: 'client',
  fullName: 'Client A',
};

const adminActor: AuthenticatedActor = {
  userId: ADMIN_ID,
  email: 'admin@example.com',
  role: 'admin',
  fullName: 'ALGOTECH Admin',
};

const baseEnv: PlatformEnv = {
  SUPABASE_URL: 'https://mock.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'mock-service-role-key',
  RAZORPAY_KEY_ID: 'rzp_test_mock_id',
  RAZORPAY_KEY_SECRET: 'rzp_test_mock_secret',
  RAZORPAY_WEBHOOK_SECRET: 'rzp_webhook_secret_mock',
};

describe('ALGOTECH P0–P7 Platform, Security, Workflow, PDF & Payment Suite', () => {
  it('P0: executes all 8 reusable notification functions cleanly and skips when unconfigured', async () => {
    const sentSubjects: string[] = [];
    const mockProvider: EmailProvider = {
      name: 'mock-brevo',
      async sendEmail(req) {
        sentSubjects.push(req.subject);
        return { ok: true, provider: 'mock-brevo', providerStatus: 201, messageId: '<msg@brevo>' };
      },
    };
    const env = {
      BREVO_API_KEY: 'xkeysib-mock',
      CONTACT_SENDER_EMAIL: 'ALGOTECH <chetanaagle2007@gmail.com>',
      CONTACT_RECIPIENT_EMAIL: 'chetanaagle2007@gmail.com',
    };

    const r1 = await sendContactEnquiry({
      env,
      correlationId: 'c1',
      provider: mockProvider,
      data: { fullName: 'A', email: 'a@example.com', subject: 'Hello', message: 'Long enough body', submittedAtIso: '2026-12-01T00:00:00Z' },
    });
    const r2 = await sendQuoteEnquiry({
      env,
      correlationId: 'c2',
      provider: mockProvider,
      data: {
        fullName: 'A',
        email: 'a@example.com',
        country: 'India',
        serviceRequired: 'Web Application',
        projectTitle: 'Portal',
        projectDescription: 'Detailed project scope.',
        currency: 'INR',
        estimatedBudget: 'INR 1L',
        expectedTimeline: '1 month',
        submittedAtIso: '2026-12-01T00:00:00Z',
      },
    });
    const r3 = await sendAccountNotification({ env, recipientEmail: 'u@example.com', eventLabel: 'Verified', summary: 'Active', correlationId: 'c3', provider: mockProvider });
    const r4 = await sendNewMessageNotification({ env, recipientEmail: 'u@example.com', senderDisplayName: 'Admin', conversationTitle: 'API', previewText: 'Hi', correlationId: 'c4', provider: mockProvider });
    const r5 = await sendProposalNotification({ env, recipientEmail: 'u@example.com', proposalTitle: 'MVP', version: 2, statusLabel: 'Sent', summary: 'Review', correlationId: 'c5', provider: mockProvider });
    const r6 = await sendProjectUpdateNotification({ env, recipientEmail: 'u@example.com', projectTitle: 'MVP', statusLabel: 'Development', updateSummary: 'Started', correlationId: 'c6', provider: mockProvider });
    const r7 = await sendInvoiceNotification({ env, recipientEmail: 'u@example.com', invoiceNumber: 'ALG-1', amountFormatted: 'INR 5000', dueDate: '2026-12-10', correlationId: 'c7', provider: mockProvider });
    const r8 = await sendPaymentNotification({ env, recipientEmail: 'u@example.com', invoiceNumber: 'ALG-1', amountFormatted: 'INR 5000', paymentStatusLabel: 'Confirmed', referenceId: 'RCPT-1', correlationId: 'c8', provider: mockProvider });

    for (const res of [r1, r2, r3, r4, r5, r6, r7, r8]) {
      assert.equal(res.sent, true);
    }
    assert.equal(sentSubjects.length, 8);

    const skipped = await sendAccountNotification({
      env: {},
      recipientEmail: 'u@example.com',
      eventLabel: 'Test',
      summary: 'Skipped',
      correlationId: 'c9',
    });
    assert.equal(skipped.sent, false);
    assert.equal(skipped.skipped, true);
  });

  it('P1/P7 Auth: blocks unauthenticated requests (401) and non-admin access to all admin routes (403)', async () => {
    const db = createMockSupabase();
    const unauthHandlers = [adminOverviewHandler, adminClientsHandler, adminSettingsHandler];
    for (const handler of unauthHandlers) {
      const res = await handler({
        request: new Request('https://algotech-website.pages.dev/api/admin/overview', { method: 'GET' }),
        env: baseEnv,
        supabaseAdmin: db,
        authResolver: async () => null,
      });
      assert.equal(res.status, 401);
    }

    for (const handler of unauthHandlers) {
      const res = await handler({
        request: new Request('https://algotech-website.pages.dev/api/admin/clients', { method: 'GET' }),
        env: baseEnv,
        supabaseAdmin: db,
        authResolver: async () => clientActorA,
      });
      assert.equal(res.status, 403);
      assert.equal(((await res.json()) as { code: string }).code, 'FORBIDDEN');
    }

    const adminRes = await adminOverviewHandler({
      request: new Request('https://algotech-website.pages.dev/api/admin/overview', { method: 'GET' }),
      env: baseEnv,
      supabaseAdmin: db,
      authResolver: async () => adminActor,
    });
    assert.equal(adminRes.status, 200);
  });

  it('P2 Messaging & Storage: enforces strict cross-client conversation isolation and attachment limits', async () => {
    const db = createMockSupabase({
      conversations: [{ id: CONV_B_ID, client_id: CLIENT_B_ID, subject: 'Client B Private Thread', status: 'open' }],
      messages: [{ id: '88888888-8888-4888-8888-888888888888', conversation_id: CONV_B_ID, sender_id: CLIENT_B_ID, sender_role: 'client', body: 'Secret' }],
    });

    // Client A tries to read Client B's conversation
    const crossRead = await messagesHandler({
      request: new Request(`https://algotech-website.pages.dev/api/messages?conversationId=${CONV_B_ID}`, { method: 'GET' }),
      env: baseEnv,
      supabaseAdmin: db,
      authResolver: async () => clientActorA,
    });
    assert.equal(crossRead.status, 403);

    // Client A tries to obtain signed download URL for Client B's conversation attachment
    const crossAttach = await messageAttachmentsHandler({
      request: new Request('https://algotech-website.pages.dev/api/messages/attachments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'download-url',
          conversationId: CONV_B_ID,
          objectPath: `${CLIENT_B_ID}/${CONV_B_ID}/spec.pdf`,
        }),
      }),
      env: baseEnv,
      supabaseAdmin: db,
      authResolver: async () => clientActorA,
    });
    assert.equal(crossAttach.status, 403);

    const badMime = validateAttachmentMetadata({ fileName: 'evil.exe', mimeType: 'application/x-msdownload', sizeBytes: 100 });
    assert.equal(badMime.valid, false);
    const badSize = validateAttachmentMetadata({ fileName: 'huge.pdf', mimeType: 'application/pdf', sizeBytes: 25 * 1024 * 1024 });
    assert.equal(badSize.valid, false);
    const okMeta = validateAttachmentMetadata({ fileName: '../scope doc.pdf', mimeType: 'application/pdf', sizeBytes: 2048 });
    assert.equal(okMeta.valid, true);
  });

  it('P3 Proposals: enforces version-locked acceptance, blocks edits to accepted proposals, and renders PDFs', async () => {
    const db = createMockSupabase({
      profiles: [{ id: CLIENT_B_ID, full_name: 'Client B', email: 'b@example.com', company_name: 'Beta Co' }],
      proposals: [
        {
          id: PROPOSAL_B_ID,
          client_id: CLIENT_B_ID,
          current_version: 2,
          title: 'Cloud Migration',
          overview: 'Structured cloud migration.',
          scope_of_work: 'Migrate DB and APIs.',
          deliverables: ['Architecture doc'],
          technologies: ['TypeScript'],
          currency: 'USD',
          subtotal_minor: 100000,
          discount_minor: 0,
          tax_minor: 0,
          total_minor: 100000,
          advance_amount_minor: 40000,
          payment_terms: '40% upfront',
          estimated_delivery: '4 weeks',
          conditions: 'Standard',
          status: 'sent',
        },
      ],
      proposal_items: [{ proposal_id: PROPOSAL_B_ID, version: 2, sort_order: 0, title: 'Migration', quantity: 1, unit_amount_minor: 100000, line_total_minor: 100000 }],
      proposal_milestones: [],
    });

    // Wrong client tries to accept Client B's proposal -> 403
    const crossAccept = await proposalAcceptHandler({
      request: new Request(`https://algotech-website.pages.dev/api/proposals/${PROPOSAL_B_ID}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ version: 2 }),
      }),
      env: baseEnv,
      params: { id: PROPOSAL_B_ID },
      supabaseAdmin: db,
      authResolver: async () => clientActorA,
    });
    assert.equal(crossAccept.status, 403);

    // Client B tries stale version v1 -> 409 PROPOSAL_VERSION_MISMATCH
    const staleAccept = await proposalAcceptHandler({
      request: new Request(`https://algotech-website.pages.dev/api/proposals/${PROPOSAL_B_ID}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ version: 1 }),
      }),
      env: baseEnv,
      params: { id: PROPOSAL_B_ID },
      supabaseAdmin: db,
      authResolver: async () => ({ ...clientActorA, userId: CLIENT_B_ID }),
    });
    assert.equal(staleAccept.status, 409);

    // Client B accepts exact version v2 -> 200 & RPC called
    const validAccept = await proposalAcceptHandler({
      request: new Request(`https://algotech-website.pages.dev/api/proposals/${PROPOSAL_B_ID}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ version: 2, note: 'Approved v2' }),
      }),
      env: baseEnv,
      params: { id: PROPOSAL_B_ID },
      supabaseAdmin: db,
      authResolver: async () => ({ ...clientActorA, userId: CLIENT_B_ID }),
    });
    assert.equal(validAccept.status, 200);
    assert.equal(db.rpcCalls[0]?.args.p_expected_version, 2);

    // Accepted proposal cannot be modified by Admin -> 409 PROPOSAL_LOCKED
    db.tables.proposals[0].status = 'accepted';
    const editLocked = await adminProposalDetailHandler({
      request: new Request(`https://algotech-website.pages.dev/api/admin/proposals/${PROPOSAL_B_ID}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Tampered' }),
      }),
      env: baseEnv,
      params: { id: PROPOSAL_B_ID },
      supabaseAdmin: db,
      authResolver: async () => adminActor,
    });
    assert.equal(editLocked.status, 409);

    // Binary %PDF-1.4 endpoint & builder test
    const pdfRes = await proposalPdfHandler({
      request: new Request(`https://algotech-website.pages.dev/api/proposals/${PROPOSAL_B_ID}/pdf`, { method: 'GET' }),
      env: baseEnv,
      params: { id: PROPOSAL_B_ID },
      supabaseAdmin: db,
      authResolver: async () => adminActor,
    });
    assert.equal(pdfRes.status, 200);
    assert.equal(pdfRes.headers.get('Content-Type'), 'application/pdf');
    const pdfText = new TextDecoder().decode(await pdfRes.arrayBuffer());
    assert.ok(pdfText.startsWith('%PDF-1.4'));
    assert.ok(pdfText.includes('Cloud Migration'));
    assert.ok(buildProposalPdfBytes({
      id: 'p1',
      title: 'Test PDF',
      version: 1,
      status: 'sent',
      clientName: 'Client',
      clientEmail: 'c@example.com',
      overview: 'Overview',
      scopeOfWork: 'Scope',
      deliverables: ['Code'],
      technologies: ['React'],
      currency: 'INR',
      subtotalMinor: 10000,
      discountMinor: 0,
      taxMinor: 0,
      totalMinor: 10000,
      advanceAmountMinor: 5000,
      paymentTerms: '50/50',
      estimatedDelivery: '2 weeks',
      conditions: '',
      items: [{ title: 'Setup', quantity: 1, unitAmountMinor: 10000, lineTotalMinor: 10000 }],
      milestones: [],
    }).byteLength > 500);
  });

  it('P4 Projects: validates all 15 lifecycle statuses, allowed transitions, real progress, and client isolation', async () => {
    assert.equal(PROJECT_STATUSES.length, 15);
    assert.equal(isValidProjectTransition('Approved', 'Advance Payment Pending'), true);
    assert.equal(isValidProjectTransition('Delivered', 'In Progress'), false);
    assert.equal(calculateProjectProgress([]), 0);
    assert.equal(calculateProjectProgress([{ status: 'completed' }, { status: 'pending' }]), 50);

    const db = createMockSupabase({
      projects: [{ id: PROJECT_A_ID, client_id: CLIENT_A_ID, title: 'Analytics Portal', status: 'Enquiry Received' }],
    });

    // Client B cannot access Client A's project
    const crossProj = await projectDetailHandler({
      request: new Request(`https://algotech-website.pages.dev/api/projects/${PROJECT_A_ID}`, { method: 'GET' }),
      env: baseEnv,
      params: { id: PROJECT_A_ID },
      supabaseAdmin: db,
      authResolver: async () => ({ ...clientActorA, userId: CLIENT_B_ID }),
    });
    assert.equal(crossProj.status, 403);

    // Invalid jump Enquiry Received -> Delivered rejected (409)
    const badTransition = await adminProjectDetailHandler({
      request: new Request(`https://algotech-website.pages.dev/api/admin/projects/${PROJECT_A_ID}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Delivered' }),
      }),
      env: baseEnv,
      params: { id: PROJECT_A_ID },
      supabaseAdmin: db,
      authResolver: async () => adminActor,
    });
    assert.equal(badTransition.status, 409);

    // Valid step Enquiry Received -> Under Review accepted (200)
    const okTransition = await adminProjectDetailHandler({
      request: new Request(`https://algotech-website.pages.dev/api/admin/projects/${PROJECT_A_ID}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Under Review' }),
      }),
      env: baseEnv,
      params: { id: PROJECT_A_ID },
      supabaseAdmin: db,
      authResolver: async () => adminActor,
    });
    assert.equal(okTransition.status, 200);
  });

  it('P5 Invoices & Razorpay: verifies missing-config 503, HMAC payment verification, raw webhook validation, idempotency & out-of-order guard', async () => {
    const db = createMockSupabase({
      profiles: [{ id: CLIENT_A_ID, full_name: 'Client A', email: 'clienta@example.com', company_name: 'Acme' }],
      billing_settings: [{ id: 'default', business_display_name: 'ALGOTECH', tax_registration_label: '', tax_registration_id: '' }],
      invoices: [
        {
          id: INVOICE_A_ID,
          invoice_number: 'ALG-2026-0001',
          client_id: CLIENT_A_ID,
          invoice_kind: 'advance',
          currency: 'INR',
          subtotal_minor: 500000,
          tax_minor: 0,
          total_minor: 500000,
          paid_minor: 0,
          refunded_minor: 0,
          payment_terms: 'Due in 7 days',
          due_date: '2026-12-15',
          status: 'issued',
          created_at: '2026-12-01T00:00:00Z',
        },
      ],
      invoice_items: [{ invoice_id: INVOICE_A_ID, sort_order: 0, description: 'Phase 1 Advance', quantity: 1, unit_amount_minor: 500000, line_total_minor: 500000 }],
      payments: [{ id: '99999999-9999-4999-8999-999999999999', invoice_id: INVOICE_A_ID, client_id: CLIENT_A_ID, provider: 'razorpay', provider_order_id: 'order_mock_1', currency: 'INR', amount_minor: 500000, status: 'created' }],
      payment_events: [],
      refunds: [],
    });

    // Missing Razorpay secrets -> 503 PAYMENT_NOT_CONFIGURED (never fakes payment)
    const disabledOrder = await paymentCreateOrderHandler({
      request: new Request('https://algotech-website.pages.dev/api/payments/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invoiceId: INVOICE_A_ID }),
      }),
      env: { SUPABASE_URL: 'https://mock.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'mock' },
      supabaseAdmin: db,
      authResolver: async () => clientActorA,
    });
    assert.equal(disabledOrder.status, 503);

    // Invalid checkout HMAC rejected -> 400 INVALID_SIGNATURE
    const badSigVerify = await paymentVerifyHandler({
      request: new Request('https://algotech-website.pages.dev/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          razorpay_order_id: 'order_mock_1',
          razorpay_payment_id: 'pay_mock_1',
          razorpay_signature: 'tampered_signature',
        }),
      }),
      env: baseEnv,
      supabaseAdmin: db,
      authResolver: async () => clientActorA,
    });
    assert.equal(badSigVerify.status, 400);

    // Valid checkout HMAC + mocked Razorpay payment verification marks captured & updates invoice paid
    const validCheckoutSig = await hmacSha256Hex('rzp_test_mock_secret', 'order_mock_1|pay_mock_1');
    assert.equal(
      await verifyRazorpayPaymentSignature({
        orderId: 'order_mock_1',
        paymentId: 'pay_mock_1',
        signature: validCheckoutSig,
        keySecret: 'rzp_test_mock_secret',
      }),
      true,
    );

    const okVerify = await paymentVerifyHandler({
      request: new Request('https://algotech-website.pages.dev/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          razorpay_order_id: 'order_mock_1',
          razorpay_payment_id: 'pay_mock_1',
          razorpay_signature: validCheckoutSig,
        }),
      }),
      env: baseEnv,
      supabaseAdmin: db,
      authResolver: async () => clientActorA,
      fetchImpl: (async () =>
        new Response(
          JSON.stringify({ id: 'pay_mock_1', order_id: 'order_mock_1', amount: 500000, currency: 'INR', status: 'captured', method: 'upi' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )) as typeof fetch,
    });
    assert.equal(okVerify.status, 200);
    assert.equal(db.tables.invoices[0].status, 'paid');

    // Webhook rejects tampered signature (401)
    const rawWebhookBody = JSON.stringify({
      event: 'payment.failed',
      payload: { payment: { entity: { id: 'pay_mock_1', order_id: 'order_mock_1', amount: 500000, currency: 'INR', status: 'failed' } } },
    });
    const invalidWebhookRes = await razorpayWebhookHandler({
      request: new Request('https://algotech-website.pages.dev/api/webhooks/razorpay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': 'wrong', 'x-razorpay-event-id': 'evt_1' },
        body: rawWebhookBody,
      }),
      env: baseEnv,
      supabaseAdmin: db,
    });
    assert.equal(invalidWebhookRes.status, 401);

    // Out-of-order delayed payment.failed with VALID signature must NOT downgrade captured payment!
    const validWebhookSig = await hmacSha256Hex('rzp_webhook_secret_mock', rawWebhookBody);
    assert.equal(
      await verifyRazorpayWebhookSignature({ rawBody: rawWebhookBody, signature: validWebhookSig, webhookSecret: 'rzp_webhook_secret_mock' }),
      true,
    );
    const outOfOrderRes = await razorpayWebhookHandler({
      request: new Request('https://algotech-website.pages.dev/api/webhooks/razorpay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': validWebhookSig, 'x-razorpay-event-id': 'evt_1' },
        body: rawWebhookBody,
      }),
      env: baseEnv,
      supabaseAdmin: db,
    });
    assert.equal(outOfOrderRes.status, 200);
    assert.equal(db.tables.payments[0].status, 'captured');

    // Duplicate webhook evt_1 deduplicated cleanly
    const dupRes = await razorpayWebhookHandler({
      request: new Request('https://algotech-website.pages.dev/api/webhooks/razorpay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': validWebhookSig, 'x-razorpay-event-id': 'evt_1' },
        body: rawWebhookBody,
      }),
      env: baseEnv,
      supabaseAdmin: db,
    });
    const dupJson = (await dupRes.json()) as { ok: boolean; deduplicated?: boolean };
    assert.equal(dupJson.deduplicated, true);

    // Invoice PDF endpoint & formatter
    const invPdf = await invoicePdfHandler({
      request: new Request(`https://algotech-website.pages.dev/api/invoices/${INVOICE_A_ID}/pdf`, { method: 'GET' }),
      env: baseEnv,
      params: { id: INVOICE_A_ID },
      supabaseAdmin: db,
      authResolver: async () => clientActorA,
    });
    assert.equal(invPdf.status, 200);
    const invPdfText = new TextDecoder().decode(await invPdf.arrayBuffer());
    assert.ok(invPdfText.startsWith('%PDF-1.4'));
    assert.ok(invPdfText.includes('ALG-2026-0001'));
    assert.ok(formatMinorCurrency(500000, 'INR').includes('5,000.00'));
    assert.ok(buildInvoicePdfBytes({
      invoiceNumber: 'ALG-2026-0001',
      status: 'paid',
      invoiceKind: 'advance',
      businessName: 'ALGOTECH',
      clientName: 'Client A',
      clientEmail: 'clienta@example.com',
      currency: 'INR',
      subtotalMinor: 500000,
      taxMinor: 0,
      totalMinor: 500000,
      paidMinor: 500000,
      dueDate: '2026-12-15',
      issuedAt: '2026-12-01T00:00:00Z',
      paymentTerms: 'Due in 7 days',
      items: [{ description: 'Phase 1', quantity: 1, unitAmountMinor: 500000, lineTotalMinor: 500000 }],
      payments: [],
    }).byteLength > 500);
  });

  it('SQL Migrations: enforces FORCE ROW LEVEL SECURITY, role escalation prevention, and private storage buckets', () => {
    const schemaSql = fs.readFileSync('supabase/migrations/0001_initial_schema.sql', 'utf8');
    const rlsSql = fs.readFileSync('supabase/migrations/0002_rls_and_grants.sql', 'utf8');
    const bootstrapSql = fs.readFileSync('supabase/bootstrap_first_admin.sql', 'utf8');

    assert.ok(schemaSql.includes('create or replace function public.respond_to_proposal_version'));
    assert.ok(schemaSql.includes('trg_admin_audit_logs_immutable'));
    assert.ok(schemaSql.includes('trg_payment_events_immutable'));
    assert.ok(schemaSql.includes('trg_proposal_acceptances_immutable'));
    assert.ok(schemaSql.includes('trg_project_activity_immutable'));

    for (const table of ['profiles', 'user_roles', 'admin_audit_logs', 'enquiries', 'proposals', 'projects', 'conversations', 'messages', 'invoices', 'payments', 'payment_events']) {
      assert.ok(rlsSql.includes(`alter table public.${table} force row level security;`), `Missing FORCE RLS on ${table}`);
    }
    assert.ok(rlsSql.includes('revoke insert, update, delete on public.user_roles from authenticated, anon;'));
    assert.ok(rlsSql.includes("'message-attachments',\n    false,"));
    assert.ok(rlsSql.includes("'project-documents',\n    false,"));
    assert.ok(bootstrapSql.includes("where role = 'admin'"));
  });
});
