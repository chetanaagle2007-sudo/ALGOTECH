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

function isRateLimited(ip: string, nowMs: number): boolean {
  if (rateBuckets.size > 1000) {
    // Bound memory usage inside long-lived worker isolates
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

function isSafeSenderHeader(value: string): boolean {
  if (!value || value.length > 200) return false;
  if (/[\r\n]/.test(value)) return false;
  const bracketMatch = value.match(/<([^<>]+)>/);
  if (bracketMatch) {
    return isSafeEmailAddress(bracketMatch[1].trim());
  }
  return isSafeEmailAddress(value.trim());
}

function jsonResponse(
  payload: Record<string, unknown>,
  status = 200,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

export async function onRequest(context: { request: Request; env: Env }): Promise<Response> {
  if (context.request.method !== 'POST') {
    return jsonResponse(
      { ok: false, code: 'METHOD_NOT_ALLOWED', message: 'Only POST requests are accepted.' },
      405,
      { Allow: 'POST' },
    );
  }
  return onRequestPost(context);
}

export async function onRequestPost(context: { request: Request; env: Env }): Promise<Response> {
  const { request, env } = context;

  if (request.method && request.method !== 'POST') {
    return jsonResponse(
      { ok: false, code: 'METHOD_NOT_ALLOWED', message: 'Only POST requests are accepted.' },
      405,
      { Allow: 'POST' },
    );
  }

  const contentType = request.headers.get('content-type') || '';
  if (contentType && !contentType.toLowerCase().includes('application/json')) {
    return jsonResponse(
      { ok: false, code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Content-Type must be application/json.' },
      415,
    );
  }

  const contentLength = Number(request.headers.get('content-length') || '0');
  if (contentLength > MAX_BODY_BYTES) {
    return jsonResponse(
      { ok: false, code: 'PAYLOAD_TOO_LARGE', message: 'Request payload exceeds size limit.' },
      413,
    );
  }

  const clientIp =
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown';
  if (clientIp !== 'unknown' && isRateLimited(clientIp, Date.now())) {
    return jsonResponse(
      {
        ok: false,
        code: 'RATE_LIMITED',
        message: 'Too many requests received. Please wait a minute and try again.',
      },
      429,
      { 'Retry-After': '60' },
    );
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return jsonResponse({ ok: false, code: 'INVALID_BODY', message: 'Unable to read request body.' }, 400);
  }

  if (new TextEncoder().encode(rawText).length > MAX_BODY_BYTES) {
    return jsonResponse(
      { ok: false, code: 'PAYLOAD_TOO_LARGE', message: 'Request payload exceeds size limit.' },
      413,
    );
  }

  let body: SubmissionBody;
  try {
    body = JSON.parse(rawText) as SubmissionBody;
  } catch {
    return jsonResponse({ ok: false, code: 'INVALID_JSON', message: 'Invalid JSON request body.' }, 400);
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return jsonResponse({ ok: false, code: 'INVALID_JSON', message: 'Request body must be a JSON object.' }, 400);
  }

  // Honeypot spam protection
  const honeypot = sanitizeSingleLine(body.websiteHp, 200);
  if (honeypot.length > 0) {
    return jsonResponse({ ok: false, code: 'SPAM_DETECTED', message: 'Submission rejected by spam protection.' }, 400);
  }

  // Minimum interaction time check (< 1200ms suggests automated script)
  if (typeof body.elapsedMs === 'number' && body.elapsedMs < 1200) {
    return jsonResponse({ ok: false, code: 'TOO_FAST', message: 'Please take a moment before submitting.' }, 429);
  }

  const formType = sanitizeSingleLine(body.formType, 20);
  if (formType !== 'contact' && formType !== 'quote') {
    return jsonResponse({ ok: false, code: 'INVALID_TYPE', message: 'Unsupported submission type.' }, 400);
  }

  const fullName = sanitizeSingleLine(body.fullName, 120);
  const email = sanitizeSingleLine(body.email, 180);
  const companyName = sanitizeSingleLine(body.companyName, 140);

  if (fullName.length < 2) {
    return jsonResponse({ ok: false, code: 'VALIDATION_ERROR', message: 'Full name is required (at least 2 characters).' }, 400);
  }
  if (!isSafeEmailAddress(email)) {
    return jsonResponse({ ok: false, code: 'VALIDATION_ERROR', message: 'A valid email address is required.' }, 400);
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
  const resendApiKey = env.RESEND_API_KEY?.trim();
  const recipientEmail = env.CONTACT_RECIPIENT_EMAIL?.trim();
  const senderEmail = env.CONTACT_SENDER_EMAIL?.trim() || 'ALGOTECH Website <onboarding@resend.dev>';

  if (resendApiKey && recipientEmail) {
    if (!isSafeEmailAddress(recipientEmail) || !isSafeSenderHeader(senderEmail)) {
      return jsonResponse(
        {
          ok: false,
          code: 'SERVER_CONFIG_ERROR',
          message: 'Server email delivery configuration is invalid.',
        },
        500,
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
        },
        body: JSON.stringify({
          from: stripHeaderBreaks(senderEmail),
          to: [stripHeaderBreaks(recipientEmail)],
          reply_to: stripHeaderBreaks(email),
          subject: stripHeaderBreaks(renderedEmail.subject),
          html: renderedEmail.html,
          text: renderedEmail.text,
        }),
        signal: controller.signal,
      });

      if (!resendRes.ok) {
        return jsonResponse(
          {
            ok: false,
            code: 'DELIVERY_FAILED',
            message: 'Unable to deliver your enquiry right now. Please try again later.',
          },
          502,
        );
      }

      return jsonResponse(
        {
          ok: true,
          message:
            formType === 'quote'
              ? 'Your project quote request has been delivered to the ALGOTECH team.'
              : 'Your message has been delivered to the ALGOTECH team.',
        },
        200,
      );
    } catch {
      return jsonResponse(
        {
          ok: false,
          code: 'DELIVERY_FAILED',
          message: 'Unable to reach the email delivery service right now. Please try again.',
        },
        502,
      );
    } finally {
      clearTimeout(timeoutId);
    }
  }

  // Option B: Deliver via configured webhook (Tally / Make / n8n / Custom backend)
  const webhookUrl = env.CONTACT_WEBHOOK_URL?.trim();
  if (webhookUrl) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10_000);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (env.CONTACT_WEBHOOK_SECRET) {
        headers['X-Webhook-Secret'] = env.CONTACT_WEBHOOK_SECRET;
      }

      const webhookRes = await fetch(webhookUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ...normalizedPayload,
          submittedAt: submittedAtIso,
        }),
        signal: controller.signal,
      });

      if (!webhookRes.ok) {
        return jsonResponse(
          { ok: false, code: 'DELIVERY_FAILED', message: 'Configured webhook did not accept the submission.' },
          502,
        );
      }

      return jsonResponse({ ok: true, message: 'Enquiry delivered successfully.' }, 200);
    } catch {
      return jsonResponse(
        { ok: false, code: 'DELIVERY_FAILED', message: 'Unable to reach the configured webhook endpoint.' },
        502,
      );
    } finally {
      clearTimeout(timeoutId);
    }
  }

  return jsonResponse(
    {
      ok: false,
      code: 'INTEGRATION_NOT_CONFIGURED',
      message:
        'Form delivery credentials are not configured on this deployment yet. Set RESEND_API_KEY and CONTACT_RECIPIENT_EMAIL (or CONTACT_WEBHOOK_URL) in Cloudflare Pages environment variables.',
    },
    503,
  );
}
