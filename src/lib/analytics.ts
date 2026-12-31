import { SERVICES } from '../data/services.ts';
import { PUBLISHED_INDUSTRIES } from '../data/industries.ts';
import { PUBLISHED_ARTICLES } from '../data/articles.ts';
import { PUBLISHED_PRODUCTS } from '../data/products.ts';

export const GA4_MEASUREMENT_ID = 'G-Y5QQELNQ26';
export const CANONICAL_ANALYTICS_HOST = 'algotech-website.pages.dev';
export const CONSENT_STORAGE_KEY = 'algotech_analytics_consent_v1';
export const GA4_SCRIPT_ID = 'algotech-ga4-script';
export const GA4_SCRIPT_SRC = `https://www.googletagmanager.com/gtag/js?id=${GA4_MEASUREMENT_ID}`;

export type ConsentStatus = 'unset' | 'granted' | 'denied';

export type BusinessEventName =
  | 'service_view'
  | 'portfolio_view'
  | 'product_view'
  | 'product_inquiry'
  | 'quote_start'
  | 'contact_start'
  | 'generate_lead'
  | 'email_contact_click'
  | 'project_demo_click';

export interface StoredConsentRecord {
  status: 'granted' | 'denied';
  updatedAt: string;
  version: 1;
}

export interface AnalyticsScriptElement {
  id: string;
  async: boolean;
  src: string;
  onerror: (() => void) | null;
  remove?: () => void;
}

export interface AnalyticsStorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem?: (key: string) => void;
}

export interface AnalyticsDocumentLike {
  title: string;
  referrer: string;
  cookie: string;
  head?: {
    appendChild: (node: AnalyticsScriptElement) => unknown;
  };
  getElementById?: (id: string) => AnalyticsScriptElement | null;
  createElement?: (tagName: 'script') => AnalyticsScriptElement;
}

export interface AnalyticsRuntimeLike {
  location?: {
    hostname: string;
    pathname: string;
  };
  document?: AnalyticsDocumentLike;
  localStorage?: AnalyticsStorageLike;
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  [key: string]: unknown;
}

const GA_DISABLE_KEY = `ga-disable-${GA4_MEASUREMENT_ID}`;

const ELIGIBLE_STATIC_PATHS = [
  '/',
  '/about',
  '/services',
  '/solutions',
  '/products',
  '/partners',
  '/industries',
  '/insights',
  '/projects',
  '/technology',
  '/support',
  '/contact',
  '/quote',
  '/privacy-policy',
  '/terms',
  '/refund-policy',
  '/delivery-policy',
] as const;

export const ELIGIBLE_PUBLIC_ANALYTICS_PATHS: ReadonlySet<string> = new Set<string>([
  ...ELIGIBLE_STATIC_PATHS,
  ...SERVICES.map(({ slug }) => `/services/${slug}`),
  ...PUBLISHED_PRODUCTS.map(({ slug }) => `/products/${slug}`),
  ...PUBLISHED_INDUSTRIES.map(({ slug }) => `/industries/${slug}`),
  ...PUBLISHED_ARTICLES.map(({ slug }) => `/insights/${slug}`),
]);

const ALLOWED_EVENT_PARAM_KEYS: ReadonlySet<string> = new Set<string>([
  'page_path',
  'page_location',
  'page_title',
  'page_referrer',
  'service_slug',
  'service_group',
  'service_category',
  'project_slug',
  'project_category',
  'product_slug',
  'product_stage',
  'cta_source',
  'link_type',
  'form_type',
  'lead_source',
  'currency',
  'contact_location',
]);

const EXCLUDED_REFERRER_PATTERN =
  /\/(?:client|admin|workspace|auth|api|reset-password|forgot-password)\b|token|email|@/i;
const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const LONG_DIGITS_PATTERN = /\d{8,}/;

let activeRuntimeOverride: AnalyticsRuntimeLike | null = null;
let defaultConsentInitialized = false;
let lastConsentSent: 'granted' | 'denied' | null = null;
let gaConfigured = false;
let scriptInjected = false;
let lastTrackedPagePath: string | null = null;
let inMemoryConsent: ConsentStatus | null = null;

