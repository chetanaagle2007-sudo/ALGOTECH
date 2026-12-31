import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  INDEXNOW_ENDPOINT,
  INDEXNOW_HOST,
  INDEXNOW_KEY,
  INDEXNOW_KEY_LOCATION,
  buildIndexNowPayload,
  classifyIndexNowResponse,
  isAllowedPublicUrl,
  isProductionSubmissionAllowed,
  mapChangedFilesToPublicUrls,
  parseSitemapUrls,
  sanitizePublicUrls,
  submitIndexNow,
  verifyLiveKeyFile,
} from '../scripts/indexnowLib.ts';

const SAMPLE_CANONICAL_URLS = [
  'https://algotech-website.pages.dev/',
  'https://algotech-website.pages.dev/about',
  'https://algotech-website.pages.dev/services',
  'https://algotech-website.pages.dev/services/website-development',
  'https://algotech-website.pages.dev/services/ai-automation',
  'https://algotech-website.pages.dev/solutions',
  'https://algotech-website.pages.dev/projects',
  'https://algotech-website.pages.dev/technology',
  'https://algotech-website.pages.dev/support',
  'https://algotech-website.pages.dev/contact',
  'https://algotech-website.pages.dev/quote',
  'https://algotech-website.pages.dev/privacy-policy',
  'https://algotech-website.pages.dev/terms',
  'https://algotech-website.pages.dev/refund-policy',
  'https://algotech-website.pages.dev/delivery-policy',
];

test('public key file exists with exact 32-byte IndexNow key', () => {
  const keyFile = readFileSync(`public/${INDEXNOW_KEY}.txt`, 'utf8');
  assert.equal(keyFile, INDEXNOW_KEY);
  assert.equal(keyFile.length, 32);
});

test('parseSitemapUrls extracts all loc entries cleanly', () => {
  const xml = `<?xml version="1.0"?>
    <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
      <url><loc>https://algotech-website.pages.dev/</loc></url>
      <url><loc> https://algotech-website.pages.dev/about </loc></url>
    </urlset>`;
  assert.deepEqual(parseSitemapUrls(xml), [
    'https://algotech-website.pages.dev/',
    'https://algotech-website.pages.dev/about',
  ]);
});

test('URL validation enforces HTTPS exact host and excludes private/non-indexable routes', () => {
  const input = [
    'https://algotech-website.pages.dev/',
    'https://algotech-website.pages.dev/about/',
    'https://algotech-website.pages.dev/about',
    'http://algotech-website.pages.dev/services',
    'https://preview-algotech-platform.algotech-website.pages.dev/',
    'https://algotech-website.pages.dev/admin',
    'https://algotech-website.pages.dev/admin/login',
    'https://algotech-website.pages.dev/admin/dashboard',
    'https://algotech-website.pages.dev/client',
    'https://algotech-website.pages.dev/client/login',
    'https://algotech-website.pages.dev/client/invoices',
    'https://algotech-website.pages.dev/workspace',
    'https://algotech-website.pages.dev/api/submit',
    'https://algotech-website.pages.dev/api/webhooks/razorpay',
    'https://algotech-website.pages.dev/404',
    'https://algotech-website.pages.dev/quote?service=Web',
    'https://algotech-website.pages.dev/services#top',
    'https://example.com/about',
    'http://localhost:5173/about',
  ];

  const { validUrls, rejectedUrls } = sanitizePublicUrls(input);
  assert.deepEqual(validUrls, [
    'https://algotech-website.pages.dev/',
    'https://algotech-website.pages.dev/about',
  ]);
  assert.equal(rejectedUrls.length, 16);
  assert.equal(isAllowedPublicUrl('https://algotech-website.pages.dev/projects'), true);
  assert.equal(isAllowedPublicUrl('https://algotech-website.pages.dev/client/projects'), false);
});

