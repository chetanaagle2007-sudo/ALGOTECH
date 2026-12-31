import assert from 'node:assert/strict';
import test, { beforeEach } from 'node:test';
import {
  CANONICAL_ANALYTICS_HOST,
  CONSENT_STORAGE_KEY,
  GA4_MEASUREMENT_ID,
  GA4_SCRIPT_ID,
  GA4_SCRIPT_SRC,
  activateAnalyticsIfEligible,
  isCanonicalProductionHost,
  isEligiblePublicAnalyticsRoute,
  readStoredConsent,
  resetAnalyticsStateForTesting,
  sanitizeAnalyticsLocation,
  sanitizeAnalyticsReferrer,
  sanitizeEventParams,
  sanitizePageTitle,
  trackBusinessEvent,
  trackPageView,
  withdrawAnalyticsConsent,
  writeStoredConsent,
  type AnalyticsRuntimeLike,
  type AnalyticsScriptElement,
} from '../src/lib/analytics.ts';

function createMockRuntime(options: {
  hostname?: string;
  pathname?: string;
  title?: string;
  referrer?: string;
  cookie?: string;
  initialStorage?: Record<string, string>;
} = {}) {
  const storage = new Map<string, string>(Object.entries(options.initialStorage ?? {}));
  const scripts = new Map<string, AnalyticsScriptElement>();
  const cookiesSet: string[] = [];
  let cookieJar = options.cookie ?? '';

  const runtime: AnalyticsRuntimeLike = {
    location: {
      hostname: options.hostname ?? CANONICAL_ANALYTICS_HOST,
      pathname: options.pathname ?? '/',
    },
    document: {
      title: options.title ?? 'ALGOTECH | Home',
      referrer: options.referrer ?? '',
      get cookie() {
        return cookieJar;
      },
      set cookie(value: string) {
        cookiesSet.push(value);
        cookieJar = value;
      },
      head: {
        appendChild(node: AnalyticsScriptElement) {
          scripts.set(node.id, node);
          return node;
        },
      },
      getElementById(id: string) {
        return scripts.get(id) ?? null;
      },
      createElement() {
        const el: AnalyticsScriptElement = {
          id: '',
          async: false,
          src: '',
          onerror: null,
          remove() {
            scripts.delete(el.id);
          },
        };
        return el;
      },
    },
    localStorage: {
      getItem(key: string) {
        return storage.get(key) ?? null;
      },
      setItem(key: string, value: string) {
        storage.set(key, value);
      },
      removeItem(key: string) {
        storage.delete(key);
      },
    },
  };

  return { runtime, storage, scripts, cookiesSet };
}

function getCommands(runtime: AnalyticsRuntimeLike): unknown[][] {
  return (runtime.dataLayer ?? []).map((entry) => Array.from(entry as ArrayLike<unknown>));
}

beforeEach(() => {
  resetAnalyticsStateForTesting();
});

test('does not load GA4 script or push gtag calls when consent is unset or denied', () => {
  const { runtime, scripts } = createMockRuntime();
  assert.equal(readStoredConsent(runtime), 'unset');
  assert.equal(activateAnalyticsIfEligible('/', runtime), false);
  assert.equal(trackPageView('/', 'Home', '', runtime), false);
  assert.equal(trackBusinessEvent('service_view', { service_slug: 'ai-automation' }, '/services/ai-automation', runtime), false);
  assert.equal(scripts.size, 0);
  assert.equal(runtime.dataLayer, undefined);
  assert.equal(runtime[`ga-disable-${GA4_MEASUREMENT_ID}`], true);

  resetAnalyticsStateForTesting();
  const denied = createMockRuntime();
  writeStoredConsent('denied', denied.runtime);
  assert.equal(activateAnalyticsIfEligible('/', denied.runtime), false);
  assert.equal(trackPageView('/', 'Home', '', denied.runtime), false);
  assert.equal(denied.scripts.size, 0);
});

test('allows only the canonical production hostname', () => {
  assert.equal(isCanonicalProductionHost('algotech-website.pages.dev'), true);
  assert.equal(isCanonicalProductionHost('ALGOTECH-WEBSITE.PAGES.DEV'), true);
  assert.equal(isCanonicalProductionHost('localhost'), false);
  assert.equal(isCanonicalProductionHost('127.0.0.1'), false);
  assert.equal(isCanonicalProductionHost('preview-algotech-platform.algotech-website.pages.dev'), false);
  assert.equal(isCanonicalProductionHost('673d9b9b.algotech-website.pages.dev'), false);
  assert.equal(isCanonicalProductionHost('example.com'), false);

  const preview = createMockRuntime({ hostname: 'preview-algotech-platform.algotech-website.pages.dev' });
  writeStoredConsent('granted', preview.runtime);
  assert.equal(trackPageView('/', 'Home', '', preview.runtime), false);
  assert.equal(preview.scripts.size, 0);
});

