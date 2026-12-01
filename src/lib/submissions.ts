import type { ContactFormValues, QuoteFormValues } from './validation.ts';
import { cleanInput } from './validation.ts';

export interface SubmissionResult {
  ok: boolean;
  unconfigured?: boolean;
  duplicateBlocked?: boolean;
  correlationId?: string;
  message: string;
}

const DUPLICATE_COOLDOWN_MS = 30_000;
const recentSubmissions = new Map<string, number>();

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

  return '/api/submit';
}

async function postSubmission(
  endpoint: string,
  payload: Record<string, unknown>,
): Promise<SubmissionResult> {
  const fingerprint = buildFingerprint(payload);
  const now = Date.now();
  const previousSuccessAt = recentSubmissions.get(fingerprint);
  if (previousSuccessAt && now - previousSuccessAt < DUPLICATE_COOLDOWN_MS) {
    return {
      ok: false,
      duplicateBlocked: true,
      message:
        'This exact enquiry was already delivered moments ago. Please wait a moment or update your details before submitting again.',
    };
  }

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
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      // Vite static preview / dev server returns HTML or 404/405 for `/api/submit` when no backend function is mounted
      return {
        ok: false,
        unconfigured: true,
        message:
          'No live submission endpoint is active in this environment. Configure VITE_CONTACT_ENDPOINT / VITE_QUOTE_ENDPOINT or deploy with Cloudflare Pages server credentials (BREVO_API_KEY, CONTACT_SENDER_EMAIL, and CONTACT_RECIPIENT_EMAIL, or CONTACT_WEBHOOK_URL).',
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
        message: data.message || 'Your enquiry has been delivered successfully.',
      };
    }

    if (response.status === 503 || data.code === 'INTEGRATION_NOT_CONFIGURED') {
      return {
        ok: false,
        unconfigured: true,
        correlationId: data.correlationId,
        message:
          data.message ||
          'Form delivery is not configured yet on this server. Configure server email or webhook environment variables.',
      };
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
        message: 'Request timed out while waiting for the server. Please check your connection and try again.',
      };
    }
    return {
      ok: false,
      message: 'Network error while attempting to reach the submission endpoint.',
    };
  } finally {
    clearTimeout(timeoutId);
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
