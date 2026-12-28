import { providerId, validMoney } from './paymentReconciliation.ts';

export async function verifyRecoveryOrder(
  payment: { id: string; invoice_id: string; client_id: string; amount_minor: number; currency: string },
  orderId: string,
  credentials: { keyId: string; keySecret: string },
  fetchImpl: typeof fetch = fetch,
  attemptedStatus?: 'authorized' | 'captured',
): Promise<boolean> {
  if (!providerId(orderId, 'order') || !validMoney(payment.amount_minor, payment.currency)) return false;
  const response = await fetchImpl(`https://api.razorpay.com/v1/orders/${orderId}`, {
    redirect: 'manual',
    signal: AbortSignal.timeout(15000),
    headers: {
      Authorization: `Basic ${btoa(`${credentials.keyId}:${credentials.keySecret}`)}`,
      Accept: 'application/json',
    },
  });
  if (!response.ok) return false;
  const order = await response.json() as {
    entity?: unknown; id?: unknown; amount?: unknown; currency?: unknown;
    receipt?: unknown; status?: unknown; attempts?: unknown; amount_paid?: unknown;
    notes?: { reservation_id?: unknown; invoice_id?: unknown; client_id?: unknown };
  } | null;
  return order?.entity === 'order' && order.id === orderId &&
    order.amount === payment.amount_minor && order.currency === payment.currency &&
    order.receipt === `A-${payment.id}` &&
    (attemptedStatus
      ? typeof order.attempts === 'number' && Number.isSafeInteger(order.attempts) && order.attempts > 0 &&
        (attemptedStatus === 'captured'
          ? order.status === 'paid' && order.amount_paid === payment.amount_minor
          : order.status === 'attempted' && order.amount_paid === 0)
      : order.status === 'created' && order.attempts === 0 && order.amount_paid === 0) &&
    order.notes?.reservation_id === payment.id &&
    order.notes?.invoice_id === payment.invoice_id && order.notes?.client_id === payment.client_id;
}