test('allows only the 37 canonical public routes and blocks private/auth/payment/404 routes', () => {
  const allowed = [
    '/',
    '/about',
    '/services',
    '/services/website-development',
    '/services/ai-automation',
    '/solutions',
    '/products',
    '/products/ai-business-management-software',
    '/products/notsopedia',
    '/products/pdf-malware-analysis-toolkit',
    '/partners',
    '/industries',
    '/industries/education-and-training',
    '/insights',
    '/insights/ai-automate-business-operations',
    '/projects',
    '/technology',
    '/support',
    '/contact',
    '/quote',
    '/privacy-policy',
    '/terms',
    '/refund-policy',
    '/delivery-policy',
  ];
  for (const route of allowed) {
    assert.equal(isEligiblePublicAnalyticsRoute(route), true, `Expected allowed: ${route}`);
  }

  const blocked = [
    '/client/login',
    '/client/register',
    '/client/forgot-password',
    '/client/reset-password',
    '/client/dashboard',
    '/client/invoices',
    '/admin',
    '/admin/login',
    '/admin/dashboard',
    '/admin/payments',
    '/workspace',
    '/api/submit',
    '/api/payments/create-order',
    '/404',
    '/non-existent-route',
  ];
  for (const route of blocked) {
    assert.equal(isEligiblePublicAnalyticsRoute(route), false, `Expected blocked: ${route}`);
  }
});

test('configures Basic Consent Mode with ads/signals disabled and manual page views', () => {
  const { runtime, scripts } = createMockRuntime({ pathname: '/' });
  writeStoredConsent('granted', runtime);

  assert.equal(activateAnalyticsIfEligible('/', runtime), true);
  assert.equal(runtime[`ga-disable-${GA4_MEASUREMENT_ID}`], false);
  assert.equal(scripts.size, 1);
  assert.equal(scripts.get(GA4_SCRIPT_ID)?.src, GA4_SCRIPT_SRC);
  assert.equal(scripts.get(GA4_SCRIPT_ID)?.async, true);
  assert.equal(
    Object.prototype.toString.call(runtime.dataLayer?.[0]),
    '[object Arguments]',
    'dataLayer entries must be genuine Arguments objects for gtag.js compatibility',
  );

  // Calling trackPageView after activation must not duplicate consent update granted.
  assert.equal(trackPageView('/', 'Home', '', runtime), true);

  const commands = getCommands(runtime);
  const consentGrantedUpdates = commands.filter(
    (cmd) =>
      cmd[0] === 'consent' &&
      cmd[1] === 'update' &&
      (cmd[2] as Record<string, unknown>)?.analytics_storage === 'granted',
  );
  assert.equal(consentGrantedUpdates.length, 1);
  assert.deepEqual(commands[0], [
    'consent',
    'default',
    {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    },
  ]);
  assert.deepEqual(commands[1], [
    'consent',
    'update',
    {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    },
  ]);
  assert.deepEqual(commands[2], ['set', { send_page_view: false }]);
  assert.equal(commands[3]?.[0], 'js');
  assert.deepEqual(commands[4], [
    'config',
    GA4_MEASUREMENT_ID,
    {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      anonymize_ip: true,
      cookie_flags: 'SameSite=Lax;Secure',
    },
  ]);
});

test('deduplicates repeated page views for same path while tracking genuine SPA navigations', () => {
  const { runtime } = createMockRuntime();
  writeStoredConsent('granted', runtime);

  assert.equal(trackPageView('/services', 'Services', '', runtime), true);
  assert.equal(trackPageView('/services/', 'Services', '', runtime), false);
  assert.equal(trackPageView('/projects', 'Projects', '', runtime), true);
  assert.equal(trackPageView('/services', 'Services', '', runtime), true);

  const pageViews = getCommands(runtime).filter(
    (cmd) => cmd[0] === 'event' && cmd[1] === 'page_view',
  );
  assert.equal(pageViews.length, 3);
});

