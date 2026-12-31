import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import react from '@vitejs/plugin-react';
import { build } from 'vite';

const root = process.cwd();
const output = path.join(root, 'dist');
const tempRoot = path.join(root, 'node_modules', '.tmp');
await mkdir(tempRoot, { recursive: true });
const rendererDir = await mkdtemp(path.join(tempRoot, 'prerender-'));

const escape = (value) => String(value).replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c]);

function createHtml(shell, markup, seo, hydratable = false) {
  const dynamicKeys = new Set(seo.tags.map(({ key }) => key));
  const cleanShell = shell.replace(/<title>[^<]*<\/title>/i, '').replace(/<meta\b[^>]*>/gi, (tag) => {
    const name = /(?:name|property)="([^"]+)"/i.exec(tag)?.[1];
    return dynamicKeys.has(name) ? '' : tag;
  });
  const tags = seo.tags.map(({ attr, key, value }) => `<meta ${attr}="${key}" content="${escape(value)}">`);
  if (seo.canonical) tags.push(`<link rel="canonical" href="${escape(seo.canonical)}">`);
  if (seo.structuredData) {
    tags.push(`<script id="algotech-route-jsonld" type="application/ld+json">${JSON.stringify(seo.structuredData).replace(/</g, '\\u003c')}</script>`);
  }
  // Forms are inert in static HTML. Live React removes inert before hydrating or replaces them.
  // A pre-hydration submission must never put an enquiry into the URL.
  const safeMarkup = markup.replace(/<form(?=\s|>)/g, '<form inert');
  return cleanShell.replace('</head>', `<title>${escape(seo.title)}</title>\n${tags.join('\n')}\n</head>`)
    .replace('<div id="root"></div>', () => {
      if (!safeMarkup) return '<div id="root"></div>';
      if (hydratable) return `<div id="root" data-static-page>${safeMarkup}</div>`;
      return `<div id="root"><div data-static-page style="display:contents">${safeMarkup}</div></div>`;
    });
}

async function emit(route, content) {
  assert.match(route, /^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/);
  const destination = route === '/' ? path.join(output, 'index.html') : path.join(output, `${route.slice(1)}.html`);
  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, content);
}

try {
  await build({
    configFile: false, root, mode: 'production', publicDir: false, logLevel: 'warn',
    plugins: [react()], resolve: { alias: { '@': path.join(root, 'src') } },
    build: {
      ssr: path.join(root, 'src', 'prerender.tsx'), outDir: rendererDir,
      rolldownOptions: { output: { entryFileNames: 'render.mjs', chunkFileNames: '[name]-[hash].mjs' } },
    },
  });
  const renderer = await import(pathToFileURL(path.join(rendererDir, 'render.mjs')).href);
  const shell = await readFile(path.join(output, 'index.html'), 'utf8');
  assert.ok(shell.includes('<div id="root"></div>'), 'Build a fresh client shell before prerendering.');
  for (const route of [...renderer.paths, '/404']) {
    const { markup, seo } = await renderer.renderPublicPage(route);
    assert.match(markup, /<h1\b/);
    await emit(route, createHtml(shell, markup, seo, route !== '/404'));
  }
  const AUTH_ENTRY_SHELLS = {
    '/client/login': {
      title: 'Client Portal Sign In | ALGOTECH',
      description: 'Sign in to your ALGOTECH client workspace.',
      heading: 'Sign in to your workspace',
      subtitle: 'Track proposals, milestones, deliverables, messages, documents, and invoices securely.',
    },
    '/client/register': {
      title: 'Create Client Account | ALGOTECH',
      description: 'Register for an ALGOTECH client workspace account.',
      heading: 'Create your ALGOTECH account',
      subtitle: 'Standard client permissions only. Your workspace stays strictly isolated from every other account.',
    },
    '/client/forgot-password': {
      title: 'Recover Password | ALGOTECH',
      description: 'Reset your ALGOTECH portal password.',
      heading: 'Reset your password',
      subtitle: 'Enter your account email and we will send a secure one-time recovery link if an account exists.',
    },
    '/client/reset-password': {
      title: 'Set New Password | ALGOTECH',
      description: 'Set a new password for your ALGOTECH account.',
      heading: 'Choose a new password',
      subtitle: 'Set a strong password of at least 8 characters to regain access to your account.',
    },
    '/admin/login': {
      title: 'Administrator Sign In | ALGOTECH',
      description: 'Protected ALGOTECH administrator login.',
      heading: 'Administrator Sign In',
      subtitle: 'Access requires a server-verified administrator role assigned through owner provisioning.',
    },
  };
  const portal = createHtml(shell, '', {
    title: 'Workspace | ALGOTECH',
    tags: [{ attr: 'name', key: 'robots', value: 'noindex, nofollow' }],
  });
  for (const route of renderer.portalPaths) {
    const authShell = AUTH_ENTRY_SHELLS[route];
    if (authShell) {
      const markup = `<main class="mx-auto max-w-xl px-5 py-16 text-ink"><h1>${escape(authShell.heading)}</h1><p>${escape(authShell.subtitle)}</p></main>`;
      await emit(route, createHtml(shell, markup, {
        title: authShell.title,
        tags: [
          { attr: 'name', key: 'description', value: authShell.description },
          { attr: 'name', key: 'robots', value: 'noindex, nofollow' },
        ],
      }));
    } else {
      await emit(route, portal);
    }
  }
  const sitemap = renderer.paths.map((route) => `  <url><loc>${escape(renderer.PUBLIC_ORIGIN + route)}</loc></url>`);
  await writeFile(path.join(output, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.join('\n')}\n</urlset>\n`);
  console.log(`Prerendered ${renderer.paths.length} public routes and custom 404. Emitted ${renderer.portalPaths.length} private shells.`);
} finally {
  await rm(rendererDir, { recursive: true, force: true });
}
