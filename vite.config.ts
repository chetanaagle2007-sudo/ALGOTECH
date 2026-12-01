import fs from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { onRequest, type Env } from './functions/api/submit.ts';

function readDevVars(rootDir: string): Env {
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

  return env as Env;
}

function attachLocalSubmitMiddleware(
  middlewares: { use: (path: string, handler: (req: IncomingMessage, res: ServerResponse) => void) => void },
  rootDir: string,
) {
  middlewares.use('/api/submit', (req, res) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes <= 40960) {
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
          const webRequest = new Request(`http://localhost/api/submit`, {
            method,
            headers,
            body: method === 'GET' || method === 'HEAD' ? undefined : bodyBuffer,
          });

          const env = readDevVars(rootDir);
          const webResponse = await onRequest({ request: webRequest, env });

          res.statusCode = webResponse.status;
          webResponse.headers.forEach((value, key) => {
            res.setHeader(key, value);
          });
          const text = await webResponse.text();
          res.end(text);
        } catch {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ ok: false, code: 'LOCAL_SERVER_ERROR', message: 'Local API middleware error.' }));
        }
      })();
    });
  });
}

function localPagesSubmitPlugin(): Plugin {
  const rootDir = import.meta.dirname;
  return {
    name: 'local-pages-submit-api',
    configureServer(server) {
      attachLocalSubmitMiddleware(server.middlewares, rootDir);
    },
    configurePreviewServer(server) {
      attachLocalSubmitMiddleware(server.middlewares, rootDir);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localPagesSubmitPlugin()],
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
        },
      },
    },
  },
});
