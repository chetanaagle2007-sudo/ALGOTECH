import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Download, Plus } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { formatMinorCurrency, SUPPORTED_CURRENCIES } from '../../../shared/platform';
import { SeoHead } from '@/components/SeoHead';
import { FormField } from '@/components/forms/FormField';
import { getInputBorderClass, inputBaseClasses } from '@/components/forms/formStyles';
import { PortalShell } from '@/components/portal/PortalShell';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { Button } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { WorkspaceTask } from '@/components/portal/WorkspaceTask';
import { apiFetch, downloadAuthorizedPdf } from '@/lib/platformApi';
import { cn } from '@/lib/utils';

interface AdminInvoiceRow {
  id: string;
  invoice_number: string;
  invoice_kind: string;
  currency: string;
  total_minor: number;
  paid_minor: number;
  due_date: string;
  status: string;
}

export default function AdminInvoicesPage() {
  const [searchParams] = useSearchParams();
  const sourceClient = searchParams.get('client') ?? '';
  const sourceProject = searchParams.get('project');
  const [invoices, setInvoices] = useState<AdminInvoiceRow[]>([]);
  const [clients, setClients] = useState<Array<{ id: string; full_name: string; email: string }>>([]);
  const [clientId, setClientId] = useState(sourceClient);
  const [description, setDescription] = useState('Advance Engineering Milestone');
  const [amountMajor, setAmountMajor] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [invoiceKind, setInvoiceKind] = useState<'advance' | 'milestone' | 'balance' | 'full'>('advance');
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [issuing, setIssuing] = useState(false);
  const issuingRef = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [invRes, clientRes] = await Promise.all([
      apiFetch<{ invoices: AdminInvoiceRow[] }>('/api/invoices?limit=50'),
      apiFetch<{ clients: Array<{ id: string; full_name: string; email: string }> }>('/api/admin/clients?limit=100'),
    ]);
    if (invRes.ok && invRes.data) setInvoices(invRes.data.invoices);
    if (clientRes.ok && clientRes.data) setClients(clientRes.data.clients);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.all([
      apiFetch<{ invoices: AdminInvoiceRow[] }>('/api/invoices?limit=50'),
      apiFetch<{ clients: Array<{ id: string; full_name: string; email: string }> }>('/api/admin/clients?limit=100'),
    ]).then(([invRes, clientRes]) => {
      if (!active) return;
      if (invRes.ok && invRes.data) setInvoices(invRes.data.invoices);
      if (clientRes.ok && clientRes.data) setClients(clientRes.data.clients);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (issuingRef.current) return;
    issuingRef.current = true;
    setIssuing(true);
    setNotice(null);
    const unitAmountMinor = Math.max(0, Math.round(Number(amountMajor) * 100));
    const res = await apiFetch('/api/admin/invoices', {
      method: 'POST',
      body: {
        clientId,
        projectId: clientId === sourceClient ? sourceProject : null,
        invoiceKind,
        currency,
        items: [{ description, quantity: 1, unitAmountMinor }],
      },
    });
    if (res.ok) {
      setNotice('Invoice issued. It is available in the client workspace.');
      setAmountMajor('');
      await load();
    } else {
      setNotice(res.message || 'Unable to issue invoice.');
    }
    issuingRef.current = false;
    setIssuing(false);
  };

  return (
    <>
      <SeoHead title="Admin Invoices" description="Issue and manage client invoices." path="/admin/invoices" noIndex />
      <PortalShell mode="admin" title="Invoice Management" subtitle="Issue integer-minor-unit invoices with configurable tax and PDF receipts">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <SurfaceCard className="lg:col-span-4">
            <WorkspaceTask title="Issue invoice" open={Boolean(sourceClient)}>
            <form onSubmit={handleCreate} className="mt-4 space-y-3">
              <FormField id="inv-client" label="Client" required>
                <select
                  id="inv-client"
                  required
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className={cn(inputBaseClasses, getInputBorderClass(false))}
                >
                  <option value="">Select client...</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>{c.full_name || c.email}</option>
                  ))}
                </select>
              </FormField>
              <FormField id="inv-desc" label="Line Item Description" required>
                <input
                  id="inv-desc"
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className={cn(inputBaseClasses, getInputBorderClass(false))}
                />
              </FormField>
              <div className="grid grid-cols-2 gap-2.5">
                <FormField id="inv-kind" label="Kind">
                  <select
                    id="inv-kind"
                    value={invoiceKind}
                    onChange={(e) => setInvoiceKind(e.target.value as typeof invoiceKind)}
                    className={cn(inputBaseClasses, getInputBorderClass(false))}
                  >
                    <option value="advance">Advance</option>
                    <option value="milestone">Milestone</option>
                    <option value="balance">Balance</option>
                    <option value="full">Full</option>
                  </select>
                </FormField>
                <FormField id="inv-curr" label="Currency">
                  <select
                    id="inv-curr"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className={cn(inputBaseClasses, getInputBorderClass(false))}
                  >
                    {SUPPORTED_CURRENCIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </FormField>
              </div>
              <FormField id="inv-amt" label="Amount (Major Units)" required>
                <input
                  id="inv-amt"
                  type="number"
                  min="1"
                  required
                  value={amountMajor}
                  onChange={(e) => setAmountMajor(e.target.value)}
                  className={cn(inputBaseClasses, getInputBorderClass(false))}
                />
              </FormField>
              <Button type="submit" size="md" variant="primary" className="w-full" disabled={issuing}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                {issuing ? 'Issuing…' : 'Issue Invoice'}
              </Button>
            </form>
            </WorkspaceTask>
            {notice && <p role="status" className="mt-3 text-sm text-ink">{notice}</p>}
          </SurfaceCard>

          <SurfaceCard className="lg:col-span-8">
            <h2 className="border-b border-[#1E293B] pb-3 font-display text-base font-semibold text-[#F8FAFC]">
              Issued Invoices
            </h2>
            {loading ? (
              <p className="py-10 text-center text-xs text-[#94A3B8]">Loading invoices...</p>
            ) : invoices.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#94A3B8]">No invoices created yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-[#1E293B]">
                {invoices.map((inv) => (
                  <li key={inv.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                    <div>
                      <p className="font-mono font-semibold text-[#F8FAFC]">{inv.invoice_number}</p>
                      <p className="text-[#94A3B8]">
                        {formatMinorCurrency(inv.total_minor, inv.currency)} &middot; Due {inv.due_date}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={inv.status} />
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          void downloadAuthorizedPdf(`/api/invoices/${inv.id}/pdf`, `${inv.invoice_number}.pdf`).then(setNotice)
                        }
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        PDF
                      </Button>
                    </div>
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
