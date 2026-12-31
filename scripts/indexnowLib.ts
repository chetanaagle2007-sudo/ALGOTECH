export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';
export const INDEXNOW_HOST = 'algotech-website.pages.dev';
export const INDEXNOW_KEY = '0a1b5616a995445fac90e8c6d83f7493';
export const INDEXNOW_KEY_LOCATION =
  'https://algotech-website.pages.dev/0a1b5616a995445fac90e8c6d83f7493.txt';
export const MAX_URLS_PER_BATCH = 10_000;

export interface IndexNowConfig {
  endpoint: string;
  host: string;
  key: string;
  keyLocation: string;
}

export interface IndexNowPayload {
  host: string;
  key: string;
  keyLocation: string;
  urlList: string[];
}

export interface SanitizedUrlsResult {
  validUrls: string[];
  rejectedUrls: string[];
}

export interface KeyVerificationResult {
  ok: boolean;
  status: number;
  attempts: number;
  reason?: string;
}

export interface IndexNowClassification {
  ok: boolean;
  retryable: boolean;
  code: string;
  message: string;
}

export interface IndexNowSubmissionResult {
  ok: boolean;
  outcome:
    | 'submitted'
    | 'dry_run'
    | 'skipped_no_urls'
    | 'blocked_environment'
    | 'key_verification_failed'
    | 'submission_failed';
  status?: number;
  code?: string;
  message: string;
  submittedCount: number;
  rejectedUrls: string[];
  urlList: string[];
  attempts: number;
  keyCheck?: KeyVerificationResult;
}

const DEFAULT_CONFIG: IndexNowConfig = {
  endpoint: INDEXNOW_ENDPOINT,
  host: INDEXNOW_HOST,
  key: INDEXNOW_KEY,
  keyLocation: INDEXNOW_KEY_LOCATION,
};

const EXCLUDED_EXACT_PATHS = new Set<string>([
  '/admin',
  '/client',
  '/workspace',
  '/api',
  '/404',
  '/auth',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/preview',
]);

const EXCLUDED_PREFIXES = [
  '/admin/',
  '/client/',
  '/workspace/',
  '/api/',
  '/auth/',
  '/preview/',
] as const;

const PAGE_FILE_TO_PATHS: Readonly<Record<string, readonly string[]>> = {
  'src/pages/HomePage.tsx': ['/'],
  'src/pages/AboutPage.tsx': ['/about'],
  'src/pages/ServicesPage.tsx': ['/services'],
  'src/pages/SolutionsPage.tsx': ['/solutions'],
  'src/data/solutions.ts': ['/solutions'],
  'src/pages/ProductsPage.tsx': ['/products'],
  'src/pages/PartnersPage.tsx': ['/partners'],
  'src/pages/IndustriesPage.tsx': ['/industries'],
  'src/pages/InsightsPage.tsx': ['/insights'],
  'src/pages/ProjectsPage.tsx': ['/', '/projects'],
  'src/data/projects.ts': ['/', '/projects'],
  'src/pages/TechnologyPage.tsx': ['/technology'],
  'src/data/technology.ts': ['/technology'],
  'src/pages/SupportPage.tsx': ['/support'],
  'src/pages/ContactPage.tsx': ['/contact'],
  'src/pages/QuotePage.tsx': ['/quote'],
  'src/pages/PrivacyPolicyPage.tsx': ['/privacy-policy'],
  'src/pages/TermsPage.tsx': ['/terms'],
  'src/pages/RefundPolicyPage.tsx': ['/refund-policy'],
  'src/pages/DeliveryPolicyPage.tsx': ['/delivery-policy'],
};

const LEGAL_POLICY_PATHS = [
  '/privacy-policy',
  '/terms',
  '/refund-policy',
  '/delivery-policy',
] as const;

const GLOBAL_PUBLIC_EXACT_FILES = new Set<string>([
  'index.html',
  'src/index.css',
  'src/data/site.ts',
  'src/data/publicRoutes.ts',
  'src/components/SeoHead.tsx',
  'src/components/layout/Navbar.tsx',
  'src/components/layout/Footer.tsx',
  'src/components/layout/PublicIntro.tsx',
  'public/social-preview.png',
  'public/favicon.svg',
]);