function getRuntime(explicit?: AnalyticsRuntimeLike): AnalyticsRuntimeLike | null {
  if (explicit) return explicit;
  if (activeRuntimeOverride) return activeRuntimeOverride;
  const candidate = globalThis as unknown as AnalyticsRuntimeLike;
  if (typeof candidate === 'object' && candidate !== null && candidate.location && candidate.document) {
    return candidate;
  }
  return null;
}

export function setAnalyticsRuntimeForTesting(runtime: AnalyticsRuntimeLike | null): void {
  activeRuntimeOverride = runtime;
}

export function resetAnalyticsStateForTesting(): void {
  defaultConsentInitialized = false;
  lastConsentSent = null;
  gaConfigured = false;
  scriptInjected = false;
  lastTrackedPagePath = null;
  inMemoryConsent = null;
  activeRuntimeOverride = null;
}

function normalizeRoutePath(pathname: string): string {
  const withoutQueryOrHash = pathname.split('?')[0]?.split('#')[0] ?? '';
  const withLeadingSlash = withoutQueryOrHash.startsWith('/')
    ? withoutQueryOrHash
    : `/${withoutQueryOrHash}`;
  const collapsed = withLeadingSlash.replace(/\/{2,}/g, '/').toLowerCase();
  if (collapsed.length > 1 && collapsed.endsWith('/')) {
    return collapsed.slice(0, -1);
  }
  return collapsed || '/';
}

export function isCanonicalProductionHost(hostname: string): boolean {
  return hostname.trim().toLowerCase() === CANONICAL_ANALYTICS_HOST;
}

export function isEligiblePublicAnalyticsRoute(pathname: string): boolean {
  if (typeof pathname !== 'string' || !pathname) return false;
  const normalized = normalizeRoutePath(pathname);
  return ELIGIBLE_PUBLIC_ANALYTICS_PATHS.has(normalized);
}

export function sanitizeAnalyticsPath(pathname: string): string | null {
  if (!isEligiblePublicAnalyticsRoute(pathname)) return null;
  return normalizeRoutePath(pathname);
}

export function sanitizeAnalyticsLocation(pathname: string): string | null {
  const safePath = sanitizeAnalyticsPath(pathname);
  if (!safePath) return null;
  return `https://${CANONICAL_ANALYTICS_HOST}${safePath}`;
}

