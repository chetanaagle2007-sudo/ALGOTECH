import { useEffect, useState } from 'react';
import { formatMinorCurrency } from '../../../shared/platform';
import { SeoHead } from '@/components/SeoHead';
import { PortalShell } from '@/components/portal/PortalShell';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { Button } from '@/components/ui/Button';
import { inputBaseClasses, getInputBorderClass } from '@/components/forms/formStyles';
import { cn } from '@/lib/utils';
import { apiFetch } from '@/lib/platformApi';

interface PaymentRow {
  id: string;
  invoice_id: string;
  provider: string;
  provider_order_id: string | null;
  provider_payment_id: string | null;
  currency: string;
  amount_minor: number;
  status: string;
  receipt_number: string | null;
  created_at: string;
}

interface EventRow {
  id: string;
  provider_event_id: string;
  event_type: string;
  signature_verified: boolean;
  processed_at: string;
}

type Reservation = Pick<PaymentRow, 'id' | 'invoice_id' | 'provider_order_id' | 'amount_minor' | 'currency' | 'status'>;

function ReservationQueue({ onRecovered }: { onRecovered: () => void }) {
  const [rows, setRows] = useState<Reservation[]>([]);
  const [offset, setOffset] = useState(0);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [queueLoading, setQueueLoading] = useState(true);
  useEffect(() => {
    let active = true;
    void apiFetch<{ reservations: Reservation[] }>(`/api/admin/payments?view=unresolved&limit=20&offset=${offset}`).then((result) => {
      if (!active) return;
      setRows(result.data?.reservations ?? []);
      setError(result.ok ? '' : result.message ?? 'Unable to load reservations.');
      setQueueLoading(false);
    });
    return () => { active = false; };
  }, [offset, revision]);

  return (
    <SurfaceCard className="mb-6">
      <h2 className="font-display text-lg font-semibold">Unresolved Razorpay reservations</h2>
      <p role="status" className="mt-2 text-sm text-slate-muted">{error || message || (queueLoading ? 'Loading reservations…' : rows.length === 0 ? 'No reservations on this page.' : '')}</p>
      <ul className="divide-y divide-[#1E293B]">
        {rows.map((row) => (
          <li key={row.id} className="py-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={row.status} />
              <span>{formatMinorCurrency(row.amount_minor, row.currency)}</span>
              <span className="basis-full break-all font-mono text-xs text-slate-muted">A-{row.id}</span>
            </div>
            <form className="mt-4 grid grid-cols-1 items-end gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]" onSubmit={async (event) => {
              event.preventDefault();
              const input = new FormData(event.currentTarget);
              const providerPaymentId = String(input.get('providerPaymentId') ?? '').trim();
              setBusy(true);
              const result = await apiFetch('/api/admin/payments', {
                method: 'POST', body: { paymentId: row.id, orderId: String(input.get('orderId') ?? '').trim(),
                  ...(providerPaymentId ? { providerPaymentId } : {}) },
              });
              setBusy(false);
              setMessage(result.ok ? 'Provider order reconciled.' : result.message ?? 'Recovery requires review.');
              if (result.ok) {
                setQueueLoading(true);
                setRevision((value) => value + 1);
                onRecovered();
              }
            }}>
              <label className="text-sm text-slate-muted">Provider order ID <input name="orderId" required maxLength={120}
                defaultValue={row.provider_order_id ?? ''} className={cn(inputBaseClasses, getInputBorderClass(), 'mt-1')} /></label>
              <label className="text-sm text-slate-muted">Provider payment ID <input name="providerPaymentId" maxLength={120}
                className={cn(inputBaseClasses, getInputBorderClass(), 'mt-1')} /></label>
              <Button type="submit" disabled={busy} size="sm" variant="secondary">{busy ? 'Reconciling…' : 'Reconcile test-mode order'}</Button>
            </form>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex gap-3">
        <Button variant="outline" size="sm" disabled={offset === 0 || busy} onClick={() => { setQueueLoading(true); setOffset(offset - 20); }}>Previous</Button>
        <Button variant="outline" size="sm" disabled={rows.length < 20 || busy} onClick={() => { setQueueLoading(true); setOffset(offset + 20); }}>Next</Button>
      </div>
    </SurfaceCard>
  );
}

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [flags, setFlags] = useState({ razorpayConfigured: false, webhookConfigured: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const refresh = () => { setLoading(true); setRevision((value) => value + 1); };

  useEffect(() => {
    let active = true;
    void apiFetch<{
      payments: PaymentRow[];
      events: EventRow[];
      razorpayConfigured: boolean;
      webhookConfigured: boolean;
    }>('/api/admin/payments').then((res) => {
      if (!active) return;
      setError(res.ok ? '' : res.message || 'Unable to load payment records.');
      if (res.ok && res.data) {
        setPayments(res.data.payments);
        setEvents(res.data.events);
        setFlags({
          razorpayConfigured: res.data.razorpayConfigured,
          webhookConfigured: res.data.webhookConfigured,
        });
      }
      setLoading(false);
    });
    return () => { active = false; };
  }, [revision]);

  return (
    <>
      <SeoHead title="Admin Payments" description="Verified payments and webhooks." path="/admin/payments" noIndex />
      <PortalShell mode="admin" title="Payments & Webhook Events" subtitle="Verified provider transactions, deduplicated webhooks, and receipts">
        {error && <div className="mb-5 rounded-lg border border-rose-400/50 p-4">
          <p role="alert" className="mb-2 text-sm text-rose-200">{error}</p>
          <Button size="sm" variant="outline" onClick={refresh}>Retry payment records</Button>
        </div>}
        {!error && !loading && <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SurfaceCard className="p-4">
            <p className="text-xs text-[#94A3B8]">Razorpay Checkout API</p>
            <p className="mt-1 font-mono text-sm font-semibold text-[#F8FAFC]">
              {flags.razorpayConfigured ? 'Configured' : 'Disabled (Credentials missing)'}
            </p>
          </SurfaceCard>
          <SurfaceCard className="p-4">
            <p className="text-xs text-[#94A3B8]">Webhook HMAC Verification</p>
            <p className="mt-1 font-mono text-sm font-semibold text-[#F8FAFC]">
              {flags.webhookConfigured ? 'Configured' : 'Webhook secret missing'}
            </p>
          </SurfaceCard>
        </div>}

        <ReservationQueue onRecovered={refresh} />
        {!error && <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SurfaceCard>
            <h2 className="border-b border-[#1E293B] pb-3 font-display text-base font-semibold text-[#F8FAFC]">
              Payment Records
            </h2>
            {loading ? (
              <p className="py-8 text-center text-xs text-[#94A3B8]">Loading payments...</p>
            ) : payments.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#94A3B8]">No payment records created yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-[#1E293B] text-xs">
                {payments.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2 py-3">
                    <div>
                      <p className="font-mono font-semibold text-[#F8FAFC]">
                        {formatMinorCurrency(p.amount_minor, p.currency)}
                      </p>
                      <p className="text-[#94A3B8]">
                        {p.receipt_number || p.provider_order_id || p.id.slice(0, 8)}
                      </p>
                    </div>
                    <StatusBadge status={p.status} />
                  </li>
                ))}
              </ul>
            )}
          </SurfaceCard>

          <SurfaceCard>
            <h2 className="border-b border-[#1E293B] pb-3 font-display text-base font-semibold text-[#F8FAFC]">
              Immutable Webhook / Verification Log
            </h2>
            {loading ? <p role="status" className="py-8 text-sm text-slate-muted">Loading webhook events…</p> : events.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#94A3B8]">No webhook events processed yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-[#1E293B] text-xs">
                {events.map((ev) => (
                  <li key={ev.id} className="flex items-center justify-between gap-2 py-2.5">
                    <div>
                      <p className="font-mono text-[#F8FAFC]">{ev.event_type}</p>
                      <p className="font-mono text-[10px] text-[#94A3B8]">{ev.provider_event_id}</p>
                    </div>
                    <StatusBadge status={ev.signature_verified ? 'verified' : 'unverified'} />
                  </li>
                ))}
              </ul>
            )}
          </SurfaceCard>
        </div>}
      </PortalShell>
    </>
  );
}