function normalizePath(pathname: string): string {
  const collapsed = pathname.replace(/\/{2,}/g, '/');
  if (collapsed.length > 1 && collapsed.endsWith('/')) {
    return collapsed.slice(0, -1);
  }
  return collapsed || '/';
}

function isExcludedPath(normalizedPath: string): boolean {
  const lower = normalizedPath.toLowerCase();
  if (EXCLUDED_EXACT_PATHS.has(lower)) return true;
  return EXCLUDED_PREFIXES.some((prefix) => lower.startsWith(prefix));
}

function normalizeRepoPath(filePath: string): string {
  return filePath.replace(/\\/g, '/').replace(/^\.\//, '');
}

function isIgnoredInternalFile(file: string): boolean {
  if (
    file.startsWith('functions/') ||
    file.startsWith('src/pages/admin/') ||
    file.startsWith('src/pages/client/') ||
    file.startsWith('src/components/portal/') ||
    file.startsWith('supabase/') ||
    file.startsWith('tests/') ||
    file.startsWith('docs/') ||
    file.startsWith('.github/') ||
    file.startsWith('scripts/') ||
    file.endsWith('.md')
  ) {
    return true;
  }
  if (
    file === `public/${INDEXNOW_KEY}.txt` ||
    file === 'public/llms.txt' ||
    file === 'public/robots.txt' ||
    file === 'public/_headers' ||
    /^public\/google[a-f0-9]+\.html$/i.test(file)
  ) {
    return true;
  }
  return false;
}

export function parseSitemapUrls(xml: string): string[] {
  const urls: string[] = [];
  const regex = /<loc>\s*([^<\s]+)\s*<\/loc>/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(xml)) !== null) {
    urls.push(match[1]);
  }
  return urls;
}

export function isAllowedPublicUrl(
  rawUrl: string,
  allowedHost: string = INDEXNOW_HOST,
): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    if (parsed.hostname.toLowerCase() !== allowedHost.toLowerCase()) return false;
    if (parsed.port !== '') return false;
    if (parsed.search !== '' || parsed.hash !== '') return false;
    const normalized = normalizePath(parsed.pathname);
    return !isExcludedPath(normalized);
  } catch {
    return false;
  }
}

export function sanitizePublicUrls(
  urls: readonly string[],
  allowedHost: string = INDEXNOW_HOST,
): SanitizedUrlsResult {
  const validUrls: string[] = [];
  const rejectedUrls: string[] = [];
  const seen = new Set<string>();

  for (const raw of urls) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    if (!isAllowedPublicUrl(trimmed, allowedHost)) {
      rejectedUrls.push(trimmed);
      continue;
    }
    const parsed = new URL(trimmed);
    const normalizedUrl = `${parsed.protocol}//${parsed.hostname.toLowerCase()}${normalizePath(parsed.pathname)}`;
    if (!seen.has(normalizedUrl)) {
      seen.add(normalizedUrl);
      validUrls.push(normalizedUrl);
    }
  }

  return { validUrls, rejectedUrls };
}

