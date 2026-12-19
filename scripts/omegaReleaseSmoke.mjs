import assert from 'node:assert/strict';

const [stage, uniquePreviewUrl] = process.argv.slice(2);
const productionOrigin = 'https://algotech-website.pages.dev';
const previewOrigin = 'https://preview-algotech-platform.algotech-website.pages.dev';
const accessHost = 'algotech-website-pages.cloudflareaccess.com';
const paths = ['/', '/privacy-policy', '/terms', '/refund-policy', '/contact'];

async function request(origin, path) {
  return fetch(new URL(path, origin), {
    method: 'HEAD',
    redirect: 'manual',
    signal: AbortSignal.timeout(10000),
  });
}

async function checkPreview(origin) {
  for (const path of [...paths, '/client/dashboard']) {
    const response = await request(origin, path);
    assert.equal(response.status, 302, `Preview ${path} must redirect to Access`);
    const location = new URL(response.headers.get('location'));
    assert.equal(location.origin, `https://${accessHost}`);
    assert.ok(location.pathname.startsWith('/cdn-cgi/access/login/'));
  }
  console.log(`Access redirects verified on ${origin}`);
}

async function checkProduction() {
  for (const path of paths) {
    const response = await request(productionOrigin, path);
    assert.equal(response.status, 200, `Production ${path} must return 200`);
    assert.ok(response.headers.get('content-security-policy'), `CSP missing on ${path}`);
    assert.match(response.headers.get('strict-transport-security') ?? '', /\bmax-age=[1-9]\d*/i);
  }
  console.log('Production public routes, CSP and HSTS verified.');
}

if (stage === 'preview') {
  const origins = [previewOrigin];
  if (uniquePreviewUrl) {
    const url = new URL(uniquePreviewUrl);
    assert.match(url.origin, /^https:\/\/[a-f0-9]+\.algotech-website\.pages\.dev$/);
    assert.equal(uniquePreviewUrl, url.origin, 'Pass the unique deployment origin only');
    origins.push(url.origin);
  }
  await Promise.all(origins.map(checkPreview));
} else if (stage === 'production' && !uniquePreviewUrl) {
  await checkProduction();
} else {
  throw new Error('Usage: node scripts/omegaReleaseSmoke.mjs preview [unique-deployment-origin] | production');
}
