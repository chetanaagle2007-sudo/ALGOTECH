import { buildContactEmail, buildQuoteEmail, stripHeaderBreaks, type RenderedEmail } from './emailTemplates.ts';

/**
 * Cloudflare Pages Function for secure Contact & Quote form delivery.
 * Credentials are read exclusively from server-side environment variables.
 * Never returns a fake success response when delivery credentials are missing.
 */

export interface Env {
  RESEND_API_KEY?: string;
  CONTACT_RECIPIENT_EMAIL?: string;
  CONTACT_SENDER_EMAIL?: string;
  CONTACT_WEBHOOK_URL?: string;
  CONTACT_WEBHOOK_SECRET?: string;
}

interface SubmissionBody {
  formType?: unknown;
  fullName?: unknown;
  email?: unknown;
  companyName?: unknown;
  country?: unknown;
  subject?: unknown;
  message?: unknown;
  serviceRequired?: unknown;
  projectTitle?: unknown;
  projectDescription?: unknown;
  currency?: unknown;
  estimatedBudget?: unknown;
  expectedTimeline?: unknown;
  additionalRequirements?: unknown;
  websiteHp?: unknown;
  elapsedMs?: unknown;
}

export type ResendErrorClassification =
  | 'auth_error'
  | 'invalid_sender'
  | 'invalid_recipient'
  | 'rate_limit'
  | 'validation_error'
  | 'provider_error'
  | 'timeout'
  | 'network_error';

interface ClassifiedResendFailure {
  classification: ResendErrorClassification;
  httpStatus: number;
  code: string;
  userMessage: string;
  providerErrorType: string;
  providerMessage?: string;
  providerContentType?: string;
  providerBodyLength?: number;
}

const EMAIL_PATTERN = /^[^\s@,;<>()[\]\\]+@[^\s@,;<>()[\]\\]+\.[^\s@,;<>()[\]\\]{2,}$/;
const ALLOWED_CURRENCIES = new Set(['INR', 'USD', 'EUR', 'GBP']);
const ALLOWED_SERVICES = new Set([
  'Website Development',
  'Web Application',
  'Mobile Application',
  'Custom Software',
  'AI & Automation',
  'E-commerce',
  'UI/UX Design',
  'Cloud Solutions',
  'Other',
]);

const MAX_BODY_BYTES = 32768;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 5;
const rateBuckets = new Map<string, number[]>();

function generateCorrelationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function stripWrappingQuotes(value: string | undefined): string {
  if (!value) return '';
  const trimmed = value.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function logDiagnostic(
  level: 'info' | 'error',
  details: {
    correlationId: string;
    event: string;
    formType?: string;
    classification?: string;
    providerStatus?: number;
    providerErrorType?: string;
    providerMessage?: string;
    providerContentType?: string;
    providerBodyLength?: number;
  },
): void {
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    ...details,
  });
  if (level === 'error') {
    console.error(line);
  } else {
    console.info(line);
  }
}

function isRateLimited(ip: string, nowMs: number): boolean {
  if (rateBuckets.size > 1000) {
    for (const [key, timestamps] of rateBuckets.entries()) {
      const fresh = timestamps.filter((ts) => nowMs - ts < RATE_WINDOW_MS);
      if (fresh.length === 0) {
        rateBuckets.delete(key);
      } else {
        rateBuckets.set(key, fresh);
      }
    }
  }

  const existing = rateBuckets.get(ip) ?? [];
  const recent = existing.filter((ts) => nowMs - ts < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX_REQUESTS) {
    rateBuckets.set(ip, recent);
    return true;
  }
  recent.push(nowMs);
  rateBuckets.set(ip, recent);
  return false;
}

export function resetRateLimiterForTesting(): void {
  rateBuckets.clear();
}

