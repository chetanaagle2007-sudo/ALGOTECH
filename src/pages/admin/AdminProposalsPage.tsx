import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Download, Plus, Send } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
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

interface ProposalRow {
  id: string;
  client_id: string;
  title: string;
  current_version: number;
  status: string;
  currency: string;
  total_minor: number;
  estimated_delivery: string;
}

interface ClientOption {
  id: string;
  full_name: string;
  email: string;
}

export default function AdminProposalsPage() {
  const [searchParams] = useSearchParams();
  const sourceClient = searchParams.get('client') ?? '';
  const sourceEnquiry = searchParams.get('enquiry');
  const [proposals, setProposals] = useState<ProposalRow[]>([]);
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [clientId, setClientId] = useState(sourceClient);
  const [title, setTitle] = useState('');
  const [overview, setOverview] = useState('');
  const [scopeOfWork, setScopeOfWork] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [itemTitle, setItemTitle] = useState('Core System Design & Development');
  const [itemAmountMajor, setItemAmountMajor] = useState('');
  const [advanceAmountMajor, setAdvanceAmountMajor] = useState('');
  const [estimatedDelivery, setEstimatedDelivery] = useState('6 weeks');
  const [deliverablesText, setDeliverablesText] = useState('Source code repository\nDeployment & handover');
  const [milestoneTitle, setMilestoneTitle] = useState('Milestone 1 — Architecture & MVP');
  const [sendNow, setSendNow] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [pRes, cRes] = await Promise.all([
      apiFetch<{ proposals: ProposalRow[] }>('/api/proposals?limit=50'),
      apiFetch<{ clients: ClientOption[] }>('/api/admin/clients?limit=100'),
    ]);
    if (pRes.ok && pRes.data) setProposals(pRes.data.proposals);
    if (cRes.ok && cRes.data) setClients(cRes.data.clients);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.all([
      apiFetch<{ proposals: ProposalRow[] }>('/api/proposals?limit=50'),
      apiFetch<{ clients: ClientOption[] }>('/api/admin/clients?limit=100'),
    ]).then(([pRes, cRes]) => {
      if (!active) return;
      if (pRes.ok && pRes.data) setProposals(pRes.data.proposals);
      if (cRes.ok && cRes.data) setClients(cRes.data.clients);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setSaving(true);
    const totalMinor = Math.max(0, Math.round(Number(itemAmountMajor) * 100));
    const advanceMinor = Math.max(0, Math.round(Number(advanceAmountMajor) * 100));

    const res = await apiFetch('/api/admin/proposals', {
      method: 'POST',
      body: {
        clientId,
        enquiryId: clientId === sourceClient ? sourceEnquiry : null,
        title,
        overview,
        scopeOfWork,
        currency,
        estimatedDelivery,
        deliverables: deliverablesText.split('\n').map((s) => s.trim()).filter(Boolean),
        items: [{ title: itemTitle, quantity: 1, unitAmountMinor: totalMinor }],
        milestones: [{ title: milestoneTitle, deliverable: 'Verified deliverable', amountMinor: totalMinor }],
        advanceAmountMinor: advanceMinor,
        sendNow,
      },
    });
    setSaving(false);
    if (!res.ok) {
      setNotice(res.message || 'Unable to create proposal.');
      return;
    }
    setTitle('');
    setOverview('');
    setScopeOfWork('');
    setNotice('Proposal created successfully.');
    await load();
  };

  const handleSendDraft = async (id: string) => {
    const res = await apiFetch(`/api/admin/proposals/${id}`, {
      method: 'PATCH',
      body: { sendNow: true, bumpVersion: false },
    });
    if (res.ok) {
      setNotice('Proposal published in the client workspace.');
      await load();
    } else {
      setNotice(res.message || 'Unable to publish the proposal.');
    }
  };

  return (
    <>
      <SeoHead title="Admin Proposals" description="Create and manage client proposals." path="/admin/proposals" noIndex />
      <PortalShell mode="admin" title="Proposal Management" subtitle="Versioned scope, deliverables, pricing, and PDF export">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <SurfaceCard className="lg:col-span-5">
            <WorkspaceTask title="Create proposal" open={Boolean(sourceClient)}>
            <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
              <FormField id="prop-client" label="Client" required>
                <select
                  id="prop-client"
                  required
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className={cn(inputBaseClasses, getInputBorderClass(false))}
                >
                  <option value="">Select client...</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.full_name || c.email} ({c.email})
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField id="prop-title" label="Proposal Title" required>
                <input
                  id="prop-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Web Portal & API Build"
                  className={cn(inputBaseClasses, getInputBorderClass(false))}
                />
              </FormField>

              <FormField id="prop-overview" label="Overview" required>
                <textarea
                  id="prop-overview"
                  rows={2}
                  required
                  value={overview}
                  onChange={(e) => setOverview(e.target.value)}
                  className={cn(inputBaseClasses, getInputBorderClass(false))}
                />
              </FormField>

              <FormField id="prop-scope" label="Scope of Work" required>
                <textarea
                  id="prop-scope"
                  rows={3}
                  required
                  value={scopeOfWork}
                  onChange={(e) => setScopeOfWork(e.target.value)}
                  className={cn(inputBaseClasses, getInputBorderClass(false))}
                />
              </FormField>

              <div className="grid grid-cols-3 gap-2.5">
                <FormField id="prop-curr" label="Currency">
                  <select
                    id="prop-curr"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className={cn(inputBaseClasses, getInputBorderClass(false))}
                  >
                    {SUPPORTED_CURRENCIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </FormField>
                <FormField id="prop-amt" label="Amount (Major)">
                  <input
                    id="prop-amt"
                    type="number"
                    min="0"
                    value={itemAmountMajor}
                    onChange={(e) => setItemAmountMajor(e.target.value)}
                    className={cn(inputBaseClasses, getInputBorderClass(false))}
                  />
                </FormField>
                <FormField id="prop-adv" label="Advance">
                  <input
                    id="prop-adv"
                    type="number"
                    min="0"
                    value={advanceAmountMajor}
                    onChange={(e) => setAdvanceAmountMajor(e.target.value)}
                    className={cn(inputBaseClasses, getInputBorderClass(false))}
                  />
                </FormField>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <FormField id="prop-item" label="Primary Line Item">
                  <input
                    id="prop-item"
                    type="text"
                    value={itemTitle}
                    onChange={(e) => setItemTitle(e.target.value)}
                    className={cn(inputBaseClasses, getInputBorderClass(false))}
                  />
                </FormField>
                <FormField id="prop-eta" label="Est. Delivery" required>
                  <input
                    id="prop-eta"
                    type="text"
                    required
                    value={estimatedDelivery}
                    onChange={(e) => setEstimatedDelivery(e.target.value)}
                    className={cn(inputBaseClasses, getInputBorderClass(false))}
                  />
                </FormField>
              </div>

              <FormField id="prop-ms" label="Initial Milestone">
                <input
                  id="prop-ms"
                  type="text"
                  value={milestoneTitle}
                  onChange={(e) => setMilestoneTitle(e.target.value)}
                  className={cn(inputBaseClasses, getInputBorderClass(false))}
                />
              </FormField>

              <FormField id="prop-deliv" label="Deliverables (one per line)">
                <textarea
                  id="prop-deliv"
                  rows={2}
                  value={deliverablesText}
                  onChange={(e) => setDeliverablesText(e.target.value)}
                  className={cn(inputBaseClasses, getInputBorderClass(false))}
                />
              </FormField>

              <label className="flex min-h-[44px] items-center gap-2 text-xs text-[#F8FAFC]">
                <input
                  type="checkbox"
                  checked={sendNow}
                  onChange={(e) => setSendNow(e.target.checked)}
                  className="h-4 w-4 accent-[#10B981]"
                />
                Send to client immediately (uncheck to save draft)
              </label>


              <Button type="submit" size="md" variant="primary" disabled={saving} className="w-full">
                <Plus className="h-4 w-4" aria-hidden="true" />
                {saving ? 'Creating...' : 'Create Proposal'}
              </Button>
            </form>
            </WorkspaceTask>
            {notice && <p role="status" className="mt-3 text-sm text-ink">{notice}</p>}
          </SurfaceCard>

          <SurfaceCard className="lg:col-span-7">
            <h2 className="border-b border-[#1E293B] pb-3 font-display text-base font-semibold text-[#F8FAFC]">
              All Proposals
            </h2>
            {loading ? (
              <p className="py-10 text-center text-xs text-[#94A3B8]">Loading proposals...</p>
            ) : proposals.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#94A3B8]">No proposals created yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-[#1E293B]">
                {proposals.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={p.status} />
                        <span className="font-mono text-xs text-[#94A3B8]">v{p.current_version}</span>
                      </div>
                      <p className="mt-1 font-semibold text-[#F8FAFC]">{p.title}</p>
                      <p className="text-xs text-[#94A3B8]">
                        {formatMinorCurrency(p.total_minor, p.currency)} &middot; {p.estimated_delivery}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {p.status === 'accepted' && (
                        <Link className="inline-flex min-h-11 items-center text-sm text-emerald-bright underline underline-offset-4"
                          to={`/admin/projects?client=${p.client_id}&proposal=${p.id}`}>Create linked project</Link>
                      )}
                      {p.status === 'draft' && (
                        <Button size="sm" variant="primary" onClick={() => void handleSendDraft(p.id)}>
                          <Send className="h-3.5 w-3.5" aria-hidden="true" />
                          Send
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          void downloadAuthorizedPdf(
                            `/api/proposals/${p.id}/pdf`,
                            `ALGOTECH-Proposal-v${p.current_version}.pdf`,
                          ).then(setNotice)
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