test('withdraws consent immediately, removes script, expires GA cookies, and blocks further events', () => {
  const { runtime, storage, scripts, cookiesSet } = createMockRuntime({
    cookie: '_ga=GA1.1.12345.67890; _ga_Y5QQELNQ26=GS1.1.123; theme=dark',
  });
  writeStoredConsent('granted', runtime);
  assert.equal(trackPageView('/', 'Home', '', runtime), true);
  assert.equal(scripts.size, 1);

  withdrawAnalyticsConsent(runtime);

  assert.equal(readStoredConsent(runtime), 'denied');
  assert.match(storage.get(CONSENT_STORAGE_KEY) ?? '', /"status":"denied"/);
  assert.equal(runtime[`ga-disable-${GA4_MEASUREMENT_ID}`], true);
  assert.equal(scripts.size, 0);
  assert.ok(cookiesSet.some((line) => line.startsWith('_ga=;')));
  assert.ok(cookiesSet.some((line) => line.startsWith('_ga_Y5QQELNQ26=;')));
  assert.equal(cookiesSet.some((line) => line.startsWith('theme=;')), false);

  assert.equal(trackPageView('/about', 'About', '', runtime), false);
  assert.equal(trackBusinessEvent('portfolio_view', {}, '/projects', runtime), false);
});

test('sanitizes URLs, referrers, titles, and event payloads against PII leakage', () => {
  assert.equal(
    sanitizeAnalyticsLocation('/quote?email=user@example.com&token=secret#top'),
    'https://algotech-website.pages.dev/quote',
  );
  assert.equal(
    sanitizeAnalyticsReferrer('https://algotech-website.pages.dev/client/dashboard?id=123', CANONICAL_ANALYTICS_HOST),
    '',
  );
  assert.equal(
    sanitizeAnalyticsReferrer('https://other.example/reset-password?token=abc', CANONICAL_ANALYTICS_HOST),
    '',
  );
  assert.equal(
    sanitizeAnalyticsReferrer('https://www.google.com/search?q=algotech', CANONICAL_ANALYTICS_HOST),
    'https://www.google.com/search',
  );
  assert.equal(
    sanitizePageTitle('Contact chetan@example.com   now'),
    'Contact [redacted] now',
  );

  const sanitized = sanitizeEventParams({
    form_type: 'quote',
    service_category: 'AI & Automation',
    currency: 'INR',
    fullName: 'Secret Person',
    email: 'secret@example.com',
    message: 'Confidential brief',
    password: 'hidden',
    payment_id: 'pay_12345',
    project_slug: '9876543210',
    contact_location: 'footer?x=1',
  });

  assert.deepEqual(sanitized, {
    form_type: 'quote',
    service_category: 'AI & Automation',
    currency: 'INR',
  });
});

test('tracks generate_lead safely and stays non-blocking when gtag throws', () => {
  const { runtime } = createMockRuntime({ pathname: '/quote' });
  writeStoredConsent('granted', runtime);

  assert.equal(
    trackBusinessEvent(
      'generate_lead',
      {
        form_type: 'quote',
        service_category: 'Web Application',
        currency: 'INR',
        email: 'must-not-leak@example.com',
        fullName: 'Must Not Leak',
      },
      '/quote',
      runtime,
    ),
    true,
  );

  const leadEvents = getCommands(runtime).filter(
    (cmd) => cmd[0] === 'event' && cmd[1] === 'generate_lead',
  );
  assert.equal(leadEvents.length, 1);
  assert.deepEqual(leadEvents[0]?.[2], {
    page_path: '/quote',
    form_type: 'quote',
    service_category: 'Web Application',
    currency: 'INR',
  });

  runtime.gtag = () => {
    throw new Error('simulated ad-blocker failure');
  };
  assert.equal(trackBusinessEvent('contact_start', { form_type: 'contact' }, '/contact', runtime), false);
});

test('tracks product_view and product_inquiry with bounded non-PII parameters', () => {
  const { runtime } = createMockRuntime({ pathname: '/products/ai-business-management-software' });
  writeStoredConsent('granted', runtime);

  assert.equal(
    trackBusinessEvent(
      'product_view',
      {
        product_slug: 'ai-business-management-software',
        product_stage: 'pre_revenue',
        email: 'blocked@example.com',
        raw_query: '?product=secret',
      },
      '/products/ai-business-management-software',
      runtime,
    ),
    true,
  );
  assert.equal(
    trackBusinessEvent(
      'product_inquiry',
      {
        product_slug: 'ai-business-management-software',
        product_stage: 'pre_revenue',
        cta_source: 'hero_primary',
        buyerName: 'Must Drop',
      },
      '/products/ai-business-management-software',
      runtime,
    ),
    true,
  );

  const events = getCommands(runtime).filter((cmd) => cmd[0] === 'event');
  assert.deepEqual(events[0], [
    'event',
    'product_view',
    {
      page_path: '/products/ai-business-management-software',
      product_slug: 'ai-business-management-software',
      product_stage: 'pre_revenue',
    },
  ]);
  assert.deepEqual(events[1], [
    'event',
    'product_inquiry',
    {
      page_path: '/products/ai-business-management-software',
      product_slug: 'ai-business-management-software',
      product_stage: 'pre_revenue',
      cta_source: 'hero_primary',
    },
  ]);
});
