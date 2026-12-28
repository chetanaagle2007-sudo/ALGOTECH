import { createClient } from '@supabase/supabase-js';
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
import { onRequest as tenantProjectCreateHandler } from '../functions/api/admin/projects/index.ts';
import { onRequest as tenantInvoiceCreateHandler } from '../functions/api/admin/invoices/index.ts';
import { onRequest as tenantProposalCreateHandler } from '../functions/api/admin/proposals/index.ts';
import { validateClientReference } from '../functions/_lib/clientReferences.ts';
import { onRequest as adminProposalDetailHandler } from '../functions/api/admin/proposals/[id].ts';
import { onRequest as adminSettingsHandler } from '../functions/api/admin/settings.ts';
import { onRequest as invoicePdfHandler } from '../functions/api/invoices/[id]/pdf.ts';
import { onRequest as messageAttachmentsHandler } from '../functions/api/messages/attachments.ts';
import { onRequest as messagesHandler } from '../functions/api/messages/index.ts';
import { onRequest as paymentCreateOrderHandler } from '../functions/api/payments/create-order.ts';
import { onRequest as paymentVerifyHandler } from '../functions/api/payments/verify.ts';
import { onRequest as projectDetailHandler } from '../functions/api/projects/[id]/index.ts';
import { onRequest as projectDocumentsHandler } from '../functions/api/projects/[id]/documents.ts';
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
function createMockSupabase(
  initialTables: TableRows = {},
  storageObjects: Array<string | { path: string; size: number; mimetype: string }> = [],
  documentRpc?: (fn: string, args: Record<string, unknown>) => { data: unknown; error: unknown },
  openDocument?: (path: string) => Promise<{ data: ReadableStream | null; error: unknown }>,
) {
  const tables: TableRows = structuredClone(initialTables);
  const rpcCalls: Array<{ fn: string; args: Record<string, unknown> }> = [];
  const signedUrlCalls: Array<{ path: string; expires: number }> = [];
  const documentDownloadCalls: string[] = [];

  class MockQuery {
    private table: string;
    private filters: Array<(row: Record<string, unknown>) => boolean> = [];
    private pendingInsert: Array<Record<string, unknown>> | null = null;
    private pendingUpdate: Record<string, unknown> | null = null;
    private limitCount: number | null = null;
    private selectedColumns: string[] | null = null;

    constructor(table: string) {
      this.table = table;
    }

    select(columns?: string) {
      if (columns && columns.trim() !== '*') {
        this.selectedColumns = columns.split(',').map((column) => column.trim());
      }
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

      if (this.selectedColumns) {
        matched = matched.map((row) => {
          const projected: Record<string, unknown> = {};

          for (const column of this.selectedColumns ?? []) {
            if (Object.prototype.hasOwnProperty.call(row, column)) {
              projected[column] = row[column];
            }
          }

          return projected;
        });
      }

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
    signedUrlCalls,
    documentDownloadCalls,
    from(table: string) {
      return new MockQuery(table);
    },
    storage: {
      from() {
        return {
          download(path: string, _options: unknown, request: RequestInit) {
            assert.equal(request.redirect, 'manual');
            assert.equal(request.cache, 'no-store');
            documentDownloadCalls.push(path);
            return {
              asStream: () => openDocument?.(path)
                ?? Promise.resolve({ data: new Response('mock document bytes').body, error: null }),
            };
          },
          async createSignedUrl(path: string, expires: number) {
            signedUrlCalls.push({ path, expires });
            return { data: { signedUrl: `https://storage.local/${path}?exp=${expires}` }, error: null };
          },
          async createSignedUploadUrl(path: string) {
            return { data: { signedUrl: `https://storage.local/upload/${path}`, token: 'mock-tok' }, error: null };
          },
          async list(folder: string, options?: { search?: string; limit?: number }) {
            const files = storageObjects
              .map((item) => typeof item === 'string'
                ? { path: item, size: 2048, mimetype: 'application/pdf' }
                : item)
              .filter((item) => item.path.substring(0, item.path.lastIndexOf('/')) === folder)
              .map((item) => ({
                name: item.path.substring(item.path.lastIndexOf('/') + 1),
                id: 'mock-storage-object',
                metadata: { size: item.size, mimetype: item.mimetype },
              }))
              .filter((file) => !options?.search || file.name.includes(options.search))
              .slice(0, options?.limit ?? 100);
            return { data: files, error: null };
          },
        };
      },
    },
    async rpc(fn: string, args: Record<string, unknown> = {}) {
      rpcCalls.push({ fn, args });
      if (fn === 'admin_operational_overview') {
        return { data: { metrics: { totalEnquiries: tables.enquiries?.length ?? 0 }, recentAuditLogs: [] }, error: null };
      }
      if (['list_authorized_project_documents', 'authorized_project_document_delivery', 'register_project_document'].includes(fn)) {
        return documentRpc?.(fn, args) ?? { data: fn === 'list_authorized_project_documents' ? [] : null, error: null };
      }
      if (fn === 'deliver_portal_message') {
        return { data: { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', conversation_id: args.p_conversation_id }, error: null };
      }
      return { data: { id: args.p_proposal_id, status: args.p_decision }, error: null };
    },
  };

  return client as unknown as import('@supabase/supabase-js').SupabaseClient & {
    tables: TableRows;
    rpcCalls: Array<{ fn: string; args: Record<string, unknown> }>;
    signedUrlCalls: Array<{ path: string; expires: number }>;
    documentDownloadCalls: string[];
  };
}

const CLIENT_A_ID = '11111111-1111-4111-8111-111111111111';
const CLIENT_B_ID = '22222222-2222-4222-8222-222222222222';

// Fixture results at the RPC boundary. PostgreSQL policy tests live in
// documentAuthorization.sql and exercise the actual authorization predicate.
function documentRpcFixture(
  documents: Array<Record<string, unknown>>,
  visibleClientIds: string[],
) {
  const safeColumns = [
    'id', 'project_id', 'title', 'category', 'mime_type', 'size_bytes',
    'description', 'labels', 'folder_id', 'access_mode', 'current_version', 'created_at',
  ];
  return (fn: string, args: Record<string, unknown>) => {
    const visible = documents.filter((doc) => doc.project_id === args.p_project_id && (
      args.p_actor_id === adminActor.userId
      || (args.p_actor_id === CLIENT_A_ID && visibleClientIds.includes(String(doc.id)))
    ));
    const document = visible.find((doc) => doc.id === args.p_document_id);
    const data = fn === 'list_authorized_project_documents'
      ? visible.map((doc) => Object.fromEntries(safeColumns.map((field) => [field, doc[field]])))
      : document ? {
        object_path: document.object_path,
        mime_type: document.mime_type ?? 'application/pdf',
        current_version: document.current_version ?? 1,
      } : null;
    return { data, error: null };
  };
}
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

    // An authorized client cannot download an unregistered attachment.
    const ownConversationId = '99999999-9999-4999-8999-999999999999';
    const ownObjectPath = `${CLIENT_A_ID}/${ownConversationId}/spec.pdf`;

    const unregisteredDb = createMockSupabase({
      conversations: [
        { id: ownConversationId, client_id: CLIENT_A_ID, subject: 'Client A Thread', status: 'open' },
      ],
    });

    const unregisteredAttach = await messageAttachmentsHandler({
      request: new Request('https://algotech-website.pages.dev/api/messages/attachments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'download-url',
          conversationId: ownConversationId,
          objectPath: ownObjectPath,
        }),
      }),
      env: baseEnv,
      supabaseAdmin: unregisteredDb,
      authResolver: async () => clientActorA,
    });
    assert.equal(unregisteredAttach.status, 404);

    // A registered attachment in the client's own conversation can be downloaded.
    const registeredDb = createMockSupabase({
      conversations: [
        { id: ownConversationId, client_id: CLIENT_A_ID, subject: 'Client A Thread', status: 'open' },
      ],
      message_attachments: [
        { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', conversation_id: ownConversationId, object_path: ownObjectPath, bucket_id: 'message-attachments' },
      ],
    });

    const registeredAttach = await messageAttachmentsHandler({
      request: new Request('https://algotech-website.pages.dev/api/messages/attachments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'download-url',
          conversationId: ownConversationId,
          objectPath: ownObjectPath,
        }),
      }),
      env: baseEnv,
      supabaseAdmin: registeredDb,
      authResolver: async () => clientActorA,
    });
    assert.equal(registeredAttach.status, 200);
    const badMime = validateAttachmentMetadata({ fileName: 'evil.exe', mimeType: 'application/x-msdownload', sizeBytes: 100 });
    assert.equal(badMime.valid, false);
    const badSize = validateAttachmentMetadata({ fileName: 'huge.pdf', mimeType: 'application/pdf', sizeBytes: 25 * 1024 * 1024 });
    assert.equal(badSize.valid, false);
    const okMeta = validateAttachmentMetadata({ fileName: '../scope doc.pdf', mimeType: 'application/pdf', sizeBytes: 2048 });
    assert.equal(okMeta.valid, true);
  });

  it('P2 Messaging: rejects wrong-bucket attachment records, unsafe keys and invalid upload requests', async () => {
    const conversationId = '99999999-9999-4999-8999-999999999999';
    const objectPath = `${CLIENT_A_ID}/${conversationId}/spec.pdf`;
    const db = createMockSupabase({
      conversations: [{ id: conversationId, client_id: CLIENT_A_ID, subject: 'Own thread', status: 'open' }],
      message_attachments: [{ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', conversation_id: conversationId,
        object_path: objectPath, bucket_id: 'project-documents' }],
    });
    const requestAttachment = (body: Record<string, unknown>) => messageAttachmentsHandler({
      request: new Request('https://algotech.example/api/messages/attachments', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId, ...body }),
      }), env: baseEnv, supabaseAdmin: db, authResolver: async () => clientActorA,
    });
    assert.equal((await requestAttachment({ action: 'download-url', objectPath })).status, 404);
    for (const path of [
      `${CLIENT_A_ID}/${conversationId}/../spec.pdf`,
      `${CLIENT_A_ID}/${conversationId}/nested/spec.pdf`,
      `${CLIENT_A_ID}/${conversationId}/%2e%2e`,
      `${CLIENT_A_ID}/${conversationId}/..`,
    ]) {
      assert.equal((await requestAttachment({ action: 'download-url', objectPath: path })).status, 403);
    }
    assert.equal(db.signedUrlCalls.length, 0);
    const upload = { action: 'upload-url', fileName: 'spec.pdf', mimeType: 'application/pdf', sizeBytes: 2048 };
    for (const body of [{ ...upload, action: 'unknown' }, { ...upload, sizeBytes: 2.5 },
      { ...upload, sizeBytes: '2048' }, { ...upload, sizeBytes: 0 },
      { ...upload, sizeBytes: 11 * 1024 * 1024 }]) {
      assert.equal((await requestAttachment(body)).status, 400);
    }
    assert.equal((await requestAttachment(upload)).status, 200);
  });

  it('P2 Messaging: validates uploaded attachments before message creation and registers verified files', async () => {
    const ownConversationId = '99999999-9999-4999-8999-999999999999';
    const validFileName = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa-spec.pdf';
    const validObjectPath = `${CLIENT_A_ID}/${ownConversationId}/${validFileName}`;

    const sendMessage = async (
      db: ReturnType<typeof createMockSupabase>,
      attachments: unknown[],
    ) => messagesHandler({
      request: new Request('https://algotech-website.pages.dev/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: ownConversationId,
          body: 'Please review the attached document.',
          attachments,
        }),
      }),
      env: baseEnv,
      supabaseAdmin: db,
      authResolver: async () => clientActorA,
    });

    const initialTables = {
      conversations: [
        { id: ownConversationId, client_id: CLIENT_A_ID, subject: 'Client A Thread', status: 'open' },
      ],
    };

    // Unsupported MIME types must be rejected before message insertion.
    const invalidMimeDb = createMockSupabase(initialTables, [validObjectPath]);
    const invalidMimeResponse = await sendMessage(invalidMimeDb, [{
      objectPath: validObjectPath,
      fileName: 'spec.pdf',
      mimeType: 'application/x-msdownload',
      sizeBytes: 2048,
    }]);

    assert.equal(invalidMimeResponse.status, 400);
    assert.equal(invalidMimeDb.tables.messages?.length ?? 0, 0);

    // A fabricated storage path must not create a message.
    const missingFileDb = createMockSupabase(initialTables);
    const missingFileResponse = await sendMessage(missingFileDb, [{
      objectPath: validObjectPath,
      fileName: 'spec.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 2048,
    }]);

    assert.equal(missingFileResponse.status, 400);
    assert.equal(
      ((await missingFileResponse.json()) as { code: string }).code,
      'ATTACHMENT_NOT_UPLOADED',
    );
    assert.equal(missingFileDb.tables.messages?.length ?? 0, 0);

    // Stored file size must match the submitted metadata.
    const wrongSizeDb = createMockSupabase(initialTables, [{
      path: validObjectPath,
      size: 4096,
      mimetype: 'application/pdf',
    }]);

    const wrongSizeResponse = await sendMessage(wrongSizeDb, [{
      objectPath: validObjectPath,
      fileName: 'spec.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 2048,
    }]);

    assert.equal(wrongSizeResponse.status, 400);
    assert.equal(
      ((await wrongSizeResponse.json()) as { code: string }).code,
      'ATTACHMENT_METADATA_MISMATCH',
    );
    assert.equal(wrongSizeDb.tables.messages?.length ?? 0, 0);

    // Stored MIME type must match the submitted metadata.
    const wrongMimeDb = createMockSupabase(initialTables, [{
      path: validObjectPath,
      size: 2048,
      mimetype: 'image/png',
    }]);

    const wrongMimeResponse = await sendMessage(wrongMimeDb, [{
      objectPath: validObjectPath,
      fileName: 'spec.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 2048,
    }]);

    assert.equal(wrongMimeResponse.status, 400);
    assert.equal(
      ((await wrongMimeResponse.json()) as { code: string }).code,
      'ATTACHMENT_METADATA_MISMATCH',
    );
    assert.equal(wrongMimeDb.tables.messages?.length ?? 0, 0);
    // A verified uploaded file should be registered against the new message.
    const validDb = createMockSupabase(initialTables, [validObjectPath]);
    const validResponse = await sendMessage(validDb, [{
      objectPath: validObjectPath,
      fileName: 'spec.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 2048,
    }]);

    assert.equal(validResponse.status, 201);
    assert.deepEqual(validDb.rpcCalls.filter(({ fn }) => fn === 'deliver_portal_message').map(({ args }) => args.p_attachments),
      [[{ objectPath: validObjectPath, fileName: 'spec.pdf', mimeType: 'application/pdf', sizeBytes: 2048 }]]);
    assert.equal(validDb.tables.messages?.length ?? 0, 0);
    assert.equal(validDb.tables.message_attachments?.length ?? 0, 0);

    // More than five attachments must be rejected.
    const tooManyDb = createMockSupabase(initialTables);
    const tooManyResponse = await sendMessage(
      tooManyDb,
      Array.from({ length: 6 }, () => ({
        objectPath: validObjectPath,
        fileName: 'spec.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 2048,
      })),
    );

    assert.equal(tooManyResponse.status, 400);
    assert.equal(
      ((await tooManyResponse.json()) as { code: string }).code,
      'INVALID_ATTACHMENTS',
    );
    assert.equal(tooManyDb.tables.messages?.length ?? 0, 0);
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

  it('P4 Security: prevents tasks from referencing milestones belonging to another project', async () => {
    const PROJECT_B_ID = '88888888-8888-4888-8888-888888888888';
    const MILESTONE_A_ID = '99999999-9999-4999-8999-999999999999';
    const MILESTONE_B_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    const MISSING_MILESTONE_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

    const db = createMockSupabase({
      projects: [
        { id: PROJECT_A_ID, client_id: CLIENT_A_ID, title: 'Project A', status: 'In Progress' },
        { id: PROJECT_B_ID, client_id: CLIENT_B_ID, title: 'Project B', status: 'In Progress' },
      ],
      project_milestones: [
        { id: MILESTONE_A_ID, project_id: PROJECT_A_ID, title: 'Project A milestone' },
        { id: MILESTONE_B_ID, project_id: PROJECT_B_ID, title: 'Project B milestone' },
      ],
      project_tasks: [],
    });

    const sendTask = (milestoneId?: string) =>
      adminProjectDetailHandler({
        request: new Request(`https://algotech-website.pages.dev/api/admin/projects/${PROJECT_A_ID}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'upsert_task',
            title: 'Regression test task',
            ...(milestoneId !== undefined ? { milestoneId } : {}),
          }),
        }),
        env: baseEnv,
        params: { id: PROJECT_A_ID },
        supabaseAdmin: db,
        authResolver: async () => adminActor,
      });

    // A milestone belonging to another project must be rejected.
    const crossProject = await sendTask(MILESTONE_B_ID);
    assert.equal(crossProject.status, 400);
    assert.equal((await crossProject.json() as { code: string }).code, 'INVALID_MILESTONE');
    assert.equal(db.tables.project_tasks.length, 0);

    // A well-formed but nonexistent milestone must be rejected.
    const missing = await sendTask(MISSING_MILESTONE_ID);
    assert.equal(missing.status, 400);
    assert.equal((await missing.json() as { code: string }).code, 'INVALID_MILESTONE');
    assert.equal(db.tables.project_tasks.length, 0);

    // A malformed milestone ID must be rejected.
    const malformed = await sendTask('not-a-uuid');
    assert.equal(malformed.status, 400);
    assert.equal((await malformed.json() as { code: string }).code, 'INVALID_MILESTONE_ID');
    assert.equal(db.tables.project_tasks.length, 0);

    // A milestone belonging to the current project must be accepted.
    const valid = await sendTask(MILESTONE_A_ID);
    assert.equal(valid.status, 200);
    assert.equal(db.tables.project_tasks.length, 1);
    assert.equal(db.tables.project_tasks[0].milestone_id, MILESTONE_A_ID);

    // Tasks without a milestone must remain supported.
    const withoutMilestone = await sendTask();
    assert.equal(withoutMilestone.status, 200);
    assert.equal(db.tables.project_tasks.length, 2);
    assert.equal(db.tables.project_tasks[1].milestone_id, null);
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

  it('P3 Documents: enforces client, admin-only, and restricted visibility in both listing endpoints', async () => {
    const documents = [
      {
        id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
        project_id: PROJECT_A_ID,
        title: 'Client document',
        category: 'deliverable',
        mime_type: 'application/pdf',
        size_bytes: 1024,
        description: 'Visible to client',
        labels: ['final'],
        folder_id: null,
        access_mode: 'client',
        current_version: 1,
        created_at: '2026-12-02T10:00:00Z',
        object_path: `${CLIENT_A_ID}/${PROJECT_A_ID}/client.pdf`,
        admin_notes: 'PRIVATE ADMIN NOTE',
      },
      {
        id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2',
        project_id: PROJECT_A_ID,
        title: 'Admin document',
        category: 'specification',
        mime_type: 'application/pdf',
        size_bytes: 2048,
        description: 'Admin only',
        labels: [],
        folder_id: null,
        access_mode: 'admin_only',
        current_version: 1,
        created_at: '2026-12-02T09:00:00Z',
        object_path: `${CLIENT_A_ID}/${PROJECT_A_ID}/admin.pdf`,
        admin_notes: 'PRIVATE ADMIN NOTE',
      },
      {
        id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3',
        project_id: PROJECT_A_ID,
        title: 'Restricted without grant',
        category: 'other',
        mime_type: 'application/pdf',
        size_bytes: 3072,
        description: 'No client grant',
        labels: [],
        folder_id: null,
        access_mode: 'restricted',
        current_version: 1,
        created_at: '2026-12-02T08:00:00Z',
        object_path: `${CLIENT_A_ID}/${PROJECT_A_ID}/restricted-no-grant.pdf`,
        admin_notes: 'PRIVATE ADMIN NOTE',
      },
      {
        id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4',
        project_id: PROJECT_A_ID,
        title: 'Restricted with grant',
        category: 'other',
        mime_type: 'application/pdf',
        size_bytes: 4096,
        description: 'Explicitly granted',
        labels: ['approved'],
        folder_id: null,
        access_mode: 'restricted',
        current_version: 2,
        created_at: '2026-12-02T07:00:00Z',
        object_path: `${CLIENT_A_ID}/${PROJECT_A_ID}/restricted-granted.pdf`,
        admin_notes: 'PRIVATE ADMIN NOTE',
      },
    ];

    const grants = [
      {
        id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
        document_id: documents[3].id,
        project_id: PROJECT_A_ID,
        user_id: CLIENT_A_ID,
      },
    ];

    const db = createMockSupabase({
      projects: [
        { id: PROJECT_A_ID, client_id: CLIENT_A_ID, title: 'Project A', status: 'In Progress' },
      ],
      project_documents: documents,
      project_document_access: grants,
      project_milestones: [],
      project_tasks: [],
      project_activity: [
        { id: 'legacy', project_id: PROJECT_A_ID, activity_type: 'document_uploaded', summary: 'PRIVATE TITLE' },
        { id: 'progress', project_id: PROJECT_A_ID, activity_type: 'status_changed', summary: 'Work started', metadata: { internal: true } },
      ],
      project_feedback: [],
    }, [], documentRpcFixture(documents, [documents[0].id, documents[3].id]));

    const detailResponse = await projectDetailHandler({
      request: new Request(`https://algotech-website.pages.dev/api/projects/${PROJECT_A_ID}`, {
        method: 'GET',
      }),
      env: baseEnv,
      params: { id: PROJECT_A_ID },
      supabaseAdmin: db,
      authResolver: async () => clientActorA,
    });

    assert.equal(detailResponse.status, 200);
    const detailBody = await detailResponse.json() as {
      documents: Array<Record<string, unknown>>;
      activity: Array<Record<string, unknown>>;
    };

    assert.deepEqual(detailBody.activity, [{ id: 'progress', summary: 'Work started' }]);
    assert.deepEqual(db.rpcCalls[0], {
      fn: 'list_authorized_project_documents',
      args: { p_project_id: PROJECT_A_ID, p_actor_id: CLIENT_A_ID },
    });
    assert.deepEqual(
      detailBody.documents.map((document) => document.id).sort(),
      [documents[0].id, documents[3].id].sort(),
    );
    assert.ok(detailBody.documents.every((document) => !('admin_notes' in document)));
    assert.ok(detailBody.documents.every((document) => !('object_path' in document)));

    const listResponse = await projectDocumentsHandler({
      request: new Request(`https://algotech-website.pages.dev/api/projects/${PROJECT_A_ID}/documents`, {
        method: 'GET',
      }),
      env: baseEnv,
      params: { id: PROJECT_A_ID },
      supabaseAdmin: db,
      authResolver: async () => clientActorA,
    });

    assert.equal(listResponse.status, 200);
    const listBody = await listResponse.json() as {
      documents: Array<Record<string, unknown>>;
    };

    assert.deepEqual(
      listBody.documents.map((document) => document.id).sort(),
      [documents[0].id, documents[3].id].sort(),
    );
    assert.ok(listBody.documents.every((document) => !('admin_notes' in document)));
    assert.ok(listBody.documents.every((document) => !('object_path' in document)));

    const adminResponse = await projectDocumentsHandler({
      request: new Request(`https://algotech-website.pages.dev/api/projects/${PROJECT_A_ID}/documents`, {
        method: 'GET',
      }),
      env: baseEnv,
      params: { id: PROJECT_A_ID },
      supabaseAdmin: db,
      authResolver: async () => adminActor,
    });

    assert.equal(adminResponse.status, 200);
    const adminBody = await adminResponse.json() as {
      documents: Array<Record<string, unknown>>;
    };

    assert.equal(adminBody.documents.length, 4);
    assert.ok(adminBody.documents.some((document) => document.access_mode === 'admin_only'));
  });

  it('delivers authenticated documents without signing URLs and rejects denied decisions before Storage', async () => {
    const clientDocumentId = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1';
    const adminDocumentId = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc2';
    const restrictedDocumentId = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc3';
    const grantedDocumentId = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc4';

    const tables = {
      projects: [
        { id: PROJECT_A_ID, client_id: CLIENT_A_ID, title: 'Project A' },
      ],
      project_documents: [
        {
          id: clientDocumentId,
          project_id: PROJECT_A_ID,
          title: 'Client file',
          access_mode: 'client',
          object_path: `${CLIENT_A_ID}/${PROJECT_A_ID}/${clientDocumentId}-client.pdf`,
        },
        {
          id: adminDocumentId,
          project_id: PROJECT_A_ID,
          title: 'Admin file',
          access_mode: 'admin_only',
          object_path: `${CLIENT_A_ID}/${PROJECT_A_ID}/admin.pdf`,
          mime_type: 'text/html\r\nX-Injected: yes',
        },
        {
          id: restrictedDocumentId,
          project_id: PROJECT_A_ID,
          title: 'Restricted file',
          access_mode: 'restricted',
          object_path: `${CLIENT_A_ID}/${PROJECT_A_ID}/restricted.pdf`,
        },
        {
          id: grantedDocumentId,
          project_id: PROJECT_A_ID,
          title: 'Granted file',
          access_mode: 'restricted',
          object_path: `${CLIENT_A_ID}/${PROJECT_A_ID}/granted.pdf`,
        },
      ],
      project_document_access: [
        {
          document_id: grantedDocumentId,
          project_id: PROJECT_A_ID,
          user_id: CLIENT_A_ID,
        },
      ],
    };
    const db = createMockSupabase(tables, [], documentRpcFixture(
      tables.project_documents, [clientDocumentId, grantedDocumentId],
    ));

    const download = (documentId: string, actor: AuthenticatedActor | null) =>
      projectDocumentsHandler({
        request: new Request(`https://algotech-website.pages.dev/api/projects/${PROJECT_A_ID}/documents`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ documentId }),
        }),
        env: baseEnv,
        params: { id: PROJECT_A_ID },
        supabaseAdmin: db,
        authResolver: async () => actor,
      });

    assert.equal((await download(clientDocumentId, null)).status, 401);
    const deniedAdminOnly = await download(adminDocumentId, clientActorA);
    assert.equal(deniedAdminOnly.status, 404);

    const deniedRestricted = await download(restrictedDocumentId, clientActorA);
    assert.equal(deniedRestricted.status, 404);
    const unrelated = await download(clientDocumentId, { ...clientActorA, userId: CLIENT_B_ID });
    assert.equal(unrelated.status, 403);
    assert.equal(db.rpcCalls.length, 2);
    assert.equal(db.documentDownloadCalls.length, 0);

    const allowedClient = await download(clientDocumentId, clientActorA);
    assert.equal(allowedClient.status, 200);
    assert.equal(db.documentDownloadCalls[0], `${CLIENT_A_ID}/${PROJECT_A_ID}/${clientDocumentId}-client.pdf`);
    assert.equal(allowedClient.headers.get('Cache-Control'), 'private, no-store, max-age=0');
    assert.equal(allowedClient.headers.get('Content-Disposition'), 'attachment; filename="client.pdf"');
    assert.equal(allowedClient.headers.get('Content-Type'), 'application/pdf');
    assert.equal(allowedClient.headers.get('X-Content-Type-Options'), 'nosniff');
    assert.equal(allowedClient.headers.get('Location'), null);
    assert.equal(await allowedClient.text(), 'mock document bytes');
    assert.deepEqual(db.rpcCalls[2], {
      fn: 'authorized_project_document_delivery',
      args: { p_project_id: PROJECT_A_ID, p_document_id: clientDocumentId, p_actor_id: CLIENT_A_ID },
    });
    assert.deepEqual(db.rpcCalls[3], db.rpcCalls[2]);

    const allowedGranted = await download(grantedDocumentId, clientActorA);
    assert.equal(allowedGranted.status, 200);
    assert.equal(await allowedGranted.text(), 'mock document bytes');
    assert.equal(db.documentDownloadCalls[1], `${CLIENT_A_ID}/${PROJECT_A_ID}/granted.pdf`);

    const allowedAdmin = await download(adminDocumentId, adminActor);
    assert.equal(allowedAdmin.status, 200);
    assert.equal(allowedAdmin.headers.get('Content-Type'), 'application/octet-stream');
    assert.equal(allowedAdmin.headers.get('X-Injected'), null);
    assert.equal(await allowedAdmin.text(), 'mock document bytes');
    assert.equal(db.documentDownloadCalls[2], `${CLIENT_A_ID}/${PROJECT_A_ID}/admin.pdf`);
    assert.equal(db.signedUrlCalls.length, 0);
  });
  it('fails closed on document RPC errors for both lists and download retrieval', async () => {
    const documentId = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1';
    const db = createMockSupabase({
      projects: [{ id: PROJECT_A_ID, client_id: CLIENT_A_ID }],
    }, [], () => ({ data: 'untrusted partial result', error: { message: 'private database error' } }));
    const context = {
      env: baseEnv,
      params: { id: PROJECT_A_ID },
      supabaseAdmin: db,
      authResolver: async () => clientActorA,
    };
    const url = `https://algotech.example/api/projects/${PROJECT_A_ID}`;
    const responses = await Promise.all([
      projectDetailHandler({ ...context, request: new Request(url) }),
      projectDocumentsHandler({ ...context, request: new Request(`${url}/documents`) }),
      projectDocumentsHandler({
        ...context,
        request: new Request(`${url}/documents`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ documentId }),
        }),
      }),
    ]);
    for (const response of responses) {
      assert.equal(response.status, 500);
      assert.doesNotMatch(await response.text(), /private database error|untrusted partial result/);
    }
    assert.equal(db.documentDownloadCalls.length, 0);
  });

  it('rechecks a restricted document when its grant is revoked while Storage opens the body', async () => {
    let grantActive = true;
    let cancelled = false;
    const db = createMockSupabase({
      projects: [{ id: PROJECT_A_ID, client_id: CLIENT_A_ID }],
    }, [], () => ({
      data: grantActive ? {
        object_path: `${CLIENT_A_ID}/${PROJECT_A_ID}/restricted.pdf`,
        mime_type: 'application/pdf',
        current_version: 1,
      } : null,
      error: null,
    }), async () => {
      grantActive = false;
      return {
        data: new ReadableStream({
          cancel() { cancelled = true; },
        }),
        error: null,
      };
    });
    const download = () => projectDocumentsHandler({
      request: new Request('https://algotech.example/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId: 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1' }),
      }),
      env: baseEnv,
      params: { id: PROJECT_A_ID },
      supabaseAdmin: db,
      authResolver: async () => clientActorA,
    });
    const response = await download();
    assert.equal(response.status, 404);
    assert.equal(response.headers.get('Content-Disposition'), null);
    assert.equal(cancelled, true);
    assert.equal(db.rpcCalls.length, 2);
    assert.equal((await download()).status, 404);
    assert.equal(db.documentDownloadCalls.length, 1);
    assert.equal(db.signedUrlCalls.length, 0);
  });

  it('rejects unsafe Storage paths and masks retrieval failures', async () => {
    for (const [objectPath, expectedStatus] of [
      ['https://untrusted.invalid/document.pdf', 404],
      [`${CLIENT_A_ID}/${PROJECT_A_ID}/file.pdf?token=wrong`, 404],
      [`${CLIENT_A_ID}/${PROJECT_A_ID}/file.pdf`, 502],
    ] as const) {
      const db = createMockSupabase({
        projects: [{ id: PROJECT_A_ID, client_id: CLIENT_A_ID }],
      }, [], () => ({
        data: { object_path: objectPath, mime_type: 'application/pdf', current_version: 1 },
        error: null,
      }), async () => ({ data: null, error: { message: 'private Storage diagnostics' } }));
      const response = await projectDocumentsHandler({
        request: new Request('https://algotech.example/documents', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ documentId: 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1' }),
        }),
        env: baseEnv,
        params: { id: PROJECT_A_ID },
        supabaseAdmin: db,
        authResolver: async () => clientActorA,
      });
      assert.equal(response.status, expectedStatus);
      assert.doesNotMatch(await response.text(), /private Storage diagnostics|untrusted\.invalid/);
      assert.equal(db.documentDownloadCalls.length, expectedStatus === 502 ? 1 : 0);
      assert.equal(db.signedUrlCalls.length, 0);
    }
  });

  it('rejects missing documents, unsafe paths and mismatched Storage metadata before registration', async () => {
    const objectPath = `${CLIENT_A_ID}/${PROJECT_A_ID}/11111111-1111-4111-8111-111111111111-document.pdf`;

    const db = createMockSupabase({
      projects: [{ id: PROJECT_A_ID, client_id: CLIENT_A_ID, title: 'Project A' }],
    }, [objectPath]);

    const register = (overrides: Record<string, unknown>) => adminProjectDetailHandler({
      request: new Request(`https://algotech.example/api/admin/projects/${PROJECT_A_ID}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'register_document',
          title: 'Security fixture',
          category: 'deliverable',
          objectPath,
          mimeType: 'application/pdf',
          sizeBytes: 2048,
          clientVisible: true,
          ...overrides,
        }),
      }),
      env: baseEnv,
      params: { id: PROJECT_A_ID },
      supabaseAdmin: db,
      authResolver: async () => adminActor,
    });

    const cases: Array<Record<string, unknown>> = [
      { sizeBytes: 0 },
      { sizeBytes: -1 },
      { sizeBytes: 2048.5 },
      { sizeBytes: '2048' },
      { sizeBytes: 21 * 1024 * 1024 },
      { sizeBytes: 2049 },
      { mimeType: 'text/html' },
      { mimeType: 'image/png' },
      { objectPath: `${CLIENT_A_ID}/${PROJECT_A_ID}/private.pdf` },
      { objectPath: `${CLIENT_A_ID}/${PROJECT_A_ID}/../private.pdf` },
      { objectPath: `${CLIENT_A_ID}/${PROJECT_A_ID}/nested/${objectPath}` },
      { objectPath: objectPath.replace(CLIENT_A_ID, CLIENT_B_ID) },
      { objectPath: objectPath.replace('document.pdf', 'missing.pdf') },
    ];

    for (const overrides of cases) {
      const response = await register(overrides);
      assert.equal(response.status, 400, JSON.stringify(overrides));
    }

    assert.equal(db.rpcCalls.length, 0);
    assert.equal(db.tables.notifications?.length ?? 0, 0);
    assert.equal(db.tables.project_documents?.length ?? 0, 0);
  });

  it('rejects cross-client and unassigned links before creating tenant-owned records', async () => {
    const projectB = 'b1000000-0000-4000-8000-000000000001';
    const proposalB = 'b1000000-0000-4000-8000-000000000002';
    const enquiryB = 'b1000000-0000-4000-8000-000000000003';
    const unassigned = 'b1000000-0000-4000-8000-000000000004';
    const enquiryA = 'b1000000-0000-4000-8000-000000000005';
    const missing = 'b1000000-0000-4000-8000-000000000006';
    const db = createMockSupabase({
      projects: [
        { id: PROJECT_A_ID, client_id: CLIENT_A_ID, title: 'Owned project' },
        { id: projectB, client_id: CLIENT_B_ID, title: 'Other project' },
      ],
      proposals: [{ id: proposalB, client_id: CLIENT_B_ID, current_version: 1 }],
      enquiries: [
        { id: enquiryB, client_id: CLIENT_B_ID },
        { id: unassigned, client_id: null },
        { id: enquiryA, client_id: CLIENT_A_ID },
      ],
    });

    assert.deepEqual(await validateClientReference(db, 'projects', PROJECT_A_ID, CLIENT_A_ID),
      { ok: true, id: PROJECT_A_ID });
    assert.deepEqual(await validateClientReference(db, 'enquiries', enquiryA, CLIENT_A_ID),
      { ok: true, id: enquiryA });
    assert.deepEqual(await validateClientReference(db, 'projects', null, CLIENT_A_ID),
      { ok: true, id: null });

    const projectBody = { clientId: CLIENT_A_ID, title: 'New project' };
    const invoiceBody = { clientId: CLIENT_A_ID, items: [{ description: 'Work', quantity: 1, unitAmountMinor: 1000 }] };
    const proposalBody = {
      clientId: CLIENT_A_ID, title: 'New proposal', overview: 'Valid project overview',
      scopeOfWork: 'Valid detailed scope of work', estimatedDelivery: '2 weeks',
      items: [{ title: 'Work', quantity: 1, unitAmountMinor: 1000 }],
    };
    const cases = [
      { handler: tenantProjectCreateHandler, body: { ...projectBody, proposalId: proposalB } },
      { handler: tenantProjectCreateHandler, body: { ...projectBody, enquiryId: enquiryB } },
      { handler: tenantProjectCreateHandler, body: { ...projectBody, enquiryId: unassigned } },
      { handler: tenantProjectCreateHandler, body: { ...projectBody, proposalId: 'invalid' } },
      { handler: tenantProjectCreateHandler, body: { ...projectBody, enquiryId: missing } },
      { handler: tenantInvoiceCreateHandler, body: { ...invoiceBody, projectId: projectB } },
      { handler: tenantInvoiceCreateHandler, body: { ...invoiceBody, proposalId: proposalB } },
      { handler: tenantInvoiceCreateHandler, body: { ...invoiceBody, projectId: 'invalid' } },
      { handler: tenantProposalCreateHandler, body: { ...proposalBody, enquiryId: enquiryB } },
      { handler: tenantProposalCreateHandler, body: { ...proposalBody, enquiryId: unassigned } },
      { handler: messagesHandler, body: { clientId: CLIENT_A_ID, projectId: projectB, body: 'Test message' } },
    ];

    for (const { handler, body } of cases) {
      const response = await handler({
        request: new Request('https://algotech.example/api/test', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
        env: baseEnv,
        supabaseAdmin: db,
        authResolver: async () => adminActor,
      });
      assert.equal(response.status, 400, JSON.stringify(body));
      assert.equal((await response.json() as { code?: string }).code, 'INVALID_CLIENT_REFERENCE');
    }

    assert.equal(db.tables.projects?.length, 2);
    assert.equal(db.tables.proposals?.length, 1);
    assert.equal(db.tables.invoices?.length ?? 0, 0);
    assert.equal(db.tables.conversations?.length ?? 0, 0);
    assert.equal(db.tables.messages?.length ?? 0, 0);
    assert.equal(db.tables.notifications?.length ?? 0, 0);
    assert.equal(db.tables.project_milestones?.length ?? 0, 0);
    assert.equal(db.tables.admin_audit_logs?.length ?? 0, 0);
  });

  it('withholds financial PDFs when a supporting query fails', async () => {
    for (const [handler, table] of [[invoicePdfHandler, 'invoices'], [proposalPdfHandler, 'proposals']] as const) {
      const db = createClient('https://fixture.invalid', 'fixture-key', {
        global: { fetch: async (input) => {
          const path = new URL(String(input)).pathname;
          if (path.endsWith('/' + table)) {
            return Response.json([{ id: INVOICE_A_ID, client_id: CLIENT_A_ID, status: 'issued' }]);
          }
          if (path.endsWith('/' + (table === 'invoices' ? 'payments' : 'proposal_items'))) {
            return Response.json({ message: 'fixture lookup failed' }, { status: 400 });
          }
          return Response.json([]);
        } },
      });
      const response = await handler({
        request: new Request('https://fixture.invalid/pdf'), env: baseEnv, params: { id: INVOICE_A_ID },
        supabaseAdmin: db, authResolver: async () => clientActorA,
      });
      assert.equal(response.status, 503);
      const failure = await response.json() as { code: string };
      assert.equal(failure.code, 'PDF_DATA_UNAVAILABLE');
    }
  });

  it('fails closed when a legacy invoice points to another client project', async () => {
    const db = createMockSupabase({
      invoices: [{ id: INVOICE_A_ID, client_id: CLIENT_A_ID, project_id: PROJECT_A_ID, status: 'issued' }],
      projects: [{ id: PROJECT_A_ID, client_id: CLIENT_B_ID, title: 'PRIVATE_OTHER_CLIENT_TITLE' }],
    });
    for (const actor of [clientActorA, adminActor]) {
      const response = await invoicePdfHandler({
        request: new Request(`https://algotech.example/api/invoices/${INVOICE_A_ID}/pdf`),
        env: baseEnv,
        params: { id: INVOICE_A_ID },
        supabaseAdmin: db,
        authResolver: async () => actor,
      });
      assert.equal(response.status, 409);
      assert.doesNotMatch(await response.text(), /PRIVATE_OTHER_CLIENT_TITLE/);
    }
  });

  it('requires atomic registration before notifying and uses the verified admin identity', async () => {
    let activityWriteFails = true;
    const db = createMockSupabase({
      projects: [{ id: PROJECT_A_ID, client_id: CLIENT_A_ID, title: 'Project A' }],
    }, [`${CLIENT_A_ID}/${PROJECT_A_ID}/11111111-1111-4111-8111-111111111111-private.pdf`], () => activityWriteFails
      ? { data: null, error: { message: 'private activity write failure' } }
      : { data: { id: 'new-document' }, error: null });
    const register = (clientVisible: boolean) => adminProjectDetailHandler({
      request: new Request(`https://algotech.example/api/admin/projects/${PROJECT_A_ID}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'register_document',
          title: 'Private title',
          category: 'specification',
          objectPath: `${CLIENT_A_ID}/${PROJECT_A_ID}/11111111-1111-4111-8111-111111111111-private.pdf`,
          mimeType: 'application/pdf',
          sizeBytes: 2048,
          clientVisible,
          actorId: CLIENT_A_ID,
        }),
      }),
      env: baseEnv,
      params: { id: PROJECT_A_ID },
      supabaseAdmin: db,
      authResolver: async () => adminActor,
    });
    const failed = await register(true);
    assert.equal(failed.status, 500);
    assert.doesNotMatch(await failed.text(), /private activity write failure/);
    assert.equal(db.tables.notifications?.length ?? 0, 0);
    assert.equal(db.tables.project_documents?.length ?? 0, 0);

    activityWriteFails = false;
    assert.equal((await register(false)).status, 201);
    assert.equal(db.tables.project_activity?.length ?? 0, 0);
    assert.equal(db.tables.notifications?.length ?? 0, 0);
    assert.equal((await register(true)).status, 201);
    assert.equal(db.tables.notifications?.length, 1);
    assert.doesNotMatch(String(db.tables.notifications?.[0]?.body), /Private title/);
    assert.ok(db.rpcCalls.every(({ fn, args }) =>
      fn === 'register_project_document' && args.p_actor_id === adminActor.userId));
  });
  it('P5 Order reservation: reserves before provider call and retains ambiguous holds', async () => {
    const payment = { id: '99999999-9999-4999-8999-999999999999', invoice_id: INVOICE_A_ID,
      client_id: CLIENT_A_ID, currency: 'INR', amount_minor: 500000, provider_order_id: null, status: 'pending' };
    const saved = { ...payment, provider_order_id: 'order_mock_reserved', status: 'created' };
    let code = 'RESERVED';
    let finalizeFails = false;
    let providerFails = false;
    let mismatch = false;
    const calls: string[] = [];
    const db = createMockSupabase({});
    const supabaseAdmin = { ...db, rpc: async (name: string, args: Record<string, unknown>) => {
      calls.push(name);
      if (name === 'reserve_razorpay_order') {
        assert.equal(args.p_actor_id, CLIENT_A_ID);
        return { data: { code, payment: code === 'REUSE' ? saved : payment }, error: null };
      }
      assert.equal(name, 'finalize_razorpay_order');
      assert.equal(args.p_payment_id, payment.id);
      return finalizeFails ? { data: null, error: { message: 'mock failure' } } : { data: saved, error: null };
    }} as unknown as typeof db;
    const request = (amount?: unknown) => paymentCreateOrderHandler({
      request: new Request('https://algotech.example/api/payments/create-order', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invoiceId: INVOICE_A_ID, amountMinor: amount }),
      }), env: baseEnv, supabaseAdmin, authResolver: async () => clientActorA,
      fetchImpl: (async (_input: Parameters<typeof fetch>[0], init?: RequestInit) => {
        calls.push('provider');
        const body = JSON.parse(String(init?.body));
        assert.equal(body.receipt, `A-${payment.id}`);
        assert.equal(body.amount, payment.amount_minor);
        if (providerFails) throw new Error('mock timeout');
        return new Response(JSON.stringify({ id: saved.provider_order_id, amount: mismatch ? 1 : payment.amount_minor,
          currency: 'INR', status: 'created', receipt: body.receipt }), { status: 200 });
      }) as typeof fetch,
    });
    assert.equal((await request('500000')).status, 400);
    assert.equal((await request(1.5)).status, 400);
    assert.deepEqual(calls, []);
    assert.equal((await request()).status, 201);
    assert.deepEqual(calls.splice(0), ['reserve_razorpay_order', 'provider', 'finalize_razorpay_order']);
    code = 'REUSE';
    assert.equal((await request()).status, 200);
    assert.deepEqual(calls.splice(0), ['reserve_razorpay_order']);
    code = 'BUSY';
    assert.equal((await request()).status, 409);
    assert.deepEqual(calls.splice(0), ['reserve_razorpay_order']);
    code = 'RESERVED';
    providerFails = true;
    assert.equal((await request()).status, 503);
    assert.deepEqual(calls.splice(0), ['reserve_razorpay_order', 'provider']);
    providerFails = false;
    mismatch = true;
    assert.equal((await request()).status, 503);
    assert.deepEqual(calls.splice(0), ['reserve_razorpay_order', 'provider']);
    mismatch = false;
    finalizeFails = true;
    assert.equal((await request()).status, 503);
    assert.deepEqual(calls.splice(0), ['reserve_razorpay_order', 'provider', 'finalize_razorpay_order']);
  });

  it('P5 Reconciliation boundary: rejects mismatches and does not acknowledge failed RPCs', async () => {
    const db = createMockSupabase({ payments: [{ id: '99999999-9999-4999-8999-999999999999',
      invoice_id: INVOICE_A_ID, client_id: CLIENT_A_ID, provider: 'razorpay', provider_order_id: 'order_mock_1',
      amount_minor: 500000, currency: 'INR', status: 'created' }] });
    const calls: Array<Record<string, unknown>> = [];
    Object.assign(db, { rpc: async (fn: string, args: Record<string, unknown>) => {
      assert.equal(fn,'reconcile_razorpay_event');
      calls.push(args);
      return { data: null, error: { message: 'simulated transaction rollback' } };
    } });
    const signature = await hmacSha256Hex('rzp_test_mock_secret','order_mock_1|pay_mock_1');
    const verify = (id: string, currency = 'INR') => paymentVerifyHandler({
      request: new Request('https://algotech.example/api/payments/verify', { method: 'POST',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ razorpay_order_id: 'order_mock_1',
          razorpay_payment_id: 'pay_mock_1', razorpay_signature: signature }) }),
      env: baseEnv, supabaseAdmin: db, authResolver: async () => clientActorA,
      fetchImpl: (async () => new Response(JSON.stringify({ id, order_id:'order_mock_1', currency,
        amount:500000, status:'captured' }), { status:200 })) as typeof fetch,
    });
    assert.equal((await verify('pay_other')).status,400);
    assert.equal((await verify('pay_mock_1','USD')).status,400);
    assert.equal(calls.length,0);
    assert.equal((await verify('pay_mock_1')).status,503);
    assert.equal(calls.length,1);
    assert.equal(calls[0].p_actor_id,CLIENT_A_ID);
    assert.equal(calls[0].p_status,'captured');
    const webhook = async (amount: unknown, headerId: string) => {
      const body = JSON.stringify({ event:'payment.captured', payload:{ payment:{ entity:{ id:'pay_mock_1',
        order_id:'order_mock_1', amount, currency:'INR', status:'captured' } } } });
      return razorpayWebhookHandler({ request:new Request('https://algotech.example/api/webhooks/razorpay', {
        method:'POST', headers:{ 'x-razorpay-signature':await hmacSha256Hex('rzp_webhook_secret_mock',body),
          'x-razorpay-event-id':headerId },body }),env:baseEnv,supabaseAdmin:db });
    };
    assert.equal((await webhook('500000','evt_bad')).status,400);
    assert.equal(calls.length,1);
    assert.equal((await webhook(500000,'evt_1')).status,503);
    assert.equal((await webhook(500000,'evt_2')).status,503);
    assert.equal(calls.length,3);
    assert.equal(calls[1].p_actor_id,null);
    assert.equal(calls[1].p_event_id,calls[2].p_event_id);
    assert.equal(db.tables.payments[0].status,'created');
    assert.equal(db.tables.payment_events?.length ?? 0,0);
    assert.equal(db.tables.notifications?.length ?? 0,0);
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

    // Simulated RPC result at the HTTP boundary only; this does not test PostgreSQL atomicity.
    const seen = new Set<string>();
    Object.assign(db, { rpc: async (fn: string, args: Record<string, unknown>) => {
      assert.equal(fn, 'reconcile_razorpay_event');
      assert.equal(args.p_order_id, 'order_mock_1');
      assert.equal(args.p_provider_payment_id, 'pay_mock_1');
      assert.equal(args.p_currency, 'INR');
      assert.equal(args.p_amount_minor, 500000);
      const key = String(args.p_event_id);
      const deduplicated = seen.has(key);
      seen.add(key);
      const firstCapture = args.p_status === 'captured' && db.tables.payments[0].status !== 'captured';
      if (firstCapture) {
        assert.equal(args.p_actor_id, CLIENT_A_ID);
        Object.assign(db.tables.payments[0], { status: 'captured', provider_payment_id: 'pay_mock_1', receipt_number: 'RCPT-mock' });
        Object.assign(db.tables.invoices[0], { status: 'paid', paid_minor: 500000 });
      } else {
        assert.equal(args.p_actor_id, null);
      }
      return { data: { deduplicated, firstCapture, requiresReview: false,
        paymentStatus: db.tables.payments[0].status, receiptNumber: 'RCPT-mock', invoiceStatus: db.tables.invoices[0].status }, error: null };
    } });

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
    const rlsSql = fs.readFileSync('supabase/migrations/0002_rls_and_grants.sql', 'utf8').replace(/\r\n/g, '\n');
    const bootstrapSql = fs.readFileSync('supabase/bootstrap_first_admin.sql', 'utf8');
    const hardeningSql = fs.readFileSync(
      'supabase/migrations/0003_security_hardening.sql',
      'utf8',
    );

    assert.ok(hardeningSql.includes('begin;'));
    assert.ok(hardeningSql.trimEnd().endsWith('commit;'));
    assert.ok(hardeningSql.includes('where ur.user_id = auth.uid()'));

    assert.ok(hardeningSql.includes(
      'revoke all on function public.respond_to_proposal_version(',
    ));
    assert.ok(hardeningSql.includes(
      'grant execute on function public.respond_to_proposal_version(',
    ));

    for (const table of [
      'messages',
      'nda_agreements',
      'profiles',
      'notifications',
    ]) {
      assert.ok(
        hardeningSql.includes(
          `revoke update on public.${table} from anon, authenticated;`,
        ),
        `Missing UPDATE restriction on ${table}`,
      );
    }

    assert.ok(hardeningSql.includes(
      'revoke all on function public.handle_new_user()',
    ));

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
    // Migration transaction boundaries.
    for (const [name, sql] of [
      ['0001 initial schema', schemaSql],
      ['0002 RLS and grants', rlsSql],
    ]) {
      assert.ok(sql.trimStart().startsWith('begin;'), `${name} must begin a transaction`);
      assert.ok(sql.trimEnd().endsWith('commit;'), `${name} must commit its transaction`);
    }

    // SECURITY DEFINER functions must use a hardened search path.
    const privilegedFunctions = schemaSql.match(
      /security definer\s*\r?\n\s*set search_path = pg_catalog, public/gi,
    ) ?? [];
    assert.equal(privilegedFunctions.length, 2);

    // All schema triggers and RLS/storage policies must be rerunnable.
    const triggerCreates = schemaSql.match(/\bcreate trigger\b/gi) ?? [];
    const triggerDrops = schemaSql.match(/\bdrop trigger if exists\b/gi) ?? [];
    assert.equal(triggerDrops.length, triggerCreates.length, 'Every trigger must have a preceding DROP IF EXISTS');

    const policyCreates = rlsSql.match(/\bcreate policy\b/gi) ?? [];
    const policyDrops = rlsSql.match(/\bdrop policy if exists\b/gi) ?? [];
    assert.equal(policyDrops.length, policyCreates.length, 'Every policy must have a matching DROP IF EXISTS');

    // Billing settings must not be directly readable by browser roles.
    assert.ok(hardeningSql.includes(
      'revoke select on public.billing_settings from anon, authenticated;',
    ));
    assert.ok(hardeningSql.toLowerCase().includes(
      'drop policy if exists billing_settings_read_authenticated',
    ));
    assert.ok(!rlsSql.toLowerCase().includes(
      'create policy billing_settings_read_authenticated',
    ));

    // Storage buckets must remain private and have their settings upserted.
    assert.ok(rlsSql.includes('on conflict (id) do update'));
    assert.ok(rlsSql.includes('public = false'));
    assert.ok(bootstrapSql.includes("where role = 'admin'"));
  });
});