export function mapChangedFilesToPublicUrls(
  changedFiles: readonly string[],
  canonicalSitemapUrls: readonly string[],
  removedUrls: readonly string[] = [],
  allowedHost: string = INDEXNOW_HOST,
): string[] {
  const { validUrls: canonicalUrls } = sanitizePublicUrls(canonicalSitemapUrls, allowedHost);
  const canonicalSet = new Set(canonicalUrls);
  const origin = `https://${allowedHost.toLowerCase()}`;
  const selected = new Set<string>();

  const addPath = (pathname: string) => {
    const candidate = `${origin}${normalizePath(pathname)}`;
    if (canonicalSet.has(candidate)) {
      selected.add(candidate);
    }
  };

  for (const rawFile of changedFiles) {
    const file = normalizeRepoPath(rawFile.trim());
    if (!file || isIgnoredInternalFile(file)) continue;

    if (GLOBAL_PUBLIC_EXACT_FILES.has(file) || file.startsWith('src/components/ui/')) {
      for (const url of canonicalUrls) selected.add(url);
      break;
    }

    const mappedPaths = PAGE_FILE_TO_PATHS[file];
    if (mappedPaths) {
      for (const p of mappedPaths) addPath(p);
      continue;
    }

    if (file === 'src/pages/ServiceDetailPage.tsx') {
      for (const url of canonicalUrls) {
        if (new URL(url).pathname.startsWith('/services/')) selected.add(url);
      }
      continue;
    }

    if (file === 'src/data/services.ts') {
      addPath('/');
      addPath('/services');
      addPath('/quote');
      for (const url of canonicalUrls) {
        if (new URL(url).pathname.startsWith('/services/')) selected.add(url);
      }
      continue;
    }

    if (file === 'src/pages/ProductDetailPage.tsx' || file === 'src/data/products.ts') {
      addPath('/products');
      for (const url of canonicalUrls) {
        if (new URL(url).pathname.startsWith('/products/')) selected.add(url);
      }
      continue;
    }

    if (file === 'src/pages/IndustryDetailPage.tsx' || file === 'src/data/industries.ts') {
      addPath('/industries');
      for (const url of canonicalUrls) {
        if (new URL(url).pathname.startsWith('/industries/')) selected.add(url);
      }
      continue;
    }

    if (file === 'src/pages/ArticleDetailPage.tsx' || file === 'src/data/articles.ts') {
      addPath('/insights');
      for (const url of canonicalUrls) {
        if (new URL(url).pathname.startsWith('/insights/')) selected.add(url);
      }
      continue;
    }

    if (file.startsWith('src/components/forms/')) {
      addPath('/contact');
      addPath('/quote');
      continue;
    }

    if (file === 'src/components/layout/LegalPolicyPage.tsx') {
      for (const p of LEGAL_POLICY_PATHS) addPath(p);
      continue;
    }

    if (file.startsWith('public/images/projects/')) {
      addPath('/');
      addPath('/projects');
      continue;
    }
  }

  if (removedUrls.length > 0) {
    const { validUrls: validRemoved } = sanitizePublicUrls(removedUrls, allowedHost);
    for (const url of validRemoved) {
      selected.add(url);
    }
  }

  return sanitizePublicUrls([...selected], allowedHost).validUrls;
}

export function isProductionSubmissionAllowed(
  env: Record<string, string | undefined>,
): { allowed: boolean; reason?: string } {
  if (env.NODE_ENV === 'test') {
    return { allowed: false, reason: 'Blocked during test execution (NODE_ENV=test).' };
  }
  if (env.CF_PAGES_BRANCH && env.CF_PAGES_BRANCH !== 'main') {
    return {
      allowed: false,
      reason: `Blocked for non-production Cloudflare Pages branch (${env.CF_PAGES_BRANCH}).`,
    };
  }
  if (env.GITHUB_EVENT_NAME === 'pull_request' || env.GITHUB_EVENT_NAME === 'pull_request_target') {
    return {
      allowed: false,
      reason: `Blocked for pull request event (${env.GITHUB_EVENT_NAME}).`,
    };
  }
  if (env.GITHUB_REF && env.GITHUB_REF !== 'refs/heads/main') {
    return {
      allowed: false,
      reason: `Blocked for non-main GitHub ref (${env.GITHUB_REF}).`,
    };
  }
  return { allowed: true };
}

export function buildIndexNowPayload(
  urls: readonly string[],
  config: Partial<IndexNowConfig> = {},
): IndexNowPayload {
  const host = config.host ?? DEFAULT_CONFIG.host;
  const key = config.key ?? DEFAULT_CONFIG.key;
  const keyLocation = config.keyLocation ?? DEFAULT_CONFIG.keyLocation;
  const { validUrls } = sanitizePublicUrls(urls, host);
  return {
    host,
    key,
    keyLocation,
    urlList: validUrls.slice(0, MAX_URLS_PER_BATCH),
  };
}

