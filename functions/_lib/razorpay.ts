import { stripWrappingQuotes } from '../api/emailService.ts';
import type { PlatformEnv } from './supabase.ts';

export function hasRazorpayCheckoutConfig(env: PlatformEnv): boolean {
  return Boolean(stripWrappingQuotes(env.RAZORPAY_KEY_ID) && stripWrappingQuotes(env.RAZORPAY_KEY_SECRET));
}

/**
 * Resolves Razorpay credentials for admin manual payment recovery.
 * Test Mode keys (`rzp_test_`) are allowed by default; Live Mode keys (`rzp_live_`)
 * require both `RAZORPAY_LIVE_RECOVERY_ENABLED=true` and a non-preview HTTPS `PUBLIC_PORTAL_URL`.
 */
export function resolveRazorpayRecoveryCredentials(env: PlatformEnv):
  | { allowed: true; mode: 'test' | 'live'; keyId: string; keySecret: string }
  | { allowed: false; mode: 'none' } {
  const keyId = stripWrappingQuotes(env.RAZORPAY_KEY_ID);
  const keySecret = stripWrappingQuotes(env.RAZORPAY_KEY_SECRET);
  if (!keyId || !keySecret) return { allowed: false, mode: 'none' };

  if (keyId.startsWith('rzp_test_')) {
    return { allowed: true, mode: 'test', keyId, keySecret };
  }

  if (keyId.startsWith('rzp_live_')) {
    const liveEnabled = stripWrappingQuotes(env.RAZORPAY_LIVE_RECOVERY_ENABLED) === 'true';
    const rawPortalUrl = stripWrappingQuotes(env.PUBLIC_PORTAL_URL);
    if (!liveEnabled || !rawPortalUrl) return { allowed: false, mode: 'none' };
    try {
      const parsed = new URL(rawPortalUrl);
      const host = parsed.hostname.toLowerCase();
      if (
        parsed.protocol !== 'https:' ||
        parsed.username ||
        parsed.password ||
        parsed.search ||
        parsed.hash ||
        (parsed.pathname !== '/' && parsed.pathname !== '') ||
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host.endsWith('.invalid') ||
        host.startsWith('preview-')
      ) {
        return { allowed: false, mode: 'none' };
      }
      return { allowed: true, mode: 'live', keyId, keySecret };
    } catch {
      return { allowed: false, mode: 'none' };
    }
  }

  return { allowed: false, mode: 'none' };
}

export async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyRazorpayPaymentSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
  keySecret: string;
}): Promise<boolean> {
  const expected = await hmacSha256Hex(params.keySecret, `${params.orderId}|${params.paymentId}`);
  return constantTimeEqual(expected.toLowerCase(), params.signature.trim().toLowerCase());
}

export async function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signature: string;
  webhookSecret: string;
}): Promise<boolean> {
  const expected = await hmacSha256Hex(params.webhookSecret, params.rawBody);
  return constantTimeEqual(expected.toLowerCase(), params.signature.trim().toLowerCase());
}

export async function createRazorpayOrder(params: {
  keyId: string;
  keySecret: string;
  amountMinor: number;
  currency: string;
  receipt: string;
  notes?: Record<string, string>;
  fetchImpl?: typeof fetch;
}): Promise<{ id: string; amount: number; currency: string; status: string }> {
  const fetchFn = params.fetchImpl ?? globalThis.fetch;
  const authToken = btoa(`${params.keyId}:${params.keySecret}`);
  const res = await fetchFn('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    redirect: 'manual',
    signal: AbortSignal.timeout(15000),
    headers: {
      Authorization: `Basic ${authToken}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      amount: params.amountMinor,
      currency: params.currency.toUpperCase(),
      receipt: params.receipt.slice(0, 40),
      notes: params.notes ?? {},
    }),
  });

  if (!res.ok) {
    throw new Error(`Razorpay order request failed (${res.status})`);
  }
  const parsed = (await res.json()) as { id?: string; amount?: number; currency?: string; status?: string; receipt?: string };
  if (typeof parsed.id !== 'string' || !/^order_[A-Za-z0-9_]+$/.test(parsed.id) ||
      !Number.isSafeInteger(parsed.amount) || parsed.amount !== params.amountMinor ||
      parsed.currency !== params.currency.toUpperCase() || parsed.status !== 'created' ||
      parsed.receipt !== params.receipt.slice(0, 40)) {
    throw new Error('Invalid or mismatched Razorpay order response');
  }
  return { id: parsed.id, amount: params.amountMinor, currency: parsed.currency, status: parsed.status };
}

export async function fetchRazorpayPayment(params: {
  keyId: string;
  keySecret: string;
  paymentId: string;
  fetchImpl?: typeof fetch;
}): Promise<{ id: string; order_id: string | null; amount: number; currency: string; status: string; method?: string }> {
  const fetchFn = params.fetchImpl ?? globalThis.fetch;
  const authToken = btoa(`${params.keyId}:${params.keySecret}`);
  const res = await fetchFn(`https://api.razorpay.com/v1/payments/${encodeURIComponent(params.paymentId)}`, {
    method: 'GET',
    redirect: 'manual',
    signal: AbortSignal.timeout(15000),
    headers: {
      Authorization: `Basic ${authToken}`,
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    throw new Error(`Razorpay payment lookup failed (${res.status})`);
  }
  return (await res.json()) as {
    id: string;
    order_id: string | null;
    amount: number;
    currency: string;
    status: string;
    method?: string;
  };
}
