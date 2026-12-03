import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CreditCard, Download, Receipt } from 'lucide-react';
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
  const [loading, setLoading] = useState(true);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    const res = await apiFetch<{ invoices: InvoiceRow[]; razorpayConfigured: boolean }>('/api/invoices');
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

  return (
    <>
      <SeoHead title="Invoices & Payments" description="View ALGOTECH invoices and payment receipts." path="/client/invoices" noIndex />
      <PortalShell mode="client" title="Invoices & Payments" subtitle="Downloadable invoices, verified payment receipts, and server-verified checkout">
        {!razorpayConfigured && !loading && (
          <SurfaceCard className="mb-6 border-amber-500/35 bg-amber-500/10 p-4">
            <div className="flex items-start gap-3 text-xs text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
              <span>
                Online Razorpay checkout is currently disabled because merchant credentials (
                <code className="text-[#34D399]">RAZORPAY_KEY_ID</code> / <code className="text-[#34D399]">RAZORPAY_KEY_SECRET</code>) are not configured on this server. Invoices and PDF statements remain active.
              </span>
            </div>
          </SurfaceCard>
        )}

        {statusNotice && (
          <SurfaceCard className="mb-6 border-[#10B981]/35 bg-[#10B981]/10 p-4 text-xs text-[#F8FAFC]">
            {statusNotice}
          </SurfaceCard>
        )}

        <SurfaceCard>
          {loading ? (
            <p className="py-10 text-center text-sm text-[#94A3B8]">Loading invoices...</p>
          ) : invoices.length === 0 ? (
            <div className="py-12 text-center">
              <Receipt className="mx-auto h-8 w-8 text-[#94A3B8]" aria-hidden="true" />
              <p className="mt-3 text-sm text-[#94A3B8]">No invoices have been issued to your account yet.</p>
            </div>
          ) : (
            <ScrollableTable label="Client invoices and actions">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#1E293B] text-xs uppercase text-[#94A3B8]">
                  <tr>
                    <th className="py-3 pr-4">Invoice</th>
                    <th className="py-3 pr-4">Total</th>
                    <th className="py-3 pr-4">Balance Due</th>
                    <th className="py-3 pr-4">Due Date</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E293B]">
                  {invoices.map((inv) => {
                    const remaining = Math.max(0, inv.total_minor - inv.paid_minor);
                    const payable = remaining > 0 && ['issued', 'partially_paid', 'overdue'].includes(inv.status);
                    return (
                      <tr key={inv.id}>
                        <td className="py-4 pr-4 font-mono text-xs font-semibold text-[#F8FAFC]">
                          {inv.invoice_number}
                          <span className="ml-2 text-[#94A3B8] uppercase">({inv.invoice_kind})</span>
                        </td>
                        <td className="py-4 pr-4 font-mono text-xs text-[#F8FAFC]">
                          {formatMinorCurrency(inv.total_minor, inv.currency)}
                        </td>
                        <td className="py-4 pr-4 font-mono text-xs text-[#34D399]">
                          {formatMinorCurrency(remaining, inv.currency)}
                        </td>
                        <td className="py-4 pr-4 text-xs text-[#94A3B8]">{inv.due_date}</td>
                        <td className="py-4 pr-4">
                          <StatusBadge status={inv.status} />
                        </td>
                        <td className="py-4 text-right">
                          <div className="inline-flex flex-wrap justify-end gap-2">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() =>
                                void downloadAuthorizedPdf(
                                  `/api/invoices/${inv.id}/pdf`,
                                  `${inv.invoice_number}.pdf`,
                                )
                              }
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                              PDF
                            </Button>
                            {payable && (
                              <Button
                                size="sm"
                                variant="primary"
                                disabled={!razorpayConfigured || payingId === inv.id}
                                onClick={() => void handlePayInvoice(inv)}
                              >
                                <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                                {payingId === inv.id ? 'Processing...' : razorpayConfigured ? 'Pay Now' : 'Checkout Disabled'}
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </ScrollableTable>
          )}
        </SurfaceCard>
      </PortalShell>
    </>
  );
}
