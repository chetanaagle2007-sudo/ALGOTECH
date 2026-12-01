import type { SupabaseClient } from '@supabase/supabase-js';
import { stripWrappingQuotes } from '../api/emailService.ts';
import type { PlatformEnv } from './supabase.ts';

export function hasRazorpayCheckoutConfig(env: PlatformEnv): boolean {
  return Boolean(stripWrappingQuotes(env.RAZORPAY_KEY_ID) && stripWrappingQuotes(env.RAZORPAY_KEY_SECRET));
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
  const parsed = (await res.json()) as { id?: string; amount?: number; currency?: string; status?: string };
  if (!parsed.id || typeof parsed.amount !== 'number') {
    throw new Error('Invalid Razorpay order response');
  }
  return {
    id: parsed.id,
    amount: parsed.amount,
    currency: parsed.currency || params.currency.toUpperCase(),
    status: parsed.status || 'created',
  };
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

/**
 * Recomputes verified invoice paid/refunded totals directly from persistent payment and refund rows.
 */
export async function syncInvoiceTotalsFromPayments(
  adminClient: SupabaseClient,
  invoiceId: string,
): Promise<{ status: string; paidMinor: number; refundedMinor: number } | null> {
  const { data: invoice } = await adminClient
    .from('invoices')
    .select('id, total_minor, status')
    .eq('id', invoiceId)
    .maybeSingle<{ id: string; total_minor: number; status: string }>();

  if (!invoice) return null;

  const [{ data: payments }, { data: refunds }] = await Promise.all([
    adminClient
      .from('payments')
      .select('amount_minor, status')
      .eq('invoice_id', invoiceId)
      .in('status', ['captured', 'partially_refunded', 'refunded']),
    adminClient
      .from('refunds')
      .select('amount_minor, status')
      .eq('invoice_id', invoiceId)
      .eq('status', 'processed'),
  ]);

  const paidMinor = (payments ?? []).reduce((sum, p) => sum + Number((p as { amount_minor: number }).amount_minor), 0);
  const refundedMinor = (refunds ?? []).reduce((sum, r) => sum + Number((r as { amount_minor: number }).amount_minor), 0);
  const netPaid = Math.max(0, paidMinor - refundedMinor);

  let nextStatus = invoice.status;
  if (invoice.status !== 'void') {
    if (refundedMinor > 0 && netPaid === 0 && paidMinor > 0) {
      nextStatus = 'refunded';
    } else if (netPaid >= Number(invoice.total_minor) && Number(invoice.total_minor) > 0) {
      nextStatus = 'paid';
    } else if (netPaid > 0) {
      nextStatus = 'partially_paid';
    } else {
      nextStatus = 'issued';
    }
  }

  await adminClient
    .from('invoices')
    .update({
      paid_minor: netPaid,
      refunded_minor: refundedMinor,
      status: nextStatus,
      paid_at: nextStatus === 'paid' ? new Date().toISOString() : null,
    })
    .eq('id', invoiceId);

  return { status: nextStatus, paidMinor: netPaid, refundedMinor };
}
