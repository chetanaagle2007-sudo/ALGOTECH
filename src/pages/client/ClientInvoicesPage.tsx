import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CreditCard, Download, Receipt } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatMinorCurrency } from '../../../shared/platform';
import { SeoHead } from '@/components/SeoHead';
import { PortalShell } from '@/components/portal/PortalShell';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { Button } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { ScrollableTable } from '@/components/ui/ScrollableTable';
import { useAuth } from '@/contexts/useAuth';
import { apiFetch, downloadAuthorizedPdf } from '@/lib/platformApi';

interface InvoiceRow {
  id: string;
  invoice_number: string;
  invoice_kind: string;
  currency: string;
  subtotal_minor: number;
  tax_minor: number;
  total_minor: number;
  paid_minor: number;
  refunded_minor: number;
  due_date: string;
  status: string;
}

interface RazorpayWindow extends Window {
  Razorpay?: new (options: {
    key: string;
    amount: number;
    currency: string;
    name: string;
    description: string;
    order_id: string;
    prefill?: { name?: string; email?: string };
    handler: (resp: {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    }) => void;
    modal?: { ondismiss?: () => void };
  }) => { open: () => void };
}

function loadRazorpayCheckoutScript(): Promise<boolean> {
  return new Promise((resolve) => {
    const win = window as RazorpayWindow;
    if (win.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean((window as RazorpayWindow).Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function ClientInvoicesPage() {
  const { profile } = useAuth();
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [razorpayConfigured, setRazorpayConfigured] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    const res = await apiFetch<{ invoices: InvoiceRow[]; razorpayConfigured: boolean }>('/api/invoices');
    setLoadError(!res.ok);
    if (res.ok && res.data) {
      setInvoices(res.data.invoices);
      setRazorpayConfigured(res.data.razorpayConfigured);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    void apiFetch<{ invoices: InvoiceRow[]; razorpayConfigured: boolean }>('/api/invoices').then((res) => {
      if (!active) return;
      setLoadError(!res.ok);
      if (res.ok && res.data) {
        setInvoices(res.data.invoices);
        setRazorpayConfigured(res.data.razorpayConfigured);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handlePayInvoice = async (invoice: InvoiceRow) => {
    setStatusNotice(null);
    setPayingId(invoice.id);

    const orderRes = await apiFetch<{
      keyId: string;
      orderId: string;
      amountMinor: number;
      currency: string;
    }>('/api/payments/create-order', {
      method: 'POST',
      body: { invoiceId: invoice.id },
    });

    if (!orderRes.ok || !orderRes.data) {
      setPayingId(null);
      setStatusNotice(orderRes.message || 'Online checkout is unavailable right now.');
      return;
    }

    const loaded = await loadRazorpayCheckoutScript();
    const RazorpayCtor = (window as RazorpayWindow).Razorpay;
    if (!loaded || !RazorpayCtor) {
      setPayingId(null);
      setStatusNotice('Unable to load Razorpay Checkout script. Verify network/CSP settings.');
      return;
    }

    const instance = new RazorpayCtor({
      key: orderRes.data.keyId,
      amount: orderRes.data.amountMinor,
      currency: orderRes.data.currency,
      name: 'ALGOTECH',
      description: `Payment for ${invoice.invoice_number}`,
      order_id: orderRes.data.orderId,
      prefill: {
        name: profile?.full_name,
        email: profile?.email,
      },
      handler: (response) => {
        void (async () => {
          const verifyRes = await apiFetch<{ ok: boolean; paymentStatus: string; receiptNumber: string | null }>(
            '/api/payments/verify',
            {
              method: 'POST',
              body: response,
            },
          );
          setPayingId(null);
          if (verifyRes.ok && verifyRes.data) {
            setStatusNotice(
              `Server verified payment status: ${verifyRes.data.paymentStatus}${verifyRes.data.receiptNumber ? ` (Receipt ${verifyRes.data.receiptNumber})` : ''}.`,
            );
            await loadInvoices();
          } else {
            setStatusNotice(verifyRes.message || 'Server payment verification failed.');
          }
        })();
      },
      modal: {
        ondismiss: () => {
          setPayingId(null);
        },
      },
    });
    instance.open();
  };

  const renderInvoiceActions = (invoice: InvoiceRow, remaining: number) => (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="secondary" aria-label={`Download PDF for ${invoice.invoice_number}`}
        onClick={() => void downloadAuthorizedPdf(`/api/invoices/${invoice.id}/pdf`, `${invoice.invoice_number}.pdf`).then(setStatusNotice)}>
        <Download className="size-4 shrink-0" aria-hidden="true" />
        PDF
      </Button>
      {remaining > 0 && ['issued', 'partially_paid', 'overdue'].includes(invoice.status) && razorpayConfigured && (
        <Button size="sm" variant="primary" disabled={payingId === invoice.id} onClick={() => void handlePayInvoice(invoice)}>
          <CreditCard className="size-4 shrink-0" aria-hidden="true" />
          {payingId === invoice.id ? 'Processing...' : 'Pay Now'}
        </Button>
      )}
    </div>
  );

  return (
    <>
      <SeoHead title="Invoices & Payments" description="View ALGOTECH invoices and payment receipts." path="/client/invoices" noIndex />
      <PortalShell mode="client" title="Invoices & Payments" subtitle="Downloadable invoices, verified payment receipts, and server-verified checkout">
        <p className="mb-4 text-sm text-slate-muted">For cancellation, duplicate charges or refund requests, read the <Link to="/refund-policy" className="text-emerald-bright underline">Cancellation &amp; Refund Policy</Link>.</p>
        {!razorpayConfigured && !loading && !loadError && (
          <SurfaceCard className="mb-6 border-amber-500/35 bg-amber-500/10 p-4">
            <div className="flex items-start gap-3 text-xs text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
              <span>Online checkout is unavailable. You can still download invoices as PDFs.</span>
            </div>
          </SurfaceCard>
        )}

        {statusNotice && (
          <SurfaceCard className="mb-6 border-emerald/35 bg-emerald/10 p-4 text-xs text-ink">
            <p role="status">{statusNotice}</p>
          </SurfaceCard>
        )}

        {!loading && !loadError && invoices.length > 0 && (() => {
          const totalsByCurrency = invoices.reduce<Record<string, { total: number; paid: number; due: number }>>((acc, inv) => {
            const curr = inv.currency || 'INR';
            const prev = acc[curr] ?? { total: 0, paid: 0, due: 0 };
            prev.total += inv.total_minor;
            prev.paid += inv.paid_minor;
            prev.due += Math.max(0, inv.total_minor - inv.paid_minor);
            acc[curr] = prev;
            return acc;
          }, {});
          const entries = Object.entries(totalsByCurrency);
          return (
            <div className="studio-metric-strip mb-6 grid-cols-1 sm:grid-cols-3" aria-label="Invoice totals summary">
              <div className="min-w-0 bg-panel p-4 sm:p-5">
                <p className="text-xs font-medium text-slate-muted">Total Billed</p>
                <div className="mt-2 space-y-1 font-display text-2xl font-semibold tracking-tight text-ink tabular-nums">
                  {entries.map(([curr, vals]) => <p key={curr}>{formatMinorCurrency(vals.total, curr)}</p>)}
                </div>
              </div>
              <div className="min-w-0 bg-panel p-4 sm:p-5">
                <p className="text-xs font-medium text-slate-muted">Verified Paid</p>
                <div className="mt-2 space-y-1 font-display text-2xl font-semibold tracking-tight text-emerald-bright tabular-nums">
                  {entries.map(([curr, vals]) => <p key={curr}>{formatMinorCurrency(vals.paid, curr)}</p>)}
                </div>
              </div>
              <div className="min-w-0 bg-panel p-4 sm:p-5">
                <p className="text-xs font-medium text-slate-muted">Balance Due</p>
                <div className="mt-2 space-y-1 font-display text-2xl font-semibold tracking-tight text-ink tabular-nums">
                  {entries.map(([curr, vals]) => <p key={curr}>{formatMinorCurrency(vals.due, curr)}</p>)}
                </div>
              </div>
            </div>
          );
        })()}

        <SurfaceCard>
          {loading ? (
            <p className="py-10 text-center text-sm text-slate-muted">Loading invoices...</p>
          ) : loadError ? (
            <div className="space-y-3 py-6">
              <p role="alert">We couldn’t load your invoices.</p>
              <Button variant="secondary" onClick={() => void loadInvoices()}>Retry</Button>
            </div>
          ) : invoices.length === 0 ? (
            <div className="py-12 text-center">
              <Receipt className="mx-auto h-8 w-8 text-slate-muted" aria-hidden="true" />
              <p className="mt-3 text-sm text-slate-muted">No invoices have been issued to your account yet.</p>
            </div>
          ) : (
            <>
            <ul aria-label="Client invoices" className="divide-y divide-line md:hidden">
              {invoices.map((invoice) => {
                const remaining = Math.max(0, invoice.total_minor - invoice.paid_minor);
                return (
                  <li key={invoice.id} className="space-y-3 py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h2 className="min-w-0 break-words font-display font-semibold text-ink">{invoice.invoice_number}</h2>
                      <StatusBadge status={invoice.status} />
                    </div>
                    <dl className="grid grid-cols-2 gap-3 text-sm">
                      <div><dt className="text-slate-muted">Balance due</dt><dd className="mt-1 font-mono text-emerald-bright">{formatMinorCurrency(remaining, invoice.currency)}</dd></div>
                      <div><dt className="text-slate-muted">Invoice total</dt><dd className="mt-1 font-mono text-ink">{formatMinorCurrency(invoice.total_minor, invoice.currency)}</dd></div>
                      <div><dt className="text-slate-muted">Due date</dt><dd>{invoice.due_date || 'None set'}</dd></div>
                      <div><dt className="text-slate-muted">Type</dt><dd className="capitalize">{invoice.invoice_kind.replace(/_/g, ' ')}</dd></div>
                    </dl>
                    {renderInvoiceActions(invoice, remaining)}
                  </li>
                );
              })}
            </ul>
            <ScrollableTable label="Client invoices and actions" className="hidden md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line text-xs uppercase text-slate-muted">
                  <tr>
                    <th className="py-3 pr-4">Invoice</th>
                    <th className="py-3 pr-4">Total</th>
                    <th className="py-3 pr-4">Balance Due</th>
                    <th className="py-3 pr-4">Due Date</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {invoices.map((inv) => {
                    const remaining = Math.max(0, inv.total_minor - inv.paid_minor);
                    return (
                      <tr key={inv.id}>
                        <td className="py-4 pr-4 font-mono text-xs font-semibold text-ink">
                          {inv.invoice_number}
                          <span className="ml-2 text-slate-muted uppercase">({inv.invoice_kind})</span>
                        </td>
                        <td className="py-4 pr-4 font-mono text-xs text-ink">
                          {formatMinorCurrency(inv.total_minor, inv.currency)}
                        </td>
                        <td className="py-4 pr-4 font-mono text-xs text-emerald-bright">
                          {formatMinorCurrency(remaining, inv.currency)}
                        </td>
                        <td className="py-4 pr-4 text-xs text-slate-muted">{inv.due_date}</td>
                        <td className="py-4 pr-4">
                          <StatusBadge status={inv.status} />
                        </td>
                        <td className="py-4 text-right">
                          {renderInvoiceActions(inv, remaining)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </ScrollableTable>
            </>
          )}
        </SurfaceCard>
      </PortalShell>
    </>
  );
}
