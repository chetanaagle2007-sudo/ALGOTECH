import { useEffect, useState } from 'react';
import { ArrowRight, Bell, FileCheck2, FolderKanban, MessageSquare, Receipt } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatMinorCurrency } from '../../../shared/platform';
import { SeoHead } from '@/components/SeoHead';
import { PortalShell } from '@/components/portal/PortalShell';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { LinkButton } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { useAuth } from '@/contexts/useAuth';
import { apiFetch } from '@/lib/platformApi';

interface DashboardProposal {
  id: string;
  title: string;
  current_version: number;
  status: string;
  total_minor: number;
  currency: string;
}

interface DashboardProject {
  id: string;
  title: string;
  status: string;
  progressPercent: number;
}

interface DashboardInvoice {
  id: string;
  invoice_number: string;
  status: string;
  total_minor: number;
  paid_minor: number;
  currency: string;
  due_date: string;
}

export default function ClientDashboardPage() {
  const { profile, unreadNotifications } = useAuth();
  const [loading, setLoading] = useState(true);
  const [incomplete, setIncomplete] = useState(false);
  const [revision, setRevision] = useState(0);
  const [proposals, setProposals] = useState<DashboardProposal[]>([]);
  const [projects, setProjects] = useState<DashboardProject[]>([]);
  const [invoices, setInvoices] = useState<DashboardInvoice[]>([]);
  const [conversationCount, setConversationCount] = useState(0);
  const [enquiryCount, setEnquiryCount] = useState(0);

  useEffect(() => {
    let active = true;
    void Promise.all([
      apiFetch<{ proposals: DashboardProposal[] }>('/api/proposals?limit=5'),
      apiFetch<{ projects: DashboardProject[] }>('/api/projects?limit=5'),
      apiFetch<{ invoices: DashboardInvoice[] }>('/api/invoices?limit=5'),
      apiFetch<{ conversations: Array<{ id: string }> }>('/api/messages?limit=10'),
      apiFetch<{ total: number }>('/api/client/enquiries?limit=1'),
    ]).then(([propRes, projRes, invRes, msgRes, enqRes]) => {
      if (!active) return;
      setIncomplete([propRes, projRes, invRes, msgRes, enqRes].some((response) => !response.ok));
      if (propRes.ok && propRes.data) setProposals(propRes.data.proposals);
      if (projRes.ok && projRes.data) setProjects(projRes.data.projects);
      if (invRes.ok && invRes.data) setInvoices(invRes.data.invoices);
      if (msgRes.ok && msgRes.data) setConversationCount(msgRes.data.conversations.length);
      if (enqRes.ok && enqRes.data) setEnquiryCount(enqRes.data.total);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [revision]);

  const pendingProposals = proposals.filter((p) => ['sent', 'viewed', 'changes_requested'].includes(p.status));
  const unpaidInvoices = invoices.filter((i) => ['issued', 'partially_paid', 'overdue'].includes(i.status));

  return (
    <>
      <SeoHead title="Client Dashboard" description="ALGOTECH client overview." path="/client/dashboard" noIndex />
      <PortalShell
        mode="client"
        title={`Welcome, ${profile?.full_name || 'Client'}`}
        subtitle={profile?.company_name ? `${profile.company_name} — Workspace Overview` : 'ALGOTECH Client Workspace'}
        actions={
          <LinkButton to="/quote" variant="primary" size="sm">
            New Quote Request
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </LinkButton>
        }
      >
        {incomplete && (
          <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-x-4 rounded-lg border border-amber-400/30 px-4 py-2 text-sm text-amber-300">
            <p>Some workspace summaries could not be loaded.</p>
            <button type="button" className="min-h-11 underline underline-offset-4" disabled={loading}
              onClick={() => { setLoading(true); setRevision((previous) => previous + 1); }}>
              {loading ? 'Retrying…' : 'Retry summaries'}
            </button>
          </div>
        )}
        {!loading && (pendingProposals.length > 0 || unpaidInvoices.length > 0) && (
          <section aria-labelledby="client-next-actions" className="mb-6 grid gap-3 rounded-lg border border-line border-l-emerald-bright bg-[#12212c] p-4 sm:grid-cols-[1fr_2fr] sm:items-center sm:p-5">
            <h2 id="client-next-actions" className="font-display text-xl font-semibold text-ink">Needs your attention</h2>
            <div className="flex flex-wrap gap-2">
              {pendingProposals.length > 0 && <LinkButton to="/client/proposals" variant="secondary" size="sm">Review proposals</LinkButton>}
              {unpaidInvoices.length > 0 && <LinkButton to="/client/invoices" variant="secondary" size="sm">View open invoices</LinkButton>}
            </div>
          </section>
        )}
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line xl:grid-cols-5">
          {[
            { label: 'Recent projects', value: projects.length, to: '/client/projects', icon: FolderKanban },
            { label: 'Recent pending proposals', value: pendingProposals.length, to: '/client/proposals', icon: FileCheck2 },
            { label: 'Recent open invoices', value: unpaidInvoices.length, to: '/client/invoices', icon: Receipt },
            { label: 'Recent conversations', value: conversationCount, to: '/client/messages', icon: MessageSquare },
            { label: 'Unread Alerts', value: unreadNotifications, to: '/client/notifications', icon: Bell },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <Link key={stat.label} to={stat.to} className="min-w-0 bg-panel p-4 transition-colors last:col-span-2 hover:bg-[#172e38] focus-visible:outline-offset-[-2px] sm:p-5 xl:last:col-span-1">
                <div className="flex items-start justify-between gap-2 text-slate-muted">
                  <span className="text-xs font-medium">{stat.label}</span>
                  <Icon className="size-4 shrink-0 text-emerald-bright" aria-hidden="true" />
                </div>
                <p className="mt-3 font-display text-2xl font-semibold text-ink tabular-nums">
                  {loading || (incomplete && stat.label !== 'Unread Alerts') ? '—' : stat.value}
                </p>
              </Link>
            );
          })}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Active Projects */}
          <SurfaceCard>
            <div className="flex items-center justify-between border-b border-[#1E293B] pb-3">
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">Your Projects</h2>
              <Link to="/client/projects" className="inline-flex min-h-[44px] items-center text-xs font-semibold text-[#34D399]">
                Open workspace &rarr;
              </Link>
            </div>
            {loading ? (
              <p className="py-8 text-center text-xs text-[#94A3B8]">Loading projects...</p>
            ) : projects.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-[#94A3B8]">No active project workspaces yet ({enquiryCount} recorded enquiries).</p>
                <LinkButton to="/quote" size="sm" variant="secondary" className="mt-4">
                  Submit Project Specification
                </LinkButton>
              </div>
            ) : (
              <ul className="mt-3 divide-y divide-[#1E293B]">
                {projects.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#F8FAFC]">{p.title}</p>
                      <p className="mt-0.5 text-xs text-[#94A3B8]">Milestone progress: {p.progressPercent}%</p>
                    </div>
                    <StatusBadge status={p.status} />
                  </li>
                ))}
              </ul>
            )}
          </SurfaceCard>

          {/* Pending Proposals & Open Invoices */}
          <SurfaceCard>
            <div className="flex items-center justify-between border-b border-[#1E293B] pb-3">
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">Proposals &amp; Billing</h2>
              <Link to="/client/invoices" className="inline-flex min-h-[44px] items-center text-xs font-semibold text-[#34D399]">
                View billing &rarr;
              </Link>
            </div>
            {loading ? (
              <p className="py-8 text-center text-xs text-[#94A3B8]">Loading billing records...</p>
            ) : proposals.length === 0 && invoices.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-[#94A3B8]">No proposals or invoices issued yet.</p>
                <LinkButton to="/client/messages" size="sm" variant="secondary" className="mt-4">
                  Message ALGOTECH Team
                </LinkButton>
              </div>
            ) : (
              <div className="mt-3 space-y-3">
                {proposals.slice(0, 3).map((prop) => (
                  <Link
                    key={prop.id}
                    to="/client/proposals"
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#1E293B] bg-[#090B10]/70 p-3 hover:border-[#10B981]/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#F8FAFC]">
                        {prop.title} <span className="font-mono text-xs text-[#94A3B8]">v{prop.current_version}</span>
                      </p>
                      <p className="text-xs text-[#94A3B8]">{formatMinorCurrency(prop.total_minor, prop.currency)}</p>
                    </div>
                    <StatusBadge status={prop.status} />
                  </Link>
                ))}
                {invoices.slice(0, 3).map((inv) => (
                  <Link
                    key={inv.id}
                    to="/client/invoices"
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#1E293B] bg-[#090B10]/70 p-3 hover:border-[#10B981]/40"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-[#F8FAFC]">{inv.invoice_number}</p>
                      <p className="text-xs text-[#94A3B8]">
                        Due {inv.due_date} &middot; {formatMinorCurrency(Math.max(0, inv.total_minor - inv.paid_minor), inv.currency)}
                      </p>
                    </div>
                    <StatusBadge status={inv.status} />
                  </Link>
                ))}
              </div>
            )}
          </SurfaceCard>
        </div>
      </PortalShell>
    </>
  );
}
