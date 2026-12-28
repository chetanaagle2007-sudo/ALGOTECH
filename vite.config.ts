import fs from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import { assertPublicBuildEnv } from './scripts/publicBuildEnv.ts';
import type { PlatformEnv } from './functions/_lib/supabase.ts';
import { onRequest as adminAuditLogsHandler } from './functions/api/admin/audit-logs.ts';
import { onRequest as adminClientsHandler } from './functions/api/admin/clients.ts';
import { onRequest as adminEnquiriesHandler } from './functions/api/admin/enquiries.ts';
import { onRequest as adminInvoicesHandler } from './functions/api/admin/invoices/index.ts';
import { onRequest as adminOverviewHandler } from './functions/api/admin/overview.ts';
import { onRequest as adminPaymentsHandler } from './functions/api/admin/payments.ts';
import { onRequest as adminProjectDetailHandler } from './functions/api/admin/projects/[id].ts';
import { onRequest as adminProjectsHandler } from './functions/api/admin/projects/index.ts';
import { onRequest as adminProposalDetailHandler } from './functions/api/admin/proposals/[id].ts';
import { onRequest as adminProposalsHandler } from './functions/api/admin/proposals/index.ts';
import { onRequest as adminSettingsHandler } from './functions/api/admin/settings.ts';
import { onRequest as clientEnquiriesHandler } from './functions/api/client/enquiries.ts';
import { onRequest as clientNdaHandler } from './functions/api/client/nda.ts';
import { onRequest as clientProfileHandler } from './functions/api/client/profile.ts';
import { onRequest as enquiriesHandler } from './functions/api/enquiries.ts';
import { onRequest as invoiceDetailHandler } from './functions/api/invoices/[id]/index.ts';
import { onRequest as invoicePdfHandler } from './functions/api/invoices/[id]/pdf.ts';
import { onRequest as invoicesHandler } from './functions/api/invoices/index.ts';
import { onRequest as messageReadHandler } from './functions/api/messages/[id]/read.ts';
import { onRequest as messageAttachmentsHandler } from './functions/api/messages/attachments.ts';
import { onRequest as messagesHandler } from './functions/api/messages/index.ts';
import { onRequest as notificationReadHandler } from './functions/api/notifications/[id]/read.ts';
import { onRequest as notificationsHandler } from './functions/api/notifications/index.ts';
import { onRequest as paymentDetailHandler } from './functions/api/payments/[id].ts';
import { onRequest as paymentCreateOrderHandler } from './functions/api/payments/create-order.ts';
import { onRequest as paymentVerifyHandler } from './functions/api/payments/verify.ts';
import { onRequest as projectDocumentsHandler } from './functions/api/projects/[id]/documents.ts';
import { onRequest as projectFeedbackHandler } from './functions/api/projects/[id]/feedback.ts';
import { onRequest as projectDetailHandler } from './functions/api/projects/[id]/index.ts';
import { onRequest as projectMilestonesHandler } from './functions/api/projects/[id]/milestones.ts';
import { onRequest as projectsHandler } from './functions/api/projects/index.ts';
import { onRequest as proposalAcceptHandler } from './functions/api/proposals/[id]/accept.ts';
import { onRequest as proposalDetailHandler } from './functions/api/proposals/[id]/index.ts';
import { onRequest as proposalPdfHandler } from './functions/api/proposals/[id]/pdf.ts';
import { onRequest as proposalRejectHandler } from './functions/api/proposals/[id]/reject.ts';
import { onRequest as proposalChangesHandler } from './functions/api/proposals/[id]/request-changes.ts';
import { onRequest as proposalsHandler } from './functions/api/proposals/index.ts';
import { onRequest as submitHandler } from './functions/api/submit.ts';
import { onRequest as razorpayWebhookHandler } from './functions/api/webhooks/razorpay.ts';

type ApiFn = (ctx: {
  request: Request;
  env: PlatformEnv;
  params?: { id?: string };
}) => Promise<Response>;

const EXACT_ROUTES: Record<string, ApiFn> = {
  '/api/submit': submitHandler,
  '/api/enquiries': enquiriesHandler,
  '/api/client/profile': clientProfileHandler,
  '/api/client/enquiries': clientEnquiriesHandler,
  '/api/client/nda': clientNdaHandler,
  '/api/messages': messagesHandler,
  '/api/messages/attachments': messageAttachmentsHandler,
  '/api/notifications': notificationsHandler,
  '/api/proposals': proposalsHandler,
  '/api/projects': projectsHandler,
  '/api/invoices': invoicesHandler,
  '/api/payments/create-order': paymentCreateOrderHandler,
  '/api/payments/verify': paymentVerifyHandler,
  '/api/webhooks/razorpay': razorpayWebhookHandler,
  '/api/admin/overview': adminOverviewHandler,
  '/api/admin/clients': adminClientsHandler,
  '/api/admin/enquiries': adminEnquiriesHandler,
  '/api/admin/proposals': adminProposalsHandler,
  '/api/admin/projects': adminProjectsHandler,
  '/api/admin/invoices': adminInvoicesHandler,
  '/api/admin/payments': adminPaymentsHandler,
  '/api/admin/audit-logs': adminAuditLogsHandler,
  '/api/admin/settings': adminSettingsHandler,
};