test('mapChangedFilesToPublicUrls maps public diffs, ignores internals, and includes removed public URLs', () => {
  assert.deepEqual(
    mapChangedFilesToPublicUrls(['src/pages/AboutPage.tsx'], SAMPLE_CANONICAL_URLS),
    ['https://algotech-website.pages.dev/about'],
  );

  assert.deepEqual(
    mapChangedFilesToPublicUrls(['src/data/services.ts'], SAMPLE_CANONICAL_URLS),
    [
      'https://algotech-website.pages.dev/',
      'https://algotech-website.pages.dev/services',
      'https://algotech-website.pages.dev/quote',
      'https://algotech-website.pages.dev/services/website-development',
      'https://algotech-website.pages.dev/services/ai-automation',
    ],
  );

  assert.deepEqual(
    mapChangedFilesToPublicUrls(
      [
        'src/pages/admin/AdminDashboardPage.tsx',
        'src/pages/client/ClientDashboardPage.tsx',
        'functions/api/submit.ts',
        'tests/indexnow.test.ts',
        '.github/workflows/indexnow.yml',
        `public/${INDEXNOW_KEY}.txt`,
        'public/google6bb1553fb1407d6f.html',
        'public/llms.txt',
        'README.md',
      ],
      SAMPLE_CANONICAL_URLS,
    ),
    [],
  );

  assert.deepEqual(
    mapChangedFilesToPublicUrls(
      ['README.md'],
      SAMPLE_CANONICAL_URLS,
      [
        'https://algotech-website.pages.dev/services/legacy-service',
        'https://algotech-website.pages.dev/admin/old',
      ],
    ),
    ['https://algotech-website.pages.dev/services/legacy-service'],
  );

  const productCanonicalUrls = [
    ...SAMPLE_CANONICAL_URLS,
    'https://algotech-website.pages.dev/products',
    'https://algotech-website.pages.dev/products/ai-business-management-software',
    'https://algotech-website.pages.dev/products/notsopedia',
    'https://algotech-website.pages.dev/partners',
  ];
  assert.deepEqual(
    mapChangedFilesToPublicUrls(['src/data/products.ts', 'src/pages/PartnersPage.tsx'], productCanonicalUrls),
    [
      'https://algotech-website.pages.dev/products',
      'https://algotech-website.pages.dev/products/ai-business-management-software',
      'https://algotech-website.pages.dev/products/notsopedia',
      'https://algotech-website.pages.dev/partners',
    ],
  );
});

test('isProductionSubmissionAllowed blocks local tests, preview builds, PRs, and non-main refs', () => {
  assert.equal(isProductionSubmissionAllowed({ NODE_ENV: 'test' }).allowed, false);
  assert.equal(
    isProductionSubmissionAllowed({ CF_PAGES_BRANCH: 'preview/algotech-platform' }).allowed,
    false,
  );
  assert.equal(
    isProductionSubmissionAllowed({ GITHUB_REF: 'refs/heads/preview/algotech-platform' }).allowed,
    false,
  );
  assert.equal(
    isProductionSubmissionAllowed({ GITHUB_EVENT_NAME: 'pull_request' }).allowed,
    false,
  );
  assert.equal(
    isProductionSubmissionAllowed({
      NODE_ENV: 'production',
      GITHUB_REF: 'refs/heads/main',
      GITHUB_EVENT_NAME: 'push',
    }).allowed,
    true,
  );
});

test('buildIndexNowPayload emits exact IndexNow schema', () => {
  const payload = buildIndexNowPayload([
    'https://algotech-website.pages.dev/',
    'https://algotech-website.pages.dev/admin/login',
  ]);
  assert.deepEqual(payload, {
    host: INDEXNOW_HOST,
    key: INDEXNOW_KEY,
    keyLocation: INDEXNOW_KEY_LOCATION,
    urlList: ['https://algotech-website.pages.dev/'],
  });
});

test('verifyLiveKeyFile requires direct HTTP 200 and exact key without redirect', async () => {
  const okRes = await verifyLiveKeyFile({
    fetchImpl: async () => new Response(INDEXNOW_KEY, { status: 200 }),
    retries: 1,
    sleepImpl: async () => {},
  });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.status, 200);

  const redirectRes = await verifyLiveKeyFile({
    fetchImpl: async () =>
      new Response('', { status: 308, headers: { Location: '/other' } }),
    retries: 3,
    sleepImpl: async () => {},
  });
  assert.equal(redirectRes.ok, false);
  assert.equal(redirectRes.status, 308);
  assert.equal(redirectRes.attempts, 1);

  const mismatchRes = await verifyLiveKeyFile({
    fetchImpl: async () => new Response('wrong-key', { status: 200 }),
    retries: 1,
    sleepImpl: async () => {},
  });
  assert.equal(mismatchRes.ok, false);
  assert.match(mismatchRes.reason ?? '', /mismatch/i);

  let attempts = 0;
  const missingRes = await verifyLiveKeyFile({
    fetchImpl: async () => {
      attempts++;
      return new Response('Not Found', { status: 404 });
    },
    retries: 2,
    sleepImpl: async () => {},
  });
  assert.equal(missingRes.ok, false);
  assert.equal(attempts, 2);
});

