import type { SupabaseClient } from '@supabase/supabase-js';

export interface ReconciliationInput {
  p_event_id: string;
  p_event_type: string;
  p_actor_id: string | null;
  p_order_id: string | null;
  p_provider_payment_id: string;
  p_amount_minor: number;
  p_currency: string;
  p_status: string;
  p_refund_id: string | null;
  p_method: string;
}

export interface ReconciliationResult {
  deduplicated: boolean;
  paymentStatus: string;
  receiptNumber: string | null;
  invoiceStatus: string;
  firstCapture: boolean;
  requiresReview: boolean;
}

export function providerId(value: unknown, prefix: 'pay' | 'order' | 'rfnd'): value is string {
  return typeof value === 'string' && value.length <= 120 && new RegExp(`^${prefix}_[A-Za-z0-9_]+$`).test(value);
}

export function validMoney(amount: unknown, currency: unknown): amount is number {
  return typeof amount === 'number' && Number.isSafeInteger(amount) && amount > 0 &&
    typeof currency === 'string' && /^[A-Z]{3}$/.test(currency);
}

export async function reconcilePaymentEvent(db: SupabaseClient, args: ReconciliationInput): Promise<ReconciliationResult | null> {
  try {
    const { data, error } = await db.rpc('reconcile_razorpay_event', { ...args });
    if (error || !data || typeof data !== 'object' || Array.isArray(data)) return null;
    const result = data as ReconciliationResult;
    if (typeof result.deduplicated !== 'boolean' || typeof result.firstCapture !== 'boolean' ||
        typeof result.requiresReview !== 'boolean' ||
        !['created','pending','failed','authorized','captured','partially_refunded','refunded'].includes(result.paymentStatus) ||
        !['draft','issued','partially_paid','paid','overdue','void','refunded'].includes(result.invoiceStatus) ||
        !(result.receiptNumber === null || typeof result.receiptNumber === 'string')) return null;
    return result;
  } catch {
    return null;
  }
}

// Bound the raw signed body before decoding; never reserialize before HMAC verification.
export async function readWebhookBody(request: Request): Promise<string> {
  const limit = 256 * 1024;
  const reader = request.body?.getReader();
  if (!reader) return '';
  const bytes = new Uint8Array(limit);
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (length + value.byteLength > limit) {
        await reader.cancel();
        throw new Error('Webhook body too large');
      }
      bytes.set(value, length);
      length += value.byteLength;
    }
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes.subarray(0,length));
  } finally {
    reader.releaseLock();
  }
}