export function sanitizeAnalyticsReferrer(
  referrer: string,
  currentHost: string = CANONICAL_ANALYTICS_HOST,
): string {
  if (typeof referrer !== 'string' || !referrer.trim()) return '';
  try {
    const parsed = new URL(referrer.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    if (parsed.hostname.toLowerCase() === currentHost.toLowerCase()) return '';
    const candidate = `${parsed.origin}${normalizeRoutePath(parsed.pathname)}`;
    if (EXCLUDED_REFERRER_PATTERN.test(referrer) || EXCLUDED_REFERRER_PATTERN.test(candidate)) {
      return '';
    }
    return candidate;
  } catch {
    return '';
  }
}

export function sanitizePageTitle(title: string): string {
  if (typeof title !== 'string') return 'ALGOTECH';
  const cleaned = title
    .replace(EMAIL_PATTERN, '[redacted]')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return 'ALGOTECH';
  return cleaned.slice(0, 100);
}

export function sanitizeEventParams(
  params: Record<string, unknown> = {},
): Record<string, string | number | boolean> {
  const safe: Record<string, string | number | boolean> = {};

  for (const [key, value] of Object.entries(params)) {
    if (!ALLOWED_EVENT_PARAM_KEYS.has(key)) continue;

    if (typeof value === 'boolean') {
      safe[key] = value;
      continue;
    }

    if (typeof value === 'number') {
      if (Number.isFinite(value)) safe[key] = value;
      continue;
    }

    if (typeof value !== 'string') continue;
    const trimmed = value.trim();
    if (!trimmed) continue;

    if (key === 'page_path') {
      const safePath = sanitizeAnalyticsPath(trimmed);
      if (safePath) safe[key] = safePath;
      continue;
    }

    if (key === 'page_location') {
      try {
        const parsed = new URL(trimmed);
        if (isCanonicalProductionHost(parsed.hostname)) {
          const safeLocation = sanitizeAnalyticsLocation(parsed.pathname);
          if (safeLocation) safe[key] = safeLocation;
        }
      } catch {
        // Drop malformed location values.
      }
      continue;
    }

    if (key === 'page_referrer') {
      const safeRef = sanitizeAnalyticsReferrer(trimmed);
      if (safeRef) safe[key] = safeRef;
      continue;
    }

    if (key === 'page_title') {
      safe[key] = sanitizePageTitle(trimmed);
      continue;
    }

    if (
      trimmed.includes('@') ||
      trimmed.includes('?') ||
      trimmed.includes('#') ||
      LONG_DIGITS_PATTERN.test(trimmed)
    ) {
      continue;
    }

    safe[key] = trimmed.slice(0, 80);
  }

  return safe;
}

export function readStoredConsent(runtimeOverride?: AnalyticsRuntimeLike): ConsentStatus {
  const runtime = getRuntime(runtimeOverride);
  if (!runtime?.localStorage) {
    return inMemoryConsent ?? 'unset';
  }
  try {
    const raw = runtime.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return 'unset';
    const parsed = JSON.parse(raw) as Partial<StoredConsentRecord>;
    if (parsed && parsed.version === 1 && (parsed.status === 'granted' || parsed.status === 'denied')) {
      inMemoryConsent = parsed.status;
      return parsed.status;
    }
    return 'unset';
  } catch {
    return 'unset';
  }
}

export function writeStoredConsent(
  status: 'granted' | 'denied',
  runtimeOverride?: AnalyticsRuntimeLike,
): void {
  inMemoryConsent = status;
  const runtime = getRuntime(runtimeOverride);
  if (!runtime?.localStorage) return;
  try {
    const record: StoredConsentRecord = {
      status,
      updatedAt: new Date().toISOString(),
      version: 1,
    };
    runtime.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Storage quota or privacy mode must never break the application.
  }
}

function expireGaCookies(doc: AnalyticsDocumentLike | undefined, hostname: string): void {
  if (!doc) return;
  try {
    const cookieStr = doc.cookie || '';
    if (!cookieStr) return;
    const names = cookieStr
      .split(';')
      .map((part) => part.split('=')[0]?.trim() ?? '')
      .filter((name) => name === '_ga' || name.startsWith('_ga_'));
    const expires = 'Thu, 01 Jan 1970 00:00:00 GMT';
    for (const name of names) {
      doc.cookie = `${name}=; expires=${expires}; path=/; SameSite=Lax; Secure`;
      if (hostname) {
        doc.cookie = `${name}=; expires=${expires}; path=/; domain=${hostname}; SameSite=Lax; Secure`;
      }
    }
  } catch {
    // Ignore cookie access errors.
  }
}

function ensureGtag(runtime: AnalyticsRuntimeLike): (...args: unknown[]) => void {
  if (!Array.isArray(runtime.dataLayer)) {
    runtime.dataLayer = [];
  }
  if (typeof runtime.gtag !== 'function') {
    const layer = runtime.dataLayer;
    runtime.gtag = function gtag() {
      // gtag.js requires genuine [object Arguments] entries in dataLayer (plain Arrays are ignored).
      // eslint-disable-next-line prefer-rest-params
      layer.push(arguments);
    };
  }
  return runtime.gtag;
}

export function activateAnalyticsIfEligible(
  pathname: string,
  runtimeOverride?: AnalyticsRuntimeLike,
): boolean {
  const runtime = getRuntime(runtimeOverride);
  if (!runtime?.location || !runtime.document) return false;
  if (readStoredConsent(runtime) !== 'granted') {
    runtime[GA_DISABLE_KEY] = true;
    return false;
  }
  if (!isCanonicalProductionHost(runtime.location.hostname)) return false;
  if (!isEligiblePublicAnalyticsRoute(pathname)) return false;

  try {
    runtime[GA_DISABLE_KEY] = false;
    const gtag = ensureGtag(runtime);

    if (!defaultConsentInitialized) {
      gtag('consent', 'default', {
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      });
      defaultConsentInitialized = true;
    }

    if (lastConsentSent !== 'granted') {
      gtag('consent', 'update', {
        analytics_storage: 'granted',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      });
      lastConsentSent = 'granted';
    }

    if (!gaConfigured) {
      // Must be set before gtag('js', ...) so gtag.js does not emit an automatic za208 initial page_view.
      gtag('set', { send_page_view: false });
      gtag('js', new Date());
      gtag('config', GA4_MEASUREMENT_ID, {
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        anonymize_ip: true,
        cookie_flags: 'SameSite=Lax;Secure',
      });
      gaConfigured = true;
    }

    const doc = runtime.document;
    if (!scriptInjected && doc.head && typeof doc.createElement === 'function') {
      const existing = typeof doc.getElementById === 'function' ? doc.getElementById(GA4_SCRIPT_ID) : null;
      if (!existing) {
        const script = doc.createElement('script');
        script.id = GA4_SCRIPT_ID;
        script.async = true;
        script.src = GA4_SCRIPT_SRC;
        script.onerror = () => {
          scriptInjected = false;
        };
        doc.head.appendChild(script);
      }
      scriptInjected = true;
    }

    return true;
  } catch {
    return false;
  }
}

export function enforceDisabledWhenNotGranted(runtimeOverride?: AnalyticsRuntimeLike): void {
  const runtime = getRuntime(runtimeOverride);
  if (!runtime) return;
  if (readStoredConsent(runtime) !== 'granted') {
    runtime[GA_DISABLE_KEY] = true;
  }
}

export function withdrawAnalyticsConsent(runtimeOverride?: AnalyticsRuntimeLike): void {
  writeStoredConsent('denied', runtimeOverride);
  lastTrackedPagePath = null;
  lastConsentSent = 'denied';
  gaConfigured = false;
  scriptInjected = false;

  const runtime = getRuntime(runtimeOverride);
  if (!runtime) return;

  try {
    runtime[GA_DISABLE_KEY] = true;
    if (typeof runtime.gtag === 'function') {
      runtime.gtag('consent', 'update', {
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      });
    }
    const existingScript =
      runtime.document && typeof runtime.document.getElementById === 'function'
        ? runtime.document.getElementById(GA4_SCRIPT_ID)
        : null;
    if (existingScript && typeof existingScript.remove === 'function') {
      existingScript.remove();
    }
    expireGaCookies(runtime.document, runtime.location?.hostname ?? '');
  } catch {
    // Withdrawal must never throw into UI handlers.
  }
}

export function trackPageView(
  pathname: string,
  title?: string,
  referrer?: string,
  runtimeOverride?: AnalyticsRuntimeLike,
): boolean {
  const safePath = sanitizeAnalyticsPath(pathname);
  if (!safePath) return false;

  const runtime = getRuntime(runtimeOverride);
  if (!runtime?.location || !runtime.document) return false;
  if (readStoredConsent(runtime) !== 'granted') return false;
  if (!isCanonicalProductionHost(runtime.location.hostname)) return false;

  if (lastTrackedPagePath === safePath) {
    return false;
  }

  const activated = activateAnalyticsIfEligible(safePath, runtime);
  if (!activated || typeof runtime.gtag !== 'function') return false;

  try {
    const pageParams = sanitizeEventParams({
      page_path: safePath,
      page_location: sanitizeAnalyticsLocation(safePath) ?? '',
      page_title: sanitizePageTitle(title ?? runtime.document.title),
      page_referrer: sanitizeAnalyticsReferrer(
        referrer ?? runtime.document.referrer,
        runtime.location.hostname,
      ),
    });
    runtime.gtag('event', 'page_view', pageParams);
    lastTrackedPagePath = safePath;
    return true;
  } catch {
    return false;
  }
}

export function trackBusinessEvent(
  eventName: BusinessEventName,
  params: Record<string, unknown> = {},
  pathname?: string,
  runtimeOverride?: AnalyticsRuntimeLike,
): boolean {
  const runtime = getRuntime(runtimeOverride);
  if (!runtime?.location || !runtime.document) return false;
  if (readStoredConsent(runtime) !== 'granted') return false;
  if (!isCanonicalProductionHost(runtime.location.hostname)) return false;

  const currentPath = pathname ?? runtime.location.pathname;
  const safePath = sanitizeAnalyticsPath(currentPath);
  if (!safePath) return false;

  const activated = activateAnalyticsIfEligible(safePath, runtime);
  if (!activated || typeof runtime.gtag !== 'function') return false;

  try {
    const safeParams = sanitizeEventParams({
      page_path: safePath,
      ...params,
    });
    runtime.gtag('event', eventName, safeParams);
    return true;
  } catch {
    return false;
  }
}
