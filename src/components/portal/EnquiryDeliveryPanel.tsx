import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/platformApi';

interface Delivery {
  enquiry_id: string;
  queued_at: string;
  claimed_at: string | null;
  attempts: number;
  next_attempt_at: string | null;
  review_required: boolean;
  accepted_at: string | null;
}

export function EnquiryDeliveryPanel() {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ revision: number; deliveries: Delivery[]; error: string }>();

  useEffect(() => {
    let active = true;
    void apiFetch<{ deliveries: Delivery[] }>('/api/admin/enquiries?view=email-outbox&limit=25').then((response) => {
      if (!active) return;
      setResult({
        revision,
        deliveries: response.ok ? response.data?.deliveries ?? [] : [],
        error: response.ok ? '' : response.message || 'Unable to load enquiry email records.',
      });
    });
    return () => { active = false; };
  }, [revision]);

  const loading = result?.revision !== revision;
  return (
    <section aria-label="Enquiry email delivery" aria-busy={loading} className="mb-5 rounded-lg border border-slate-800 bg-[#0d1522] p-4 sm:p-6">
      <div className="flex flex-wrap justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-semibold text-ink">Enquiry email delivery</h2>
          <p className="mt-1 text-sm text-slate-muted">Latest 25 outbox records. Provider acceptance confirms receipt by the email service.</p>
        </div>
        <button type="button" disabled={loading} onClick={() => setRevision((current) => current + 1)}
          className="min-h-11 text-sm font-semibold text-emerald-bright underline underline-offset-4 disabled:text-slate-muted">
          Refresh email delivery
        </button>
      </div>
      {loading ? <p role="status" className="mt-4 text-sm text-slate-muted">Loading email delivery…</p> : result.error ? (
        <p role="alert" className="mt-4 text-sm text-red-300">{result.error}</p>
      ) : result.deliveries.length === 0 ? (
        <p className="mt-4 text-sm text-slate-muted">No enquiry email records found.</p>
      ) : (
        <ul className="mt-4 divide-y divide-slate-800">
          {result.deliveries.map((delivery) => {
            const status = delivery.accepted_at ? 'Accepted by provider' : delivery.review_required ? 'Needs operator review'
              : delivery.claimed_at ? 'Claimed for processing' : delivery.attempts && delivery.next_attempt_at ? 'Retry scheduled' : 'Queued';
            return (
              <li key={delivery.enquiry_id} className="grid gap-1 py-3 text-sm sm:grid-cols-[1fr_auto]">
                <span className="font-medium text-ink">{status}</span>
                <span className="text-slate-muted">Attempts: {delivery.attempts}</span>
                <span className="break-all font-mono text-xs text-slate-muted">Enquiry {delivery.enquiry_id}</span>
                <time dateTime={delivery.queued_at} className="text-xs text-slate-muted">{new Date(delivery.queued_at).toLocaleString()}</time>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
