import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { PUBLIC_ORIGIN, portalPaths, servicePath } from '../src/data/publicRoutes.ts';
import { SERVICES } from '../src/data/services.ts';
import { PROJECTS } from '../src/data/projects.ts';

const publicPaths = ['/', '/about', '/services', '/solutions', '/projects', '/technology', '/support', '/contact', '/quote',
  '/privacy-policy', '/terms', '/refund-policy', '/delivery-policy', ...SERVICES.map(({ slug }) => servicePath(slug))];
assert.deepEqual(PROJECTS.map(({ slug }) => slug), ['notsopedia', 'pdf-malware-analysis']);
assert.ok(PROJECTS.every(({ engagementType }) => engagementType === 'Independent engineering project'));
const app = await readFile('src/App.tsx', 'utf8');
const workspaceRoutes = [...app.matchAll(/<Route path="(\/(?:client|admin|workspace)[^"]*)"/g)]
  .map((entry) => entry[1]);
assert.deepEqual(workspaceRoutes.sort(), [...portalPaths].sort(), 'Every workspace route must have a static entry.');
const load = (route) => readFile(route === '/' ? 'dist/index.html' : `dist${route}.html`, 'utf8');
const titles = new Set();
for (const route of publicPaths) {
  const html = await load(route);
  const title = /<title>([^<]+)<\/title>/.exec(html)?.[1];
  assert.ok(title && !titles.has(title), `Unique title required for ${route}`);
  titles.add(title);
  assert.ok(html.includes(`<link rel="canonical" href="${PUBLIC_ORIGIN + route}">`), route);
  assert.match(html, /<meta name="robots" content="index, follow">/);
  assert.match(html, /<meta property="og:image" content="https:\/\//);
  assert.match(html, /<h1\b/);
  for (const form of html.match(/<form\b[^>]*>/g) ?? []) assert.match(form, /\binert\b/);
  console.log(`${route} — ${Buffer.byteLength(html)} bytes HTML, ${gzipSync(html).length} bytes gzip`);
}
for (const service of SERVICES) {
  const detail = await load(servicePath(service.slug));
  assert.ok(detail.includes(`/quote?service=${encodeURIComponent(service.quoteOptionValue)}`));
  assert.match(detail, /"@type":"Service"/);
}
for (const route of portalPaths) {
  const html = await load(route);
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(html, /<div id="root"><\/div>/);
  assert.doesNotMatch(html, /rel="canonical"/);
}
assert.match(await load('/404'), /<meta name="robots" content="noindex, nofollow">/);
const home = await load('/');
const projectsPage = await load('/projects');
for (const project of PROJECTS) {
  for (const url of [project.liveUrl, project.repoUrl]) {
    assert.ok(url && home.includes(`href="${url}"`) && projectsPage.includes(`href="${url}"`));
  }
  for (const screenshot of project.screenshots ?? []) {
    const asset = await readFile(`dist${screenshot.src}`);
    assert.equal(asset.subarray(8, 12).toString(), 'WEBP');
    assert.ok(asset.length > 0 && asset.length < 150_000, `Image budget exceeded for ${screenshot.src}`);
  }
}
assert.doesNotMatch(home + projectsPage, /\bRDBMS\b|revision workspace/i);
for (const route of ['/privacy-policy', '/terms', '/refund-policy', '/delivery-policy']) {
  assert.ok(home.includes(`href="${route}"`), `Missing footer link for ${route}`);
}
const sitemap = await readFile('dist/sitemap.xml', 'utf8');
assert.deepEqual([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((entry) => entry[1]),
  publicPaths.map((route) => PUBLIC_ORIGIN + route));
const robots = await readFile('dist/robots.txt', 'utf8');
assert.ok(robots.includes(`Sitemap: ${PUBLIC_ORIGIN}/sitemap.xml`));
const socialImage = await readFile('dist/social-preview.png');
assert.equal(socialImage.readUInt32BE(16), 1200);
assert.equal(socialImage.readUInt32BE(20), 630);
const googleVerification = await readFile('dist/google6bb1553fb1407d6f.html', 'utf8');
assert.equal(googleVerification.trim(), 'google-site-verification: google6bb1553fb1407d6f.html');
const indexNowKey = await readFile('dist/0a1b5616a995445fac90e8c6d83f7493.txt', 'utf8');
assert.equal(indexNowKey, '0a1b5616a995445fac90e8c6d83f7493');
const llmsTxt = await readFile('dist/llms.txt', 'utf8');
assert.ok(llmsTxt.startsWith('# ALGOTECH Technologies'), 'llms.txt must start with # ALGOTECH Technologies');
assert.ok(llmsTxt.includes('https://algotech-website.pages.dev/'), 'llms.txt must include canonical site URL');
assert.doesNotMatch(llmsTxt, /\/(?:admin|client)\//, 'llms.txt must not expose private portal routes');
const headers = await readFile('dist/_headers', 'utf8');
const scriptSrcLine = /script-src ([^;]+);/.exec(headers)?.[1] ?? '';
assert.ok(scriptSrcLine.includes('https://www.googletagmanager.com'), 'CSP script-src must allow googletagmanager.com');
assert.doesNotMatch(scriptSrcLine, /'unsafe-inline'/, 'CSP script-src must not allow unsafe-inline');
assert.ok(headers.includes('https://www.google-analytics.com'), 'CSP must allow google-analytics.com');
const privacyHtml = await load('/privacy-policy');
assert.ok(privacyHtml.includes('Google Analytics') && privacyHtml.includes('G-Y5QQELNQ26'), 'Privacy policy must disclose GA4 G-Y5QQELNQ26');
console.log(`Verified ${publicPaths.length} public pages, ${portalPaths.length} private shells, sitemap, google verification, indexnow key, llms.txt, CSP, privacy policy and 404.`);