test('classifyIndexNowResponse handles 200, 202, 400, 403, 422, and 429', () => {
  assert.equal(classifyIndexNowResponse(200).ok, true);
  assert.equal(classifyIndexNowResponse(202).ok, true);
  assert.equal(classifyIndexNowResponse(400).ok, false);
  assert.equal(classifyIndexNowResponse(403).ok, false);
  assert.equal(classifyIndexNowResponse(422).ok, false);
  assert.equal(classifyIndexNowResponse(429).retryable, true);
  assert.equal(classifyIndexNowResponse(403).retryable, false);
});

test('submitIndexNow handles dry-run, key abort, 200/202 success, 403 failure, and 429 retry', async () => {
  const prodEnv = { NODE_ENV: 'production', GITHUB_REF: 'refs/heads/main', GITHUB_EVENT_NAME: 'push' };
  let postCalls = 0;

  const dryRunResult = await submitIndexNow({
    urls: ['https://algotech-website.pages.dev/'],
    dryRun: true,
    env: prodEnv,
    fetchImpl: async () => {
      postCalls++;
      return new Response('', { status: 200 });
    },
  });
  assert.equal(dryRunResult.outcome, 'dry_run');
  assert.equal(postCalls, 0);

  const keyFailResult = await submitIndexNow({
    urls: ['https://algotech-website.pages.dev/'],
    dryRun: false,
    env: prodEnv,
    keyRetries: 1,
    sleepImpl: async () => {},
    fetchImpl: async (url) => {
      if (String(url) === INDEXNOW_KEY_LOCATION) return new Response('missing', { status: 404 });
      postCalls++;
      return new Response('', { status: 200 });
    },
  });
  assert.equal(keyFailResult.outcome, 'key_verification_failed');
  assert.equal(postCalls, 0);

  const ok202 = await submitIndexNow({
    urls: ['https://algotech-website.pages.dev/', 'https://algotech-website.pages.dev/admin'],
    dryRun: false,
    env: prodEnv,
    keyRetries: 1,
    sleepImpl: async () => {},
    fetchImpl: async (url, init) => {
      if (String(url) === INDEXNOW_KEY_LOCATION) return new Response(INDEXNOW_KEY, { status: 200 });
      assert.equal(String(url), INDEXNOW_ENDPOINT);
      const body = JSON.parse(String(init?.body));
      assert.deepEqual(body.urlList, ['https://algotech-website.pages.dev/']);
      return new Response('', { status: 202 });
    },
  });
  assert.equal(ok202.ok, true);
  assert.equal(ok202.status, 202);
  assert.equal(ok202.submittedCount, 1);

  let err403Calls = 0;
  const fail403 = await submitIndexNow({
    urls: ['https://algotech-website.pages.dev/'],
    dryRun: false,
    verifyKey: false,
    env: prodEnv,
    sleepImpl: async () => {},
    fetchImpl: async () => {
      err403Calls++;
      return new Response('', { status: 403 });
    },
  });
  assert.equal(fail403.ok, false);
  assert.equal(fail403.status, 403);
  assert.equal(err403Calls, 1);

  let rlCalls = 0;
  const sleeps: number[] = [];
  const retry429 = await submitIndexNow({
    urls: ['https://algotech-website.pages.dev/'],
    dryRun: false,
    verifyKey: false,
    env: prodEnv,
    maxRateLimitWaitMs: 5000,
    sleepImpl: async (ms) => {
      sleeps.push(ms);
    },
    fetchImpl: async () => {
      rlCalls++;
      if (rlCalls === 1) {
        return new Response('', { status: 429, headers: { 'Retry-After': '2' } });
      }
      return new Response('', { status: 200 });
    },
  });
  assert.equal(retry429.ok, true);
  assert.equal(retry429.status, 200);
  assert.equal(retry429.attempts, 2);
  assert.deepEqual(sleeps, [2000]);
});
