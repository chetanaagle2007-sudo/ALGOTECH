import { outboundPaused, type OutboundEnv } from '../_lib/outbound.ts';
import {
  createBrevoEmailProvider,
  isSafeEmailAddress,
  parseSenderConfig,
  sanitizeProviderMessage,
  sanitizeSingleLine,
  stripWrappingQuotes,
  type EmailProvider,
} from './emailService.ts';
import { buildContactEmail, buildQuoteEmail, stripHeaderBreaks, type RenderedEmail } from './emailTemplates.ts';
import { onRequest as recordEnquiry } from './enquiries.ts';
import { hasSupabaseServerConfig, type PlatformEnv } from '../_lib/supabase.ts';

export { parseSenderConfig, sanitizeProviderMessage };

/**
 * Cloudflare Pages Function for secure Contact & Quote form delivery.
 * Credentials are read exclusively from server-side environment variables.
 * Never returns a fake success response when delivery credentials are missing.
 */

export interface Env extends OutboundEnv {
  BREVO_API_KEY?: string;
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

function logDiagnostic(
  level: 'info' | 'error',
  details: {
    correlationId: string;
    event: string;
    formType?: string;
    provider?: string;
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

export async function onRequest(context: {
  request: Request;
  env: Env & PlatformEnv;
  emailProvider?: EmailProvider;
}): Promise<Response> {
  if (context.request.method !== 'POST') {
    const correlationId = generateCorrelationId();
    return jsonResponse(
      { ok: false, code: 'METHOD_NOT_ALLOWED', message: 'Only POST requests are accepted.' },
      405,
      correlationId,
      { Allow: 'POST' },
    );
  }
  if (hasSupabaseServerConfig(context.env)) {
    return recordEnquiry(context);
  }
  return deliverLegacySubmission(context);
}

export async function deliverLegacySubmission(context: {
  request: Request;
  env: Env;
  emailProvider?: EmailProvider;
}): Promise<Response> {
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

  if (outboundPaused(env)) {
    return jsonResponse({ ok: false, code: 'DELIVERY_PAUSED', message: 'Outbound delivery is paused.' }, 503, correlationId);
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

  // Option A: Deliver via configured email provider (Brevo)
  const brevoApiKey = stripWrappingQuotes(env.BREVO_API_KEY);
  const recipientEmail = stripWrappingQuotes(env.CONTACT_RECIPIENT_EMAIL);
  const hasSenderInput =
    Boolean(stripWrappingQuotes(env.CONTACT_SENDER_EMAIL)) ||
    (typeof env.CONTACT_SENDER_EMAIL === 'string' && /[\r\n]/.test(env.CONTACT_SENDER_EMAIL));

  if (brevoApiKey && recipientEmail && hasSenderInput) {
    const parsedSender = parseSenderConfig(env.CONTACT_SENDER_EMAIL);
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

    const provider = context.emailProvider ?? createBrevoEmailProvider({ apiKey: brevoApiKey });
    const deliveryResult = await provider.sendEmail({
      sender: {
        email: parsedSender.email,
        ...(parsedSender.name ? { name: parsedSender.name } : {}),
      },
      recipient: {
        email: stripHeaderBreaks(recipientEmail),
      },
      replyTo: {
        email: stripHeaderBreaks(email),
        name: stripHeaderBreaks(fullName),
      },
      subject: stripHeaderBreaks(renderedEmail.subject),
      html: renderedEmail.html,
      text: renderedEmail.text,
      correlationId,
      formType,
    });

    if ('code' in deliveryResult) {
      logDiagnostic('error', {
        correlationId,
        event: deliveryResult.event,
        formType,
        provider: deliveryResult.provider,
        classification: deliveryResult.classification,
        providerStatus: deliveryResult.providerStatus,
        providerErrorType: deliveryResult.providerErrorType,
        providerMessage: deliveryResult.providerMessage,
        providerContentType: deliveryResult.providerContentType,
        providerBodyLength: deliveryResult.providerBodyLength,
      });

      return jsonResponse(
        {
          ok: false,
          code: deliveryResult.code,
          message: deliveryResult.userMessage,
        },
        deliveryResult.httpStatus,
        correlationId,
        deliveryResult.httpStatus === 429 ? { 'Retry-After': '60' } : {},
      );
    }

    logDiagnostic('info', {
      correlationId,
      event: 'email_delivery_succeeded',
      formType,
      provider: deliveryResult.provider,
      providerStatus: deliveryResult.providerStatus,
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
        redirect: 'manual',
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
        'Form delivery credentials are not configured on this deployment yet. Set BREVO_API_KEY, CONTACT_SENDER_EMAIL, and CONTACT_RECIPIENT_EMAIL (or CONTACT_WEBHOOK_URL) in Cloudflare Pages environment variables.',
    },
    503,
    correlationId,
  );
}
