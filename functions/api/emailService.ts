import { stripHeaderBreaks } from './emailTemplates.ts';

export type EmailErrorClassification =
  | 'auth_error'
  | 'invalid_sender'
  | 'invalid_recipient'
  | 'rate_limit'
  | 'validation_error'
  | 'provider_error'
  | 'timeout'
  | 'network_error';

export type SenderValidationReason =
  | 'ok'
  | 'markdown_link'
  | 'mailto_prefix'
  | 'missing_angle_brackets'
  | 'invalid_format';

export interface ParsedSenderConfig {
  valid: boolean;
  email: string;
  name: string;
  normalized: string;
  reason: SenderValidationReason;
}

export interface EmailParticipant {
  email: string;
  name?: string;
}

export interface EmailDeliveryRequest {
  sender: EmailParticipant;
  recipient: EmailParticipant;
  replyTo?: EmailParticipant;
  subject: string;
  html: string;
  text: string;
  correlationId: string;
  formType?: string;
}

export interface EmailDeliverySuccess {
  ok: true;
  provider: string;
  providerStatus: number;
  messageId: string;
}

export interface EmailDeliveryFailure {
  ok: false;
  provider: string;
  event: 'email_delivery_failed' | 'email_unexpected_payload' | 'email_fetch_exception';
  classification: EmailErrorClassification;
  httpStatus: number;
  code: string;
  userMessage: string;
  providerStatus?: number;
  providerErrorType?: string;
  providerMessage?: string;
  providerContentType?: string;
  providerBodyLength?: number;
}

export type EmailDeliveryResult = EmailDeliverySuccess | EmailDeliveryFailure;

export interface EmailProvider {
  readonly name: string;
  sendEmail(request: EmailDeliveryRequest): Promise<EmailDeliveryResult>;
}

const EMAIL_PATTERN = /^[^\s@,;<>()[\]\\]+@[^\s@,;<>()[\]\\]+\.[^\s@,;<>()[\]\\]{2,}$/;
const BREVO_API_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';
const DEFAULT_PROVIDER_TIMEOUT_MS = 10_000;

/**
 * Strips matching single or double quotes wrapping an environment variable value.
 */