export function classifyIndexNowResponse(status: number): IndexNowClassification {
  if (status === 200) {
    return {
      ok: true,
      retryable: false,
      code: 'OK',
      message: 'URLs submitted successfully to IndexNow.',
    };
  }
  if (status === 202) {
    return {
      ok: true,
      retryable: false,
      code: 'ACCEPTED',
      message: 'URLs accepted by IndexNow; key validation pending.',
    };
  }
  if (status === 400) {
    return {
      ok: false,
      retryable: false,
      code: 'BAD_REQUEST',
      message: 'Invalid IndexNow request format.',
    };
  }
  if (status === 403) {
    return {
      ok: false,
      retryable: false,
      code: 'FORBIDDEN',
      message: 'IndexNow key is invalid or key file was not found/matched.',
    };
  }
  if (status === 422) {
    return {
      ok: false,
      retryable: false,
      code: 'UNPROCESSABLE_ENTITY',
      message: 'Submitted URLs do not belong to the host or key does not match schema.',
    };
  }
  if (status === 429) {
    return {
      ok: false,
      retryable: true,
      code: 'RATE_LIMITED',
      message: 'Too many IndexNow requests; respect Retry-After backoff.',
    };
  }
  if (status >= 500 && status <= 599) {
    return {
      ok: false,
      retryable: true,
      code: `SERVER_ERROR_${status}`,
      message: `IndexNow endpoint returned transient server error HTTP ${status}.`,
    };
  }
  return {
    ok: false,
    retryable: false,
    code: `HTTP_${status}`,
    message: `Unexpected IndexNow response status HTTP ${status}.`,
  };
}

function parseRetryAfterMs(headerValue: string | null, fallbackMs: number, capMs: number): number {
  if (!headerValue) return Math.min(fallbackMs, capMs);
  const seconds = Number(headerValue.trim());
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(Math.round(seconds * 1000), capMs);
  }
  const dateMs = Date.parse(headerValue);
  if (Number.isFinite(dateMs)) {
    const delta = Math.max(0, dateMs - Date.now());
    return Math.min(delta, capMs);
  }
  return Math.min(fallbackMs, capMs);
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function verifyLiveKeyFile(options: {
  keyLocation?: string;
  expectedKey?: string;
  fetchImpl?: typeof fetch;
  retries?: number;
  retryDelayMs?: number;
  sleepImpl?: (ms: number) => Promise<void>;
} = {}): Promise<KeyVerificationResult> {
  const keyLocation = options.keyLocation ?? INDEXNOW_KEY_LOCATION;
  const expectedKey = options.expectedKey ?? INDEXNOW_KEY;
  const fetchImpl = options.fetchImpl ?? fetch;
  const retries = options.retries ?? 3;
  const retryDelayMs = options.retryDelayMs ?? 2000;
  const sleepImpl = options.sleepImpl ?? defaultSleep;

  let lastStatus = 0;
  let lastReason = 'Key file check did not run.';

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const response = await fetchImpl(keyLocation, {
        method: 'GET',
        redirect: 'manual',
        headers: { 'Cache-Control': 'no-cache' },
      });
      lastStatus = response.status;

      if (response.status >= 300 && response.status < 400) {
        return {
          ok: false,
          status: response.status,
          attempts: attempt,
          reason: `Key file returned redirect HTTP ${response.status}; IndexNow requires direct HTTP 200.`,
        };
      }

      if (response.status === 200) {
        const body = await response.text();
        if (body === expectedKey) {
          return { ok: true, status: 200, attempts: attempt };
        }
        return {
          ok: false,
          status: 200,
          attempts: attempt,
          reason: `Key file content mismatch (received ${body.length} bytes, expected ${expectedKey.length} bytes).`,
        };
      }

      lastReason = `Key file returned HTTP ${response.status}.`;
      if (response.status !== 404 && response.status < 500) {
        return { ok: false, status: response.status, attempts: attempt, reason: lastReason };
      }
    } catch (error) {
      lastStatus = 0;
      lastReason = error instanceof Error ? error.message : 'Network error verifying key file.';
    }

    if (attempt < retries) {
      await sleepImpl(retryDelayMs * attempt);
    }
  }

  return { ok: false, status: lastStatus, attempts: retries, reason: lastReason };
}