function sanitizeSingleLine(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  let cleaned = '';
  for (const ch of value) {
    const code = ch.charCodeAt(0);
    if (code >= 32 && code !== 127) {
      cleaned += ch;
    } else if (code === 9 || code === 10 || code === 13) {
      cleaned += ' ';
    }
  }
  return cleaned.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function sanitizeMultiLine(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  let cleaned = '';
  for (const ch of value) {
    const code = ch.charCodeAt(0);
    if (code >= 32 || code === 9 || code === 10 || code === 13) {
      if (code !== 127) cleaned += ch;
    }
  }
  return cleaned.trim().slice(0, maxLen);
}

function isSafeEmailAddress(value: string): boolean {
  if (!value || value.length > 180) return false;
  if (/[\r\n]/.test(value)) return false;
  return EMAIL_PATTERN.test(value);
}

export type SenderValidationReason =
  | 'ok'
  | 'markdown_link'
  | 'mailto_prefix'
  | 'missing_angle_brackets'
  | 'invalid_format';

export interface ParsedSenderConfig {
  valid: boolean;
  normalized: string;
  reason: SenderValidationReason;
}

export function parseSenderConfig(
  rawSender: string | undefined,
  defaultSender = 'ALGOTECH Website <onboarding@resend.dev>',
): ParsedSenderConfig {
  if ((typeof rawSender === 'string' && /[\r\n]/.test(rawSender)) || /[\r\n]/.test(defaultSender)) {
    return { valid: false, normalized: '', reason: 'invalid_format' };
  }

  const unquoted = stripWrappingQuotes(rawSender);
  const candidate = (unquoted || defaultSender).replace(/\s+/g, ' ').trim();

  if (!candidate || candidate.length > 200) {
    return { valid: false, normalized: '', reason: 'invalid_format' };
  }

  if (/\[[^\]]+\]\([^)]+\)/.test(candidate)) {
    return { valid: false, normalized: '', reason: 'markdown_link' };
  }

  if (/mailto:/i.test(candidate)) {
    return { valid: false, normalized: '', reason: 'mailto_prefix' };
  }

  const angleIndex = candidate.indexOf('<');
  const closeIndex = candidate.indexOf('>');
  if (angleIndex !== -1 || closeIndex !== -1) {
    const strictAngleMatch = candidate.match(/^([^<>]*?)<([^<>]+)>$/);
    if (!strictAngleMatch) {
      return { valid: false, normalized: '', reason: 'invalid_format' };
    }
    const displayName = stripWrappingQuotes(strictAngleMatch[1]).replace(/["<>]/g, '').trim();
    const addr = strictAngleMatch[2].trim();
    if (!isSafeEmailAddress(addr)) {
      return { valid: false, normalized: '', reason: 'invalid_format' };
    }
    const normalized = displayName ? `${displayName} <${addr}>` : addr;
    return { valid: true, normalized, reason: 'ok' };
  }

  if (/\s/.test(candidate) && candidate.includes('@')) {
    return { valid: false, normalized: '', reason: 'missing_angle_brackets' };
  }

  if (!isSafeEmailAddress(candidate)) {
    return { valid: false, normalized: '', reason: 'invalid_format' };
  }

  return { valid: true, normalized: candidate, reason: 'ok' };
}

export function sanitizeProviderMessage(raw: string): string {
  if (!raw) return '';
  const withoutTags = raw.replace(/<[^>]*>/g, ' ');
  const singleLine = sanitizeSingleLine(withoutTags, 400);
  return singleLine
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/\bre_[A-Za-z0-9_]{6,}\b/g, '[REDACTED_KEY]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[REDACTED_EMAIL]')
    .slice(0, 160)
    .trim();
}

function extractSafeProviderError(
  rawErrorText: string,
  contentType = '',
): { name: string; rawMessage: string; safeMessage: string; safeContentType: string; bodyLength: number } {
  const bodyLength = rawErrorText.length;
  const safeContentType = sanitizeSingleLine(contentType.split(';')[0] || (bodyLength === 0 ? 'empty' : 'unknown'), 60);

  let parsedName = '';
  let rawMessage = '';

  if (rawErrorText.trim()) {
    try {
      const parsed = JSON.parse(rawErrorText) as {
        name?: unknown;
        message?: unknown;
        error?: unknown;
      };
      if (typeof parsed.name === 'string') parsedName = sanitizeSingleLine(parsed.name, 80);

      if (typeof parsed.message === 'string') {
        rawMessage = parsed.message;
      } else if (Array.isArray(parsed.message)) {
        rawMessage = parsed.message.filter((item): item is string => typeof item === 'string').join('; ');
      } else if (typeof parsed.error === 'string') {
        rawMessage = parsed.error;
      } else if (parsed.error && typeof parsed.error === 'object' && !Array.isArray(parsed.error)) {
        const nested = parsed.error as { name?: unknown; message?: unknown };
        if (!parsedName && typeof nested.name === 'string') {
          parsedName = sanitizeSingleLine(nested.name, 80);
        }
        if (typeof nested.message === 'string') {
          rawMessage = nested.message;
        }
      }
    } catch {
      rawMessage = rawErrorText.slice(0, 300);
    }
  }

  return {
    name: parsedName,
    rawMessage,
    safeMessage: sanitizeProviderMessage(rawMessage),
    safeContentType,
    bodyLength,
  };
}

