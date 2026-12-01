import { useEffect, useState } from 'react';
import { formatMinorCurrency } from '../../../shared/platform';
import { SeoHead } from '@/components/SeoHead';
import { PortalShell } from '@/components/portal/PortalShell';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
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

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [flags, setFlags] = useState({ razorpayConfigured: false, webhookConfigured: false });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void apiFetch<{
      payments: PaymentRow[];
      events: EventRow[];
      razorpayConfigured: boolean;
      webhookConfigured: boolean;
    }>('/api/admin/payments').then((res) => {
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
  }, []);

  return (
    <>
      <SeoHead title="Admin Payments" description="Verified payments and webhooks." path="/admin/payments" noIndex />
      <PortalShell mode="admin" title="Payments & Webhook Events" subtitle="Verified provider transactions, deduplicated webhooks, and receipts">
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SurfaceCard className="p-4">
            <p className="text-xs text-[#94A3B8]">Razorpay Checkout API</p>
            <p className="mt-1 font-mono text-sm font-semibold text-[#F8FAFC]">
              {flags.razorpayConfigured ? 'Configured' : 'Disabled (Credentials missing)'}
            </p>
          </SurfaceCard>
          <SurfaceCard className="p-4">
            <p className="text-xs text-[#94A3B8]">Webhook HMAC Verification</p>
            <p className="mt-1 font-mono text-sm font-semibold text-[#F8FAFC]">
              {flags.webhookConfigured ? 'Configured' : 'Disabled (RAZORPAY_WEBHOOK_SECRET missing)'}
            </p>
          </SurfaceCard>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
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
            {events.length === 0 ? (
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
        </div>
      </PortalShell>
    </>
  );
}