const PARAM_ROUTES: Array<{ pattern: RegExp; handler: ApiFn }> = [
  { pattern: /^\/api\/messages\/([^/]+)\/read$/, handler: messageReadHandler },
  { pattern: /^\/api\/notifications\/([^/]+)\/read$/, handler: notificationReadHandler },
  { pattern: /^\/api\/proposals\/([^/]+)\/pdf$/, handler: proposalPdfHandler },
  { pattern: /^\/api\/proposals\/([^/]+)\/accept$/, handler: proposalAcceptHandler },
  { pattern: /^\/api\/proposals\/([^/]+)\/reject$/, handler: proposalRejectHandler },
  { pattern: /^\/api\/proposals\/([^/]+)\/request-changes$/, handler: proposalChangesHandler },
  { pattern: /^\/api\/proposals\/([^/]+)$/, handler: proposalDetailHandler },
  { pattern: /^\/api\/projects\/([^/]+)\/milestones$/, handler: projectMilestonesHandler },
  { pattern: /^\/api\/projects\/([^/]+)\/documents$/, handler: projectDocumentsHandler },
  { pattern: /^\/api\/projects\/([^/]+)\/feedback$/, handler: projectFeedbackHandler },
  { pattern: /^\/api\/projects\/([^/]+)$/, handler: projectDetailHandler },
  { pattern: /^\/api\/invoices\/([^/]+)\/pdf$/, handler: invoicePdfHandler },
  { pattern: /^\/api\/invoices\/([^/]+)$/, handler: invoiceDetailHandler },
  { pattern: /^\/api\/payments\/([^/]+)$/, handler: paymentDetailHandler },
  { pattern: /^\/api\/admin\/proposals\/([^/]+)$/, handler: adminProposalDetailHandler },
  { pattern: /^\/api\/admin\/projects\/([^/]+)$/, handler: adminProjectDetailHandler },
];

function readDevVars(rootDir: string): PlatformEnv {
  const devVarsPath = path.join(rootDir, '.dev.vars');
  if (!fs.existsSync(devVarsPath)) {
    return {};
  }

  const env: Record<string, string> = {};
  const lines = fs.readFileSync(devVarsPath, 'utf8').split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }

  return env as PlatformEnv;
}

function resolveApiHandler(pathname: string): { handler: ApiFn; params?: { id: string } } | null {
  const exact = EXACT_ROUTES[pathname];
  if (exact) return { handler: exact };

  for (const route of PARAM_ROUTES) {
    const match = pathname.match(route.pattern);
    if (match) {
      return { handler: route.handler, params: { id: decodeURIComponent(match[1]) } };
    }
  }
  return null;
}

function attachLocalApiMiddleware(
  middlewares: { use: (path: string, handler: (req: IncomingMessage, res: ServerResponse, next: () => void) => void) => void },
  rootDir: string,
) {
  middlewares.use('/api', (req, res, next) => {
    const rawUrl = req.url || '/';
    const parsedUrl = new URL(`http://localhost/api${rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`}`);
    const match = resolveApiHandler(parsedUrl.pathname);
    if (!match) {
      next();
      return;
    }

    const chunks: Buffer[] = [];
    let totalBytes = 0;

    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes <= 131072) {
        chunks.push(chunk);
      }
    });

    req.on('end', () => {
      void (async () => {
        try {
          const method = req.method || 'GET';
          const headers = new Headers();
          for (const [key, val] of Object.entries(req.headers)) {
            if (typeof val === 'string') {
              headers.set(key, val);
            } else if (Array.isArray(val)) {
              headers.set(key, val.join(', '));
            }
          }
          if (!headers.has('cf-connecting-ip')) {
            headers.set('cf-connecting-ip', req.socket.remoteAddress || '127.0.0.1');
          }

          const bodyBuffer = Buffer.concat(chunks);
          const webRequest = new Request(parsedUrl.toString(), {
            method,
            headers,
            body: method === 'GET' || method === 'HEAD' ? undefined : bodyBuffer,
          });

          const env = readDevVars(rootDir);
          const webResponse = await match.handler({
            request: webRequest,
            env,
            params: match.params,
          });

          res.statusCode = webResponse.status;
          webResponse.headers.forEach((value, key) => {
            res.setHeader(key, value);
          });
          if (webResponse.body) {
            await pipeline(Readable.fromWeb(webResponse.body), res);
          } else {
            res.end();
          }
        } catch {
          if (res.headersSent || res.destroyed) {
            res.destroy();
            return;
          }
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ ok: false, code: 'LOCAL_SERVER_ERROR', message: 'Local API middleware error.' }));
        }
      })();
    });
  });
}

function localPagesFunctionsPlugin(): Plugin {
  const rootDir = import.meta.dirname;
  return {
    name: 'local-pages-functions-api',
    configureServer(server) {
      attachLocalApiMiddleware(server.middlewares, rootDir);
    },
    configurePreviewServer(server) {
      attachLocalApiMiddleware(server.middlewares, rootDir);
    },
  };
}

export default defineConfig(({ command, mode }) => {
  if (command === 'build') assertPublicBuildEnv(loadEnv(mode, import.meta.dirname, 'VITE_'), mode === 'test');
  return {
  plugins: [react(), tailwindcss(), localPagesFunctionsPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react-dom') || id.includes('node_modules/react/') || id.includes('node_modules/react-router')) {
            return 'vendor-react';
          }
          if (id.includes('node_modules/framer-motion')) {
            return 'vendor-motion';
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'vendor-icons';
          }
          if (id.includes('node_modules/@supabase/')) {
            return 'vendor-supabase';
          }
        },
      },
    },
  },
  };
});