function classifyResendResponse(
  status: number,
  rawErrorText: string,
  contentType = '',
): ClassifiedResendFailure {
  const extracted = extractSafeProviderError(rawErrorText, contentType);
  const combined = `${extracted.name} ${extracted.rawMessage}`.toLowerCase();

  if (status === 401 || status === 403) {
    return {
      classification: 'auth_error',
      httpStatus: 502,
      code: 'DELIVERY_AUTH_FAILED',
      userMessage: 'Email delivery could not be authorized by the provider. Please try again later.',
      providerErrorType: extracted.name || `http_${status}`,
      providerMessage: extracted.safeMessage || undefined,
      providerContentType: extracted.safeContentType,
      providerBodyLength: extracted.bodyLength,
    };
  }

  if (status === 429) {
    return {
      classification: 'rate_limit',
      httpStatus: 429,
      code: 'PROVIDER_RATE_LIMITED',
      userMessage: 'Email service is temporarily busy. Please wait a minute and try again.',
      providerErrorType: extracted.name || 'rate_limit_exceeded',
      providerMessage: extracted.safeMessage || undefined,
      providerContentType: extracted.safeContentType,
      providerBodyLength: extracted.bodyLength,
    };
  }

  if (status === 400 || status === 422) {
    if (/\b(from|sender|domain)\b/.test(combined)) {
      return {
        classification: 'invalid_sender',
        httpStatus: 502,
        code: 'DELIVERY_SENDER_REJECTED',
        userMessage: 'Email delivery configuration could not be accepted by the mail provider.',
        providerErrorType: extracted.name || `http_${status}_sender`,
        providerMessage: extracted.safeMessage || undefined,
        providerContentType: extracted.safeContentType,
        providerBodyLength: extracted.bodyLength,
      };
    }
    if (/\b(to|recipient|recipients)\b/.test(combined)) {
      return {
        classification: 'invalid_recipient',
        httpStatus: 502,
        code: 'DELIVERY_RECIPIENT_REJECTED',
        userMessage: 'Email delivery destination was rejected by the mail provider.',
        providerErrorType: extracted.name || `http_${status}_recipient`,
        providerMessage: extracted.safeMessage || undefined,
        providerContentType: extracted.safeContentType,
        providerBodyLength: extracted.bodyLength,
      };
    }
    return {
      classification: 'validation_error',
      httpStatus: 502,
      code: 'DELIVERY_REJECTED',
      userMessage: 'Unable to deliver your enquiry due to a mail validation issue. Please try again.',
      providerErrorType: extracted.name || `http_${status}_validation`,
      providerMessage: extracted.safeMessage || undefined,
      providerContentType: extracted.safeContentType,
      providerBodyLength: extracted.bodyLength,
    };
  }

  return {
    classification: 'provider_error',
    httpStatus: 502,
    code: 'DELIVERY_FAILED',
    userMessage: 'Unable to deliver your enquiry right now. Please try again later.',
    providerErrorType: extracted.name || `http_${status}`,
    providerMessage: extracted.safeMessage || undefined,
    providerContentType: extracted.safeContentType,
    providerBodyLength: extracted.bodyLength,
  };
}

function jsonResponse(
  payload: Record<string, unknown>,
  status = 200,
  correlationId?: string,
  extraHeaders: Record<string, string> = {},
): Response {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  };
  if (correlationId) {
    headers['X-Correlation-ID'] = correlationId;
  }
  return new Response(JSON.stringify(correlationId ? { ...payload, correlationId } : payload), {
    status,
    headers,
  });
}

export async function onRequest(context: { request: Request; env: Env }): Promise<Response> {
  if (context.request.method !== 'POST') {
    const correlationId = generateCorrelationId();
    return jsonResponse(
      { ok: false, code: 'METHOD_NOT_ALLOWED', message: 'Only POST requests are accepted.' },
      405,
      correlationId,
      { Allow: 'POST' },
    );
  }
  return onRequestPost(context);
}