export async function submitIndexNow(options: {
  urls: readonly string[];
  config?: Partial<IndexNowConfig>;
  dryRun?: boolean;
  verifyKey?: boolean;
  fetchImpl?: typeof fetch;
  env?: Record<string, string | undefined>;
  maxRateLimitWaitMs?: number;
  sleepImpl?: (ms: number) => Promise<void>;
  keyRetries?: number;
  keyRetryDelayMs?: number;
}): Promise<IndexNowSubmissionResult> {
  const config: IndexNowConfig = {
    endpoint: options.config?.endpoint ?? DEFAULT_CONFIG.endpoint,
    host: options.config?.host ?? DEFAULT_CONFIG.host,
    key: options.config?.key ?? DEFAULT_CONFIG.key,
    keyLocation: options.config?.keyLocation ?? DEFAULT_CONFIG.keyLocation,
  };
  const dryRun = options.dryRun ?? false;
  const env = options.env ?? process.env;
  const fetchImpl = options.fetchImpl ?? fetch;
  const sleepImpl = options.sleepImpl ?? defaultSleep;
  const maxRateLimitWaitMs = options.maxRateLimitWaitMs ?? 30_000;

  const { validUrls, rejectedUrls } = sanitizePublicUrls(options.urls, config.host);
  const cappedUrls = validUrls.slice(0, MAX_URLS_PER_BATCH);

  if (!dryRun) {
    const envCheck = isProductionSubmissionAllowed(env);
    if (!envCheck.allowed) {
      return {
        ok: false,
        outcome: 'blocked_environment',
        code: 'BLOCKED_ENV',
        message: envCheck.reason ?? 'Submission blocked in this environment.',
        submittedCount: 0,
        rejectedUrls,
        urlList: cappedUrls,
        attempts: 0,
      };
    }
  }

  if (cappedUrls.length === 0) {
    return {
      ok: true,
      outcome: 'skipped_no_urls',
      code: 'NO_URLS',
      message: 'No valid canonical public URLs to submit; skipping IndexNow call.',
      submittedCount: 0,
      rejectedUrls,
      urlList: [],
      attempts: 0,
    };
  }

  if (dryRun) {
    return {
      ok: true,
      outcome: 'dry_run',
      code: 'DRY_RUN',
      message: `Dry run complete: ${cappedUrls.length} canonical URL(s) prepared (${rejectedUrls.length} rejected).`,
      submittedCount: 0,
      rejectedUrls,
      urlList: cappedUrls,
      attempts: 0,
    };
  }

  let keyCheck: KeyVerificationResult | undefined;
  if (options.verifyKey !== false) {
    keyCheck = await verifyLiveKeyFile({
      keyLocation: config.keyLocation,
      expectedKey: config.key,
      fetchImpl,
      retries: options.keyRetries ?? 3,
      retryDelayMs: options.keyRetryDelayMs ?? 2000,
      sleepImpl,
    });
    if (!keyCheck.ok) {
      return {
        ok: false,
        outcome: 'key_verification_failed',
        status: keyCheck.status,
        code: 'KEY_VERIFICATION_FAILED',
        message: keyCheck.reason ?? 'Live IndexNow key file verification failed.',
        submittedCount: 0,
        rejectedUrls,
        urlList: cappedUrls,
        attempts: 0,
        keyCheck,
      };
    }
  }

  const payload = buildIndexNowPayload(cappedUrls, config);
  const bodyJson = JSON.stringify(payload);
  let lastStatus = 0;
  let lastClassification = classifyIndexNowResponse(0);
  let attempts = 0;

  for (let attempt = 1; attempt <= 2; attempt++) {
    attempts = attempt;
    try {
      const response = await fetchImpl(config.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
        },
        body: bodyJson,
      });
      lastStatus = response.status;
      lastClassification = classifyIndexNowResponse(response.status);

      if (lastClassification.ok) {
        return {
          ok: true,
          outcome: 'submitted',
          status: lastStatus,
          code: lastClassification.code,
          message: lastClassification.message,
          submittedCount: payload.urlList.length,
          rejectedUrls,
          urlList: payload.urlList,
          attempts,
          keyCheck,
        };
      }

      if (response.status === 429 && attempt === 1) {
        const waitMs = parseRetryAfterMs(
          response.headers.get('retry-after'),
          2000,
          maxRateLimitWaitMs,
        );
        await sleepImpl(waitMs);
        continue;
      }

      break;
    } catch (error) {
      lastStatus = 0;
      lastClassification = {
        ok: false,
        retryable: false,
        code: 'NETWORK_ERROR',
        message: error instanceof Error ? error.message : 'Network error submitting to IndexNow.',
      };
      break;
    }
  }

  return {
    ok: false,
    outcome: 'submission_failed',
    status: lastStatus,
    code: lastClassification.code,
    message: lastClassification.message,
    submittedCount: 0,
    rejectedUrls,
    urlList: payload.urlList,
    attempts,
    keyCheck,
  };
}
