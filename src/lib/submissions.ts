import type { ContactFormValues, QuoteFormValues } from './validation.ts';
import { cleanInput } from './validation.ts';

export interface SubmissionResult {
  ok: boolean;
  unconfigured?: boolean;
  duplicateBlocked?: boolean;
  confirmationUnknown?: boolean;
  correlationId?: string;
  message: string;
}

const DUPLICATE_COOLDOWN_MS = 30_000;
const recentSubmissions = new Map<string, number>();
const inFlight = new Set<string>();

export function resetDuplicateGuardForTesting(): void {
  recentSubmissions.clear();
}

function buildFingerprint(payload: Record<string, unknown>): string {
  const { elapsedMs: _ignoredElapsed, websiteHp: _ignoredHp, ...rest } = payload;
  void _ignoredElapsed;
  void _ignoredHp;
  return JSON.stringify(rest);
}

function getEndpoint(kind: 'contact' | 'quote'): string {
  const env = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};
  const custom =
    kind === 'contact'
      ? env.VITE_CONTACT_ENDPOINT?.trim()
      : env.VITE_QUOTE_ENDPOINT?.trim();

  if (custom) return custom;

  const sharedContact = env.VITE_CONTACT_ENDPOINT?.trim();
  if (sharedContact) return sharedContact;

  return '/api/enquiries';
}

async function postSubmission(
  endpoint: string,
  payload: Record<string, unknown>,
): Promise<SubmissionResult> {
  const fingerprint = buildFingerprint(payload);
  if (inFlight.has(fingerprint)) {
    return { ok: false, duplicateBlocked: true, message: 'This enquiry is already being submitted.' };
  }
  const now = Date.now();
  const previousSuccessAt = recentSubmissions.get(fingerprint);
  if (previousSuccessAt && now - previousSuccessAt < DUPLICATE_COOLDOWN_MS) {
    return {
      ok: false,
      duplicateBlocked: true,
      message:
        'This exact enquiry was already recorded moments ago. Please wait a moment or update your details before submitting again.',
    };
  }

  if (!endpoint.startsWith('/api/') || !new URL(endpoint, 'https://portal.invalid').pathname.startsWith('/api/')) {
    return { ok: false, unconfigured: true, message: 'Enquiry recording is unavailable in this environment.' };
  }
  inFlight.add(fingerprint);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15_000);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
      redirect: 'error',
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        unconfigured: true,
        message:
          'Enquiry recording is unavailable in this environment.',
      };
    }

    const data = (await response.json()) as {
      ok?: boolean;
      success?: boolean;
      code?: string;
      correlationId?: string;
      message?: string;
    };

    if (response.ok && (data.ok === true || data.success === true)) {
      recentSubmissions.set(fingerprint, Date.now());
      return {
        ok: true,
        correlationId: data.correlationId,
        message: data.message || 'Your enquiry has been recorded.',
      };
    }

    if (data.code === 'INTEGRATION_NOT_CONFIGURED') {
      return {
        ok: false,
        unconfigured: true,
        correlationId: data.correlationId,
        message:
          data.message ||
          'Enquiry recording is temporarily unavailable.',
      };
    }
    if (data.code === 'ENQUIRY_SAVE_FAILED' || response.status >= 500) {
      return { ok: false, confirmationUnknown: true, correlationId: data.correlationId,
        message: 'We could not confirm the record. If you retry now, keep the same details.' };
    }

    return {
      ok: false,
      correlationId: data.correlationId,
      message: data.message || 'Unable to deliver your submission right now. Please try again.',
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        ok: false,
        confirmationUnknown: true,
        message: 'Request timed out before confirmation. If you retry now, keep the same details.',
      };
    }
    return {
      ok: false,
      confirmationUnknown: true,
      message: 'Network error before confirmation. If you retry now, keep the same details.',
    };
  } finally {
    clearTimeout(timeoutId);
    inFlight.delete(fingerprint);
  }
}

export async function submitContactEnquiry(
  values: ContactFormValues,
  elapsedMs: number,
): Promise<SubmissionResult> {
  const endpoint = getEndpoint('contact');
  return postSubmission(endpoint, {
    formType: 'contact',
    fullName: cleanInput(values.fullName, 120),
    email: cleanInput(values.email, 180),
    companyName: cleanInput(values.companyName, 140),
    subject: cleanInput(values.subject, 180),
    message: cleanInput(values.message, 4000),
    websiteHp: values.websiteHp,
    elapsedMs,
  });
}

export async function submitQuoteEnquiry(
  values: QuoteFormValues,
  elapsedMs: number,
): Promise<SubmissionResult> {
  const endpoint = getEndpoint('quote');
  return postSubmission(endpoint, {
    formType: 'quote',
    fullName: cleanInput(values.fullName, 120),
    email: cleanInput(values.email, 180),
    companyName: cleanInput(values.companyName, 140),
    country: cleanInput(values.country, 100),
    serviceRequired: cleanInput(values.serviceRequired, 120),
    projectTitle: cleanInput(values.projectTitle, 180),
    projectDescription: cleanInput(values.projectDescription, 5000),
    currency: values.currency,
    estimatedBudget: cleanInput(values.estimatedBudget, 80),
    expectedTimeline: cleanInput(values.expectedTimeline, 80),
    additionalRequirements: cleanInput(values.additionalRequirements, 3000),
    websiteHp: values.websiteHp,
    elapsedMs,
  });
}