export async function onRequestPost(context: { request: Request; env: Env }): Promise<Response> {
  const { request, env } = context;
  const correlationId = generateCorrelationId();

  if (request.method && request.method !== 'POST') {
    return jsonResponse(
      { ok: false, code: 'METHOD_NOT_ALLOWED', message: 'Only POST requests are accepted.' },
      405,
      correlationId,
      { Allow: 'POST' },
    );
  }

  const contentType = request.headers.get('content-type') || '';
  if (contentType && !contentType.toLowerCase().includes('application/json')) {
    return jsonResponse(
      { ok: false, code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Content-Type must be application/json.' },
      415,
      correlationId,
    );
  }

  const contentLength = Number(request.headers.get('content-length') || '0');
  if (contentLength > MAX_BODY_BYTES) {
    return jsonResponse(
      { ok: false, code: 'PAYLOAD_TOO_LARGE', message: 'Request payload exceeds size limit.' },
      413,
      correlationId,
    );
  }

  const clientIp =
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown';
  if (clientIp !== 'unknown' && isRateLimited(clientIp, Date.now())) {
    logDiagnostic('error', { correlationId, event: 'rate_limited', classification: 'client_rate_limit' });
    return jsonResponse(
      {
        ok: false,
        code: 'RATE_LIMITED',
        message: 'Too many requests received. Please wait a minute and try again.',
      },
      429,
      correlationId,
      { 'Retry-After': '60' },
    );
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return jsonResponse(
      { ok: false, code: 'INVALID_BODY', message: 'Unable to read request body.' },
      400,
      correlationId,
    );
  }

  if (new TextEncoder().encode(rawText).length > MAX_BODY_BYTES) {
    return jsonResponse(
      { ok: false, code: 'PAYLOAD_TOO_LARGE', message: 'Request payload exceeds size limit.' },
      413,
      correlationId,
    );
  }

  let body: SubmissionBody;
  try {
    body = JSON.parse(rawText) as SubmissionBody;
  } catch {
    return jsonResponse(
      { ok: false, code: 'INVALID_JSON', message: 'Invalid JSON request body.' },
      400,
      correlationId,
    );
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return jsonResponse(
      { ok: false, code: 'INVALID_JSON', message: 'Request body must be a JSON object.' },
      400,
      correlationId,
    );
  }

  // Honeypot spam protection
  const honeypot = sanitizeSingleLine(body.websiteHp, 200);
  if (honeypot.length > 0) {
    logDiagnostic('info', { correlationId, event: 'spam_honeypot_blocked' });
    return jsonResponse(
      { ok: false, code: 'SPAM_DETECTED', message: 'Submission rejected by spam protection.' },
      400,
      correlationId,
    );
  }

  // Minimum interaction time check (< 1200ms suggests automated script)
  if (typeof body.elapsedMs === 'number' && body.elapsedMs < 1200) {
    logDiagnostic('info', { correlationId, event: 'spam_too_fast_blocked' });
    return jsonResponse(
      { ok: false, code: 'TOO_FAST', message: 'Please take a moment before submitting.' },
      429,
      correlationId,
    );
  }

  const formType = sanitizeSingleLine(body.formType, 20);
  if (formType !== 'contact' && formType !== 'quote') {
    return jsonResponse(
      { ok: false, code: 'INVALID_TYPE', message: 'Unsupported submission type.' },
      400,
      correlationId,
    );
  }

  const fullName = sanitizeSingleLine(body.fullName, 120);
  const email = sanitizeSingleLine(body.email, 180);
  const companyName = sanitizeSingleLine(body.companyName, 140);

  if (fullName.length < 2) {
    return jsonResponse(
      { ok: false, code: 'VALIDATION_ERROR', message: 'Full name is required (at least 2 characters).' },
      400,
      correlationId,
    );
  }
  if (!isSafeEmailAddress(email)) {
    return jsonResponse(
      { ok: false, code: 'VALIDATION_ERROR', message: 'A valid email address is required.' },
      400,
      correlationId,
    );
  }

  const submittedAtIso = new Date().toISOString();
  let renderedEmail: RenderedEmail;
  let normalizedPayload: Record<string, string>;

  if (formType === 'contact') {
    const subject = sanitizeSingleLine(body.subject, 180);
    const message = sanitizeMultiLine(body.message, 4000);

    if (subject.length < 3 || message.length < 15) {
      return jsonResponse(
        {
          ok: false,
          code: 'VALIDATION_ERROR',
          message: 'Subject (min 3 chars) and a detailed message (min 15 chars) are required.',
        },
        400,
        correlationId,
      );
    }

    normalizedPayload = { formType, fullName, email, companyName, subject, message };
    renderedEmail = buildContactEmail({
      fullName,
      email,
      companyName: companyName || undefined,
      subject,
      message,
      submittedAtIso,
    });
  } else {
    const country = sanitizeSingleLine(body.country, 100);
    const serviceRequired = sanitizeSingleLine(body.serviceRequired, 120);
    const projectTitle = sanitizeSingleLine(body.projectTitle, 180);
    const projectDescription = sanitizeMultiLine(body.projectDescription, 5000);
    const currency = sanitizeSingleLine(body.currency, 10).toUpperCase();
    const estimatedBudget = sanitizeSingleLine(body.estimatedBudget, 80);
    const expectedTimeline = sanitizeSingleLine(body.expectedTimeline, 80);
    const additionalRequirements = sanitizeMultiLine(body.additionalRequirements, 3000);

    if (
      country.length < 2 ||
      !ALLOWED_SERVICES.has(serviceRequired) ||
      projectTitle.length < 3 ||
      projectDescription.length < 20 ||
      !ALLOWED_CURRENCIES.has(currency) ||
      !estimatedBudget ||
      !expectedTimeline
    ) {
      return jsonResponse(
        { ok: false, code: 'VALIDATION_ERROR', message: 'Please complete all required project fields accurately.' },
        400,
        correlationId,
      );
    }

    normalizedPayload = {
      formType,
      fullName,
      email,
      companyName,
      country,
      serviceRequired,
      projectTitle,
      projectDescription,
      currency,
      estimatedBudget,
      expectedTimeline,
      additionalRequirements,
    };
    renderedEmail = buildQuoteEmail({
      fullName,
      email,
      companyName: companyName || undefined,
      country,
      serviceRequired,
      projectTitle,
      projectDescription,
      currency,
      estimatedBudget,
      expectedTimeline,
      additionalRequirements: additionalRequirements || undefined,
      submittedAtIso,
    });
  }

  // Option A: Deliver via Resend API
  const resendApiKey = stripWrappingQuotes(env.RESEND_API_KEY);
  const recipientEmail = stripWrappingQuotes(env.CONTACT_RECIPIENT_EMAIL);
  const parsedSender = parseSenderConfig(env.CONTACT_SENDER_EMAIL);

  if (resendApiKey && recipientEmail) {
    if (!isSafeEmailAddress(recipientEmail) || !parsedSender.valid) {
      const recipientInvalid = !isSafeEmailAddress(recipientEmail);
      logDiagnostic('error', {
        correlationId,
        event: 'server_config_invalid',
        formType,
        classification: recipientInvalid ? 'invalid_recipient' : 'invalid_sender',
        providerErrorType: recipientInvalid ? 'invalid_recipient_email' : parsedSender.reason,
      });
      return jsonResponse(
        {
          ok: false,
          code: 'SERVER_CONFIG_ERROR',
          message: 'Server email delivery configuration is invalid.',
        },
        500,
        correlationId,
      );
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10_000);

    try {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
          // Required by Resend edge WAF when invoked via direct fetch() inside Cloudflare Workers
          'User-Agent': 'ALGOTECH-Pages-Submit/1.0 (+https://algotech-website.pages.dev)',
        },
        body: JSON.stringify({
          from: stripHeaderBreaks(parsedSender.normalized),
          to: [stripHeaderBreaks(recipientEmail)],
          reply_to: stripHeaderBreaks(email),
          subject: stripHeaderBreaks(renderedEmail.subject),
          html: renderedEmail.html,
          text: renderedEmail.text,
        }),
        signal: controller.signal,
      });

      const resendBodyText = await resendRes.text();
      const resendContentType = resendRes.headers.get('content-type') || '';

      if (!resendRes.ok) {
        const failure = classifyResendResponse(resendRes.status, resendBodyText, resendContentType);
        logDiagnostic('error', {
          correlationId,
          event: 'resend_delivery_failed',
          formType,
          classification: failure.classification,
          providerStatus: resendRes.status,
          providerErrorType: failure.providerErrorType,
          providerMessage: failure.providerMessage,
          providerContentType: failure.providerContentType,
          providerBodyLength: failure.providerBodyLength,
        });
        return jsonResponse(
          {
            ok: false,
            code: failure.code,
            message: failure.userMessage,
          },
          failure.httpStatus,
          correlationId,
          failure.httpStatus === 429 ? { 'Retry-After': '60' } : {},
        );
      }

      let hasValidEmailId = true;
      if (resendBodyText) {
        try {
          const parsedSuccess = JSON.parse(resendBodyText) as { id?: unknown; error?: unknown };
          if (parsedSuccess.error) {
            hasValidEmailId = false;
          } else if ('id' in parsedSuccess && typeof parsedSuccess.id !== 'string') {
            hasValidEmailId = false;
          }
        } catch {
          hasValidEmailId = false;
        }
      }

      if (!hasValidEmailId) {
        logDiagnostic('error', {
          correlationId,
          event: 'resend_unexpected_payload',
          formType,
          classification: 'provider_error',
          providerStatus: resendRes.status,
        });
        return jsonResponse(
          {
            ok: false,
            code: 'DELIVERY_FAILED',
            message: 'Email provider returned an unexpected confirmation payload.',
          },
          502,
          correlationId,
        );
      }

      logDiagnostic('info', {
        correlationId,
        event: 'resend_delivery_succeeded',
        formType,
        providerStatus: resendRes.status,
      });

      return jsonResponse(
        {
          ok: true,
          message:
            formType === 'quote'
              ? 'Your project quote request has been delivered to the ALGOTECH team.'
              : 'Your message has been delivered to the ALGOTECH team.',
        },
        200,
        correlationId,
      );
    } catch (err) {
      const isTimeout =
        (err instanceof Error && err.name === 'AbortError') ||
        (typeof DOMException !== 'undefined' && err instanceof DOMException && err.name === 'AbortError');
      const classification: ResendErrorClassification = isTimeout ? 'timeout' : 'network_error';

      logDiagnostic('error', {
        correlationId,
        event: 'resend_fetch_exception',
        formType,
        classification,
      });

      return jsonResponse(
        {
          ok: false,
          code: isTimeout ? 'DELIVERY_TIMEOUT' : 'DELIVERY_FAILED',
          message: isTimeout
            ? 'Email delivery service timed out. Please try again.'
            : 'Unable to reach the email delivery service right now. Please try again.',
        },
        isTimeout ? 504 : 502,
        correlationId,
      );
    } finally {
      clearTimeout(timeoutId);
    }
  }

  // Option B: Deliver via configured webhook (Tally / Make / n8n / Custom backend)
  const webhookUrl = stripWrappingQuotes(env.CONTACT_WEBHOOK_URL);
  if (webhookUrl) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10_000);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'User-Agent': 'ALGOTECH-Pages-Submit/1.0 (+https://algotech-website.pages.dev)',
      };
      if (env.CONTACT_WEBHOOK_SECRET) {
        headers['X-Webhook-Secret'] = stripWrappingQuotes(env.CONTACT_WEBHOOK_SECRET);
      }

      const webhookRes = await fetch(webhookUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ...normalizedPayload,
          correlationId,
          submittedAt: submittedAtIso,
        }),
        signal: controller.signal,
      });

      if (!webhookRes.ok) {
        logDiagnostic('error', {
          correlationId,
          event: 'webhook_delivery_failed',
          formType,
          providerStatus: webhookRes.status,
        });
        return jsonResponse(
          { ok: false, code: 'DELIVERY_FAILED', message: 'Configured webhook did not accept the submission.' },
          502,
          correlationId,
        );
      }

      return jsonResponse({ ok: true, message: 'Enquiry delivered successfully.' }, 200, correlationId);
    } catch {
      return jsonResponse(
        { ok: false, code: 'DELIVERY_FAILED', message: 'Unable to reach the configured webhook endpoint.' },
        502,
        correlationId,
      );
    } finally {
      clearTimeout(timeoutId);
    }
  }

  logDiagnostic('error', {
    correlationId,
    event: 'integration_not_configured',
    formType,
  });

  return jsonResponse(
    {
      ok: false,
      code: 'INTEGRATION_NOT_CONFIGURED',
      message:
        'Form delivery credentials are not configured on this deployment yet. Set RESEND_API_KEY and CONTACT_RECIPIENT_EMAIL (or CONTACT_WEBHOOK_URL) in Cloudflare Pages environment variables.',
    },
    503,
    correlationId,
  );
}