export function stripWrappingQuotes(value: string | undefined): string {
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

/**
 * Normalizes untrusted text into a bounded single-line string without control characters.
 */
export function sanitizeSingleLine(value: unknown, maxLen: number): string {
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

/**
 * Validates an email address and ensures no CR/LF header-break characters are present.
 */
export function isSafeEmailAddress(value: string): boolean {
  if (!value || value.length > 180) return false;
  if (/[\r\n]/.test(value)) return false;
  return EMAIL_PATTERN.test(value);
}

/**
 * Parses and validates sender configuration in plain `email` or `Display Name <email>` format.
 * Rejects CR/LF injection before whitespace normalization.
 */
export function parseSenderConfig(rawSender: string | undefined): ParsedSenderConfig {
  if (typeof rawSender === 'string' && /[\r\n]/.test(rawSender)) {
    return { valid: false, email: '', name: '', normalized: '', reason: 'invalid_format' };
  }

  const candidate = stripWrappingQuotes(rawSender).replace(/\s+/g, ' ').trim();
  if (!candidate || candidate.length > 200) {
    return { valid: false, email: '', name: '', normalized: '', reason: 'invalid_format' };
  }

  if (/\[[^\]]+\]\([^)]+\)/.test(candidate)) {
    return { valid: false, email: '', name: '', normalized: '', reason: 'markdown_link' };
  }

  if (/mailto:/i.test(candidate)) {
    return { valid: false, email: '', name: '', normalized: '', reason: 'mailto_prefix' };
  }

  const angleIndex = candidate.indexOf('<');
  const closeIndex = candidate.indexOf('>');
  if (angleIndex !== -1 || closeIndex !== -1) {
    const strictAngleMatch = candidate.match(/^([^<>]*?)<([^<>]+)>$/);
    if (!strictAngleMatch) {
      return { valid: false, email: '', name: '', normalized: '', reason: 'invalid_format' };
    }
    const displayName = stripWrappingQuotes(strictAngleMatch[1]).replace(/["<>]/g, '').trim();
    const addr = strictAngleMatch[2].trim();
    if (!isSafeEmailAddress(addr)) {
      return { valid: false, email: '', name: '', normalized: '', reason: 'invalid_format' };
    }
    const normalized = displayName ? `${displayName} <${addr}>` : addr;
    return { valid: true, email: addr, name: displayName, normalized, reason: 'ok' };
  }

  if (/\s/.test(candidate) && candidate.includes('@')) {
    return { valid: false, email: '', name: '', normalized: '', reason: 'missing_angle_brackets' };
  }

  if (!isSafeEmailAddress(candidate)) {
    return { valid: false, email: '', name: '', normalized: '', reason: 'invalid_format' };
  }

  return { valid: true, email: candidate, name: '', normalized: candidate, reason: 'ok' };
}

/**
 * Strips HTML markup and redacts API keys, auth tokens, and email addresses from provider error text.
 */
export function sanitizeProviderMessage(raw: string, extraSecrets: string[] = []): string {
  if (!raw) return '';
  let scrubbed = raw.replace(/<[^>]*>/g, ' ');
  for (const secret of extraSecrets) {
    const trimmed = secret.trim();
    if (trimmed.length >= 6) {
      scrubbed = scrubbed.split(trimmed).join('[REDACTED_KEY]');
    }
  }
  const singleLine = sanitizeSingleLine(scrubbed, 400);
  return singleLine
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/api-key\s*[:=]\s*[^\s,;]+/gi, 'api-key: [REDACTED]')
    .replace(/\bxkeysib-[A-Za-z0-9._-]{6,}\b/gi, '[REDACTED_KEY]')
    .replace(/\bre_[A-Za-z0-9_]{6,}\b/g, '[REDACTED_KEY]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[REDACTED_EMAIL]')
    .slice(0, 160)
    .trim();
}

function extractSafeProviderError(
  rawErrorText: string,
  contentType = '',
  extraSecrets: string[] = [],
): { name: string; rawMessage: string; safeMessage: string; safeContentType: string; bodyLength: number } {
  const bodyLength = rawErrorText.length;
  const safeContentType = sanitizeSingleLine(
    contentType.split(';')[0] || (bodyLength === 0 ? 'empty' : 'unknown'),
    60,
  );

  let parsedName = '';
  let rawMessage = '';

  if (rawErrorText.trim()) {
    try {
      const parsed = JSON.parse(rawErrorText) as {
        code?: unknown;
        name?: unknown;
        message?: unknown;
        error?: unknown;
      };
      if (typeof parsed.name === 'string') {
        parsedName = sanitizeSingleLine(parsed.name, 80);
      } else if (typeof parsed.code === 'string') {
        parsedName = sanitizeSingleLine(parsed.code, 80);
      }

      if (typeof parsed.message === 'string') {
        rawMessage = parsed.message;
      } else if (Array.isArray(parsed.message)) {
        rawMessage = parsed.message.filter((item): item is string => typeof item === 'string').join('; ');
      } else if (typeof parsed.error === 'string') {
        rawMessage = parsed.error;
      } else if (parsed.error && typeof parsed.error === 'object' && !Array.isArray(parsed.error)) {
        const nested = parsed.error as { code?: unknown; name?: unknown; message?: unknown };
        if (!parsedName && typeof nested.name === 'string') {
          parsedName = sanitizeSingleLine(nested.name, 80);
        } else if (!parsedName && typeof nested.code === 'string') {
          parsedName = sanitizeSingleLine(nested.code, 80);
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
    safeMessage: sanitizeProviderMessage(rawMessage, extraSecrets),
    safeContentType,
    bodyLength,
  };
}

function classifyProviderFailure(
  provider: string,
  status: number,
  rawErrorText: string,
  contentType = '',
  extraSecrets: string[] = [],
): EmailDeliveryFailure {
  const extracted = extractSafeProviderError(rawErrorText, contentType, extraSecrets);
  const combined = `${extracted.name} ${extracted.rawMessage}`.toLowerCase();

  if (status === 401 || status === 403) {
    return {
      ok: false,
      provider,
      event: 'email_delivery_failed',
      classification: 'auth_error',
      httpStatus: 502,
      code: 'DELIVERY_AUTH_FAILED',
      userMessage: 'Email delivery could not be authorized by the provider. Please try again later.',
      providerStatus: status,
      providerErrorType: extracted.name || `http_${status}`,
      providerMessage: extracted.safeMessage || undefined,
      providerContentType: extracted.safeContentType,
      providerBodyLength: extracted.bodyLength,
    };
  }

  if (status === 429) {
    return {
      ok: false,
      provider,
      event: 'email_delivery_failed',
      classification: 'rate_limit',
      httpStatus: 429,
      code: 'PROVIDER_RATE_LIMITED',
      userMessage: 'Email service is temporarily busy. Please wait a minute and try again.',
      providerStatus: status,
      providerErrorType: extracted.name || 'rate_limit_exceeded',
      providerMessage: extracted.safeMessage || undefined,
      providerContentType: extracted.safeContentType,
      providerBodyLength: extracted.bodyLength,
    };
  }

  if (status === 400 || status === 422) {
    if (/\b(from|sender|domain|dkim|spf)\b/.test(combined)) {
      return {
        ok: false,
        provider,
        event: 'email_delivery_failed',
        classification: 'invalid_sender',
        httpStatus: 502,
        code: 'DELIVERY_SENDER_REJECTED',
        userMessage: 'Email delivery configuration could not be accepted by the mail provider.',
        providerStatus: status,
        providerErrorType: extracted.name || `http_${status}_sender`,
        providerMessage: extracted.safeMessage || undefined,
        providerContentType: extracted.safeContentType,
        providerBodyLength: extracted.bodyLength,
      };
    }
    if (/\b(to|recipient|recipients)\b/.test(combined)) {
      return {
        ok: false,
        provider,
        event: 'email_delivery_failed',
        classification: 'invalid_recipient',
        httpStatus: 502,
        code: 'DELIVERY_RECIPIENT_REJECTED',
        userMessage: 'Email delivery destination was rejected by the mail provider.',
        providerStatus: status,
        providerErrorType: extracted.name || `http_${status}_recipient`,
        providerMessage: extracted.safeMessage || undefined,
        providerContentType: extracted.safeContentType,
        providerBodyLength: extracted.bodyLength,
      };
    }
    return {
      ok: false,
      provider,
      event: 'email_delivery_failed',
      classification: 'validation_error',
      httpStatus: 502,
      code: 'DELIVERY_REJECTED',
      userMessage: 'Unable to deliver your enquiry due to a mail validation issue. Please try again.',
      providerStatus: status,
      providerErrorType: extracted.name || `http_${status}_validation`,
      providerMessage: extracted.safeMessage || undefined,
      providerContentType: extracted.safeContentType,
      providerBodyLength: extracted.bodyLength,
    };
  }

  return {
    ok: false,
    provider,
    event: 'email_delivery_failed',
    classification: 'provider_error',
    httpStatus: 502,
    code: 'DELIVERY_FAILED',
    userMessage: 'Unable to deliver your enquiry right now. Please try again later.',
    providerStatus: status,
    providerErrorType: extracted.name || `http_${status}`,
    providerMessage: extracted.safeMessage || undefined,
    providerContentType: extracted.safeContentType,
    providerBodyLength: extracted.bodyLength,
  };
}

/**
 * Extracts and validates the non-empty Brevo `messageId` from a 2xx JSON response body.
 */
export function extractBrevoMessageId(rawBodyText: string): string | null {
  if (!rawBodyText.trim()) return null;
  try {
    const parsed = JSON.parse(rawBodyText) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    const record = parsed as { messageId?: unknown; error?: unknown };
    if (record.error) {
      return null;
    }
    if (typeof record.messageId !== 'string') {
      return null;
    }
    const trimmed = record.messageId.trim();
    return trimmed.length > 0 ? trimmed : null;
  } catch {
    return null;
  }
}

export interface BrevoProviderOptions {
  apiKey: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

/**
 * Creates a Brevo Transactional Email API v3 provider adapter.
 */
export function createBrevoEmailProvider(options: BrevoProviderOptions): EmailProvider {
  const apiKey = stripWrappingQuotes(options.apiKey);
  const timeoutMs = options.timeoutMs ?? DEFAULT_PROVIDER_TIMEOUT_MS;

  return {
    name: 'brevo',
    async sendEmail(request: EmailDeliveryRequest): Promise<EmailDeliveryResult> {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
      const fetchFn = options.fetchImpl ?? globalThis.fetch;

      const senderName = request.sender.name ? stripHeaderBreaks(request.sender.name) : '';
      const recipientName = request.recipient.name ? stripHeaderBreaks(request.recipient.name) : '';
      const replyToName = request.replyTo?.name ? stripHeaderBreaks(request.replyTo.name) : '';

      const payload: Record<string, unknown> = {
        sender: {
          email: stripHeaderBreaks(request.sender.email),
          ...(senderName ? { name: senderName } : {}),
        },
        to: [
          {
            email: stripHeaderBreaks(request.recipient.email),
            ...(recipientName ? { name: recipientName } : {}),
          },
        ],
        subject: stripHeaderBreaks(request.subject),
        htmlContent: request.html,
        textContent: request.text,
      };

      if (request.replyTo) {
        payload.replyTo = {
          email: stripHeaderBreaks(request.replyTo.email),
          ...(replyToName ? { name: replyToName } : {}),
        };
      }

      try {
        const providerRes = await fetchFn(BREVO_API_ENDPOINT, {
          redirect: 'manual',
          method: 'POST',
          headers: {
            'api-key': apiKey,
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'User-Agent': 'ALGOTECH-Pages-Submit/1.0 (+https://algotech-website.pages.dev)',
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        const bodyText = await providerRes.text();
        const contentType = providerRes.headers.get('content-type') || '';

        if (!providerRes.ok) {
          return classifyProviderFailure('brevo', providerRes.status, bodyText, contentType, [apiKey]);
        }

        const messageId = extractBrevoMessageId(bodyText);
        if (!messageId) {
          return {
            ok: false,
            provider: 'brevo',
            event: 'email_unexpected_payload',
            classification: 'provider_error',
            httpStatus: 502,
            code: 'DELIVERY_FAILED',
            userMessage: 'Email provider returned an unexpected confirmation payload.',
            providerStatus: providerRes.status,
            providerContentType: sanitizeSingleLine(
              contentType.split(';')[0] || (bodyText.length === 0 ? 'empty' : 'unknown'),
              60,
            ),
            providerBodyLength: bodyText.length,
          };
        }

        return {
          ok: true,
          provider: 'brevo',
          providerStatus: providerRes.status,
          messageId,
        };
      } catch (err) {
        const isTimeout =
          (err instanceof Error && err.name === 'AbortError') ||
          (typeof DOMException !== 'undefined' && err instanceof DOMException && err.name === 'AbortError');
        const classification: EmailErrorClassification = isTimeout ? 'timeout' : 'network_error';

        return {
          ok: false,
          provider: 'brevo',
          event: 'email_fetch_exception',
          classification,
          httpStatus: isTimeout ? 504 : 502,
          code: isTimeout ? 'DELIVERY_TIMEOUT' : 'DELIVERY_FAILED',
          userMessage: isTimeout
            ? 'Email delivery service timed out. Please try again.'
            : 'Unable to reach the email delivery service right now. Please try again.',
        };
      } finally {
        clearTimeout(timeoutId);
      }
    },
  };
}
