import { useEffect, useState } from 'react';
import { ArrowRight, Bell, FileCheck2, FolderKanban, MessageSquare, Receipt } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatMinorCurrency } from '../../../shared/platform';
import { SeoHead } from '@/components/SeoHead';
import { PortalShell } from '@/components/portal/PortalShell';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { LinkButton } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { ActionBanner, ProgressBar, SkeletonList } from '@/components/ui/WorkspacePrimitives';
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
          <ActionBanner
            tone="warning"
            className="mb-4"
            title="Some workspace summaries could not be loaded."
            action={
              <button type="button" className="min-h-11 font-medium underline underline-offset-4" disabled={loading}
                onClick={() => { setLoading(true); setRevision((previous) => previous + 1); }}>
                {loading ? 'Retrying…' : 'Retry summaries'}
              </button>
            }
          />
        )}
        {!loading && (pendingProposals.length > 0 || unpaidInvoices.length > 0) && (
          <section aria-labelledby="client-next-actions" className="studio-left-accent studio-surface mb-6 grid gap-3 rounded-xl p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-5">
            <div className="pl-2">
              <h2 id="client-next-actions" className="font-display text-lg font-semibold text-ink sm:text-xl">Needs your attention</h2>
              <p className="mt-1 text-xs text-slate-muted sm:text-sm">
                {[
                  pendingProposals.length > 0 ? `${pendingProposals.length} pending proposal${pendingProposals.length === 1 ? '' : 's'}` : null,
                  unpaidInvoices.length > 0 ? `${unpaidInvoices.length} open invoice${unpaidInvoices.length === 1 ? '' : 's'}` : null,
                ].filter(Boolean).join(' · ')}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 pl-2 sm:pl-0">
              {pendingProposals.length > 0 && <LinkButton to="/client/proposals" variant="secondary" size="sm">Review proposals</LinkButton>}
              {unpaidInvoices.length > 0 && <LinkButton to="/client/invoices" variant="secondary" size="sm">View open invoices</LinkButton>}
            </div>
          </section>
        )}
        <div className="studio-metric-strip grid-cols-2 xl:grid-cols-5">
          {[
            { label: 'Recent projects', value: projects.length, to: '/client/projects', icon: FolderKanban },
            { label: 'Recent pending proposals', value: pendingProposals.length, to: '/client/proposals', icon: FileCheck2 },
            { label: 'Recent open invoices', value: unpaidInvoices.length, to: '/client/invoices', icon: Receipt },
            { label: 'Recent conversations', value: conversationCount, to: '/client/messages', icon: MessageSquare },
            { label: 'Unread Alerts', value: unreadNotifications, to: '/client/notifications', icon: Bell },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <Link key={stat.label} to={stat.to} className="group min-w-0 bg-panel p-4 transition-colors last:col-span-2 hover:bg-panel-elevated focus-visible:outline-offset-[-2px] sm:p-5 xl:last:col-span-1">
                <div className="flex items-start justify-between gap-2 text-slate-muted">
                  <span className="text-xs font-medium">{stat.label}</span>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald/25 bg-emerald/10 text-emerald-bright transition-colors group-hover:border-emerald/50">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink tabular-nums">
                  {loading || (incomplete && stat.label !== 'Unread Alerts') ? '—' : stat.value}
                </p>
              </Link>
            );
          })}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Active Projects */}
          <SurfaceCard>
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h2 className="font-display text-base font-semibold text-ink">Your Projects</h2>
              <Link to="/client/projects" className="inline-flex min-h-[44px] items-center text-xs font-semibold text-emerald-bright hover:underline">
                Open workspace &rarr;
              </Link>
            </div>
            {loading ? (
              <SkeletonList rows={2} />
            ) : projects.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-slate-muted">No active project workspaces yet ({enquiryCount} recorded enquiries).</p>
                <LinkButton to="/quote" size="sm" variant="secondary" className="mt-4">
                  Submit Project Specification
                </LinkButton>
              </div>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {projects.map((p) => (
                  <li key={p.id} className="space-y-2 py-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <p className="min-w-0 truncate text-sm font-semibold text-ink">{p.title}</p>
                      <StatusBadge status={p.status} />
                    </div>
                    <div className="flex items-center gap-3">
                      <ProgressBar value={p.progressPercent} label={`Progress for ${p.title}`} />
                      <span className="shrink-0 font-mono text-xs text-emerald-bright tabular-nums">{p.progressPercent}%</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </SurfaceCard>

          {/* Pending Proposals & Open Invoices */}
          <SurfaceCard>
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h2 className="font-display text-base font-semibold text-ink">Proposals &amp; Billing</h2>
              <Link to="/client/invoices" className="inline-flex min-h-[44px] items-center text-xs font-semibold text-emerald-bright">
                View billing &rarr;
              </Link>
            </div>
            {loading ? (
              <p className="py-8 text-center text-xs text-slate-muted">Loading billing records...</p>
            ) : proposals.length === 0 && invoices.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-slate-muted">No proposals or invoices issued yet.</p>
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
                    className="flex items-center justify-between gap-3 rounded-xl border border-line bg-canvas p-3 hover:border-emerald/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">
                        {prop.title} <span className="font-mono text-xs text-slate-muted">v{prop.current_version}</span>
                      </p>
                      <p className="text-xs text-slate-muted">{formatMinorCurrency(prop.total_minor, prop.currency)}</p>
                    </div>
                    <StatusBadge status={prop.status} />
                  </Link>
                ))}
                {invoices.slice(0, 3).map((inv) => (
                  <Link
                    key={inv.id}
                    to="/client/invoices"
                    className="flex items-center justify-between gap-3 rounded-xl border border-line bg-canvas p-3 hover:border-emerald/40"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-ink">{inv.invoice_number}</p>
                      <p className="text-xs text-slate-muted">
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
