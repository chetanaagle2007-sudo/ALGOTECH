import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const output = path.resolve('dist');
const origin = 'https://algotech-website.pages.dev';
const email = 'chetanaagle2007@gmail.com';
const read = (file) => readFileSync(path.join(output, file), 'utf8');
const privatePath = /^\/(?:api|admin|client|workspace|payments)(?:\/|$)/;
const routeFile = (route) => route === '/' ? 'index.html' : route.slice(1) + '.html';
const sitemap = read('sitemap.xml');
const routes = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => {
  const url = new URL(match[1]);
  assert.equal(url.origin, origin);
  return url.pathname;
});
const publicRoutes = new Set(routes);

test('sitemap covers the public pages and each link resolves to a public route', () => {
  assert.equal(routes.length, 20);
  assert.equal(publicRoutes.size, routes.length);
  for (const route of routes) {
    const html = read(routeFile(route));
    assert.match(html, /<h1\b/);
    assert.ok(html.includes('href="' + origin + route + '"'));
    assert.doesNotMatch(html, /<form\b/);
    for (const [, href] of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
      if (!href.startsWith('/')) continue;
      const target = new URL(href, origin);
      assert.equal(target.origin, origin);
      assert.equal(privatePath.test(target.pathname), false, href);
      assert.ok(publicRoutes.has(target.pathname), href);
    }
  }
  assert.match(read('404.html'), /noindex/i);
});

test('contact, quote and policies advertise the fixed public email', () => {
  for (const route of ['/contact', '/quote', '/privacy-policy', '/terms', '/refund-policy', '/delivery-policy']) {
    assert.ok(read(routeFile(route)).includes('mailto:' + email), route);
  }
  assert.match(read('terms.html'), /does not charge GST/);
});

test('no backend or private files and browser connections are disabled', () => {
  for (const name of ['functions', 'dist/_worker.js', 'dist/_routes.json']) {
    if (name === 'functions' && existsSync(name)) {
      assert.equal(readdirSync(name, { recursive: true }).some((file) => /\.(?:js|ts|mjs)$/i.test(file)), false);
    } else {
      assert.equal(existsSync(name), false, name);
    }
  }
  for (const name of readdirSync(output, { recursive: true })) {
    const route = '/' + name.replaceAll('\\', '/').replace(/\.html$/, '');
    assert.equal(privatePath.test(route), false, name);
    if (!/\.(?:html|js)$/i.test(name)) continue;
    assert.doesNotMatch(read(name), /https?:\/\/[^"' ]*\.supabase\.co|xmcakbwypqgccwrghjqd|txuyyazekegdiityhcwi|checkout\.razorpay\.com|\/api\/submit|service_role|sb_secret_/i, name);
  }
  const headers = read('_headers');
  assert.match(headers, /Strict-Transport-Security: max-age=31536000/);
  assert.match(headers, /script-src 'self';/);
  assert.match(headers, /connect-src 'none';/);
  assert.match(headers, /frame-ancestors 'none';/);
  assert.match(headers, /form-action 'none';/);
});
