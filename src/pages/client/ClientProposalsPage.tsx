import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Download, FileCheck2, MessageSquareWarning, XCircle } from 'lucide-react';
import { formatMinorCurrency } from '../../../shared/platform';
import { SeoHead } from '@/components/SeoHead';
import { getInputBorderClass, inputBaseClasses } from '@/components/forms/formStyles';
import { PortalShell } from '@/components/portal/PortalShell';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { Button } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { ScrollableTable } from '@/components/ui/ScrollableTable';
import { apiFetch, downloadAuthorizedPdf } from '@/lib/platformApi';
import { cn } from '@/lib/utils';

interface ProposalSummary {
  id: string;
  title: string;
  current_version: number;
  status: string;
  currency: string;
  total_minor: number;
  advance_amount_minor: number;
  estimated_delivery: string;
  expires_at: string | null;
}

interface ProposalDetail extends ProposalSummary {
  overview: string;
  scope_of_work: string;
  deliverables: string[];
  technologies: string[];
  subtotal_minor: number;
  discount_minor: number;
  tax_minor: number;
  payment_terms: string;
  conditions: string;
  accepted_version: number | null;
  accepted_at: string | null;
}

export default function ClientProposalsPage() {
  const [proposals, setProposals] = useState<ProposalSummary[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [detail, setDetail] = useState<{
    proposal: ProposalDetail;
    items: Array<{ id: string; title: string; quantity: number; unit_amount_minor: number; line_total_minor: number }>;
    milestones: Array<{ id: string; title: string; deliverable: string; amount_minor: number; due_offset_days: number | null }>;
    acceptances: Array<{ id: string; proposal_version: number; decision: string; note: string; decided_at: string }>;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState('');
  const [acting, setActing] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    setLoading(true);
    const res = await apiFetch<{ proposals: ProposalSummary[] }>('/api/proposals');
    if (res.ok && res.data) {
      setProposals(res.data.proposals);
      if (res.data.proposals.length > 0 && !selectedId) {
        setSelectedId(res.data.proposals[0].id);
      }
    }
    setLoading(false);
  }, [selectedId]);

  const loadDetail = useCallback(async (id: string) => {
    if (!id) return;
    const res = await apiFetch<NonNullable<typeof detail>>(`/api/proposals/${id}`);
    if (res.ok && res.data) setDetail(res.data);
  }, []);

  useEffect(() => {
    let active = true;
    void apiFetch<{ proposals: ProposalSummary[] }>('/api/proposals').then((res) => {
      if (!active) return;
      if (res.ok && res.data) {
        setProposals(res.data.proposals);
        if (res.data.proposals.length > 0) {
          setSelectedId((prev) => prev || res.data!.proposals[0].id);
        }
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    void apiFetch<NonNullable<typeof detail>>(`/api/proposals/${selectedId}`).then((res) => {
      if (active && res.ok && res.data) setDetail(res.data);
    });
    return () => {
      active = false;
    };
  }, [selectedId]);

  const handleDecision = async (action: 'accept' | 'reject' | 'request-changes') => {
    if (!detail) return;
    setFeedback(null);
    setActing(true);
    const res = await apiFetch(`/api/proposals/${detail.proposal.id}/${action}`, {
      method: 'POST',
      body: {
        version: detail.proposal.current_version,
        note: note.trim(),
      },
    });
    setActing(false);
    if (!res.ok) {
      setFeedback(res.message || 'Unable to record proposal response.');
      return;
    }
    setNote('');
    setFeedback('Your version-verified response has been recorded.');
    await Promise.all([loadList(), loadDetail(detail.proposal.id)]);
  };

  const canAct =
    detail && ['sent', 'viewed', 'changes_requested'].includes(detail.proposal.status);

  return (
    <>
      <SeoHead title="Proposals" description="Review and respond to ALGOTECH proposals." path="/client/proposals" noIndex />
      <PortalShell mode="client" title="Project Proposals" subtitle="Formal scope, pricing, milestones, PDF export, and versioned approval">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <SurfaceCard className="p-4 lg:col-span-4">
            <h2 className="border-b border-[#1E293B] pb-3 font-display text-sm font-semibold uppercase tracking-wider text-[#F8FAFC]">
              Your Proposals
            </h2>
            {loading ? (
              <p className="py-8 text-center text-xs text-[#94A3B8]">Loading proposals...</p>
            ) : proposals.length === 0 ? (
              <div className="py-10 text-center">
                <FileCheck2 className="mx-auto h-7 w-7 text-[#94A3B8]" aria-hidden="true" />
                <p className="mt-2 text-xs text-[#94A3B8]">No proposals have been sent to your account yet.</p>
              </div>
            ) : (
              <ul className="mt-3 space-y-2">
                {proposals.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(p.id)}
                      className={cn(
                        'flex min-h-[44px] w-full cursor-pointer flex-col items-start rounded-xl border p-3 text-left transition-colors',
                        selectedId === p.id
                          ? 'border-[#10B981]/45 bg-[#10B981]/10'
                          : 'border-[#1E293B] bg-[#090B10]/80 hover:border-[#334155]',
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-[#F8FAFC]">{p.title}</span>
                        <StatusBadge status={p.status} />
                      </div>
                      <span className="mt-1 font-mono text-xs text-[#94A3B8]">
                        v{p.current_version} &middot; {formatMinorCurrency(p.total_minor, p.currency)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </SurfaceCard>

          <SurfaceCard className="lg:col-span-8">
            {!detail ? (
              <p className="py-12 text-center text-sm text-[#94A3B8]">Select a proposal to review specifications and pricing.</p>
            ) : (
              <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1E293B] pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={detail.proposal.status} />
                      <span className="font-mono text-xs text-[#94A3B8]">Version {detail.proposal.current_version}</span>
                    </div>
                    <h2 className="mt-2 font-display text-2xl font-bold text-[#F8FAFC]">{detail.proposal.title}</h2>
                    <p className="mt-1 text-xs text-[#94A3B8]">
                      Estimated delivery: {detail.proposal.estimated_delivery}
                      {detail.proposal.expires_at ? ` · Expires ${detail.proposal.expires_at.slice(0, 10)}` : ''}
                    </p>
                  </div>

                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      void downloadAuthorizedPdf(
                        `/api/proposals/${detail.proposal.id}/pdf`,
                        `ALGOTECH-Proposal-v${detail.proposal.current_version}.pdf`,
                      ).then(setFeedback)
                    }
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Download PDF
                  </Button>
                </div>

                {feedback && <p role="status" className="text-sm text-ink">{feedback}</p>}

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#34D399]">Overview</h3>
                  <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[#94A3B8]">{detail.proposal.overview}</p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#34D399]">Scope of Work</h3>
                  <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[#94A3B8]">{detail.proposal.scope_of_work}</p>
                </div>

                {detail.items.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#34D399]">Pricing Breakdown</h3>
                    <ScrollableTable label="Proposal line items" className="mt-2 rounded-xl border border-[#29384c] bg-obsidian">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-[#1E293B] text-[#94A3B8]">
                          <tr>
                            <th className="px-4 py-2.5">Item</th>
                            <th className="px-4 py-2.5">Qty</th>
                            <th className="px-4 py-2.5 text-right">Line Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1E293B] text-[#F8FAFC]">
                          {detail.items.map((item) => (
                            <tr key={item.id}>
                              <td className="px-4 py-2.5">{item.title}</td>
                              <td className="px-4 py-2.5 font-mono">{item.quantity}</td>
                              <td className="px-4 py-2.5 text-right font-mono">
                                {formatMinorCurrency(item.line_total_minor, detail.proposal.currency)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </ScrollableTable>
                    <div className="mt-3 flex flex-wrap justify-between gap-2 text-sm">
                      <span className="text-[#94A3B8]">
                        Advance on acceptance:{' '}
                        <strong className="text-[#F8FAFC]">
                          {formatMinorCurrency(detail.proposal.advance_amount_minor, detail.proposal.currency)}
                        </strong>
                      </span>
                      <span className="font-semibold text-[#34D399]">
                        Total: {formatMinorCurrency(detail.proposal.total_minor, detail.proposal.currency)}
                      </span>
                    </div>
                  </div>
                )}

                {detail.milestones.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#34D399]">Milestones</h3>
                    <ul className="mt-2 space-y-2">
                      {detail.milestones.map((m) => (
                        <li key={m.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#1E293B] bg-[#090B10] px-4 py-2.5 text-xs">
                          <div>
                            <p className="font-semibold text-[#F8FAFC]">{m.title}</p>
                            {m.deliverable && <p className="text-[#94A3B8]">{m.deliverable}</p>}
                          </div>
                          <span className="font-mono text-[#34D399]">
                            {formatMinorCurrency(m.amount_minor, detail.proposal.currency)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {canAct && (
                  <div className="space-y-3 rounded-xl border border-[#1E293B] bg-[#090B10]/80 p-4">
                    <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
                      Respond to Proposal v{detail.proposal.current_version}
                    </h3>
                    <p className="text-sm text-slate-muted">Review the proposal and the <Link to="/terms" className="text-emerald-bright underline">terms</Link> and <Link to="/delivery-policy" className="text-emerald-bright underline">delivery policy</Link> before responding.</p>
                    <textarea
                      rows={2}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Optional acceptance note (required if rejecting or requesting changes)..."
                      className={cn(inputBaseClasses, getInputBorderClass(false))}
                    />
                    <div className="flex flex-wrap gap-2.5">
                      <Button size="md" variant="primary" disabled={acting} onClick={() => void handleDecision('accept')}>
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Accept v{detail.proposal.current_version}
                      </Button>
                      <Button size="md" variant="secondary" disabled={acting} onClick={() => void handleDecision('request-changes')}>
                        <MessageSquareWarning className="h-4 w-4" aria-hidden="true" />
                        Request Changes
                      </Button>
                      <Button size="md" variant="outline" disabled={acting} onClick={() => void handleDecision('reject')}>
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        Reject
                      </Button>
                    </div>
                  </div>
                )}

                {detail.acceptances.length > 0 && (
                  <div className="border-t border-[#1E293B] pt-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">Immutable Decision Log</h3>
                    <ul className="mt-2 space-y-1.5 text-xs text-[#94A3B8]">
                      {detail.acceptances.map((a) => (
                        <li key={a.id}>
                          <span className="font-mono text-[#F8FAFC]">v{a.proposal_version}</span> —{' '}
                          <strong className="capitalize text-[#34D399]">{a.decision.replace('_', ' ')}</strong> on{' '}
                          {new Date(a.decided_at).toLocaleString()} {a.note ? `(${a.note})` : ''}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </SurfaceCard>
        </div>
      </PortalShell>
    </>
  );
}
