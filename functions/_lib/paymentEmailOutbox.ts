import type { SupabaseClient } from '@supabase/supabase-js';
import { sendPaymentNotification, type NotificationEnv, type NotificationSendResult } from '../api/emailNotifications.ts';
import { formatMinorCurrency } from '../../shared/platform.ts';

export function paymentEmailOutcome(result: NotificationSendResult): 'accepted' | 'retry' | 'review' {
  if (result.sent && result.messageId && result.messageId.length <= 250) return 'accepted';
  return !result.sent && result.providerStatus === 429 ? 'retry' : 'review';
}

export async function dispatchPaymentEmail(db: SupabaseClient, env: NotificationEnv, correlationId: string) {
  const { data, error } = await db.rpc('claim_payment_email');
  if (error || !Array.isArray(data)) throw new Error('Email claim failed');
  const job = data[0];
  if (!job) return 'empty';
  let outcome: ReturnType<typeof paymentEmailOutcome> = 'review';
  let messageId: string | null = null;
  try {
    const result = await sendPaymentNotification({
      env, correlationId, recipientEmail: job.email ?? '',
      invoiceNumber: job.invoice_number, referenceId: job.receipt_number,
      amountFormatted: formatMinorCurrency(job.amount_minor, job.currency),
      paymentStatusLabel: 'captured',
    });
    outcome = paymentEmailOutcome(result);
    if (outcome === 'accepted') messageId = result.messageId ?? null;
  } catch {
    // Unknown delivery remains held for review.
  }
  const { data: finished, error: finishError } = await db.rpc('finish_payment_email', {
    p_claim_id: job.claim_id, p_outcome: outcome, p_message_id: messageId,
  });
  if (finishError || finished !== true) throw new Error('Email completion could not be recorded');
  return outcome;
}
