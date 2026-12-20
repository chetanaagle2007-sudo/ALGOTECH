import { useEffect, useState } from 'react';
import {
  CheckSquare,
  CreditCard,
  FileCheck2,
  FolderKanban,
  Inbox,
  MessageSquare,
  Receipt,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatMinorCurrency } from '../../../shared/platform';
import { SeoHead } from '@/components/SeoHead';
import { PortalShell } from '@/components/portal/PortalShell';
import { LinkButton } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { ActionBanner, SkeletonList } from '@/components/ui/WorkspacePrimitives';
import { apiFetch } from '@/lib/platformApi';

interface OverviewMetrics {
  totalEnquiries: number;
  newEnquiries: number;
  registeredClients: number;
  activeConversations: number;
  unreadClientMessages: number;
  pendingProposals: number;
  acceptedProposals: number;
  activeProjects: number;
  completedProjects: number;
  pendingMilestones: number;
  pendingInvoices: number;
  confirmedPaymentCount: number;
  confirmedByCurrency: Record<string, number>;
  outstandingByCurrency: Record<string, number>;
}

interface AuditItem {
  id: string;
  action: string;
  target_type: string;
  created_at: string;
}

export default function AdminDashboardPage() {
  const [metrics, setMetrics] = useState<OverviewMetrics | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    void apiFetch<{ metrics: OverviewMetrics; recentAuditLogs: AuditItem[] }>('/api/admin/overview').then((res) => {
      if (!active) return;
      if (res.ok && res.data) {
        setMetrics(res.data.metrics);
        setAuditLogs(res.data.recentAuditLogs);
        setError(null);
      } else {
        setError(res.message || 'Unable to load admin metrics.');
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [revision]);

  const cards = metrics
    ? [
        { label: 'New / Total Enquiries', value: `${metrics.newEnquiries} / ${metrics.totalEnquiries}`, to: '/admin/enquiries', icon: Inbox },
        { label: 'Registered Clients', value: metrics.registeredClients, to: '/admin/clients', icon: Users },
        { label: 'Unread Client Messages', value: metrics.unreadClientMessages, to: '/admin/messages', icon: MessageSquare },
        { label: 'Pending / Accepted Proposals', value: `${metrics.pendingProposals} / ${metrics.acceptedProposals}`, to: '/admin/proposals', icon: FileCheck2 },
        { label: 'Active / Completed Projects', value: `${metrics.activeProjects} / ${metrics.completedProjects}`, to: '/admin/projects', icon: FolderKanban },
        { label: 'Pending Milestones', value: metrics.pendingMilestones, to: '/admin/projects', icon: CheckSquare },
        { label: 'Pending Invoices', value: metrics.pendingInvoices, to: '/admin/invoices', icon: Receipt },
        { label: 'Confirmed Payments', value: metrics.confirmedPaymentCount, to: '/admin/payments', icon: CreditCard },
      ]
    : [];

  const attentionItems = metrics
    ? [
        metrics.newEnquiries > 0 ? { label: `${metrics.newEnquiries} new enquir${metrics.newEnquiries === 1 ? 'y' : 'ies'}`, to: '/admin/enquiries' } : null,
        metrics.unreadClientMessages > 0 ? { label: `${metrics.unreadClientMessages} unread message${metrics.unreadClientMessages === 1 ? '' : 's'}`, to: '/admin/messages' } : null,
        metrics.pendingProposals > 0 ? { label: `${metrics.pendingProposals} pending proposal${metrics.pendingProposals === 1 ? '' : 's'}`, to: '/admin/proposals' } : null,
        metrics.pendingInvoices > 0 ? { label: `${metrics.pendingInvoices} open invoice${metrics.pendingInvoices === 1 ? '' : 's'}`, to: '/admin/invoices' } : null,
        metrics.pendingMilestones > 0 ? { label: `${metrics.pendingMilestones} open milestone${metrics.pendingMilestones === 1 ? '' : 's'}`, to: '/admin/projects' } : null,
      ].filter((item): item is { label: string; to: string } => Boolean(item))
    : [];

  return (
    <>
      <SeoHead title="Admin Overview" description="ALGOTECH administration dashboard." path="/admin/dashboard" noIndex />
      <PortalShell mode="admin" title="Operations overview" subtitle="Review intake, active delivery, and outstanding balances">
        {error && (
          <ActionBanner
            tone="error"
            className="mb-6"
            title={error}
            action={
              <button
                type="button"
                className="min-h-11 font-medium underline underline-offset-4"
                onClick={() => { setLoading(true); setError(null); setRevision((r) => r + 1); }}
              >
                Retry overview
              </button>
            }
          />
        )}

        {loading ? (
          <div role="status" aria-label="Loading operations overview">
            <SkeletonList rows={3} />
          </div>
        ) : metrics ? (
          <>
            {attentionItems.length > 0 && (
              <section aria-labelledby="admin-attention" className="studio-left-accent studio-surface mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl p-4 sm:p-5">
                <div className="pl-2">
                  <h2 id="admin-attention" className="font-display text-lg font-semibold text-ink">Action queue</h2>
                  <p className="mt-0.5 text-xs text-slate-muted">Live operational items requiring administrator review</p>
                </div>
                <div className="flex flex-wrap gap-2 pl-2 sm:pl-0">
                  {attentionItems.map((item) => (
                    <LinkButton key={item.label} to={item.to} variant="secondary" size="sm">
                      {item.label}
                    </LinkButton>
                  ))}
                </div>
              </section>
            )}

            <section aria-labelledby="admin-work-queue">
              <h2 id="admin-work-queue" className="mb-3 font-display text-xl font-semibold text-ink">Work queue</h2>
              <div className="studio-metric-strip grid-cols-2 lg:grid-cols-4">
                {cards.map((c) => {
                  const Icon = c.icon;
                  return (
                    <Link key={c.label} to={c.to} className="group min-w-0 bg-panel p-4 transition-colors hover:bg-panel-elevated focus-visible:outline-offset-[-2px] sm:p-5">
                      <div className="flex items-start justify-between gap-2 text-slate-muted">
                        <span className="text-xs font-medium">{c.label}</span>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald/25 bg-emerald/10 text-emerald-bright transition-colors group-hover:border-emerald/50">
                          <Icon className="size-4" aria-hidden="true" />
                        </span>
                      </div>
                      <p className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink tabular-nums">{c.value}</p>
                    </Link>
                  );
                })}
              </div>
            </section>

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
              <SurfaceCard variant="accent">
                <h2 className="border-b border-line pb-3 font-display text-xl font-semibold text-ink">
                  Verified ledger
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-line bg-obsidian p-4">
                    <p className="text-xs text-slate-muted">Gross captures before refunds</p>
                    {Object.keys(metrics.confirmedByCurrency).length === 0 ? (
                      <p className="mt-1 font-mono text-sm text-ink">None recorded</p>
                    ) : (
                      Object.entries(metrics.confirmedByCurrency).map(([curr, minor]) => (
                        <p key={curr} className="mt-1 font-mono text-lg font-bold text-emerald-bright tabular-nums">
                          {formatMinorCurrency(minor, curr)}
                        </p>
                      ))
                    )}
                  </div>
                  <div className="rounded-xl border border-line bg-obsidian p-4">
                    <p className="text-xs text-slate-muted">Outstanding Invoice Balances</p>
                    {Object.keys(metrics.outstandingByCurrency).length === 0 ? (
                      <p className="mt-1 font-mono text-sm text-ink">None pending</p>
                    ) : (
                      Object.entries(metrics.outstandingByCurrency).map(([curr, minor]) => (
                        <p key={curr} className="mt-1 font-mono text-lg font-bold text-amber-300 tabular-nums">
                          {formatMinorCurrency(minor, curr)}
                        </p>
                      ))
                    )}
                  </div>
                </div>
              </SurfaceCard>

              <SurfaceCard>
                <div className="flex items-center justify-between border-b border-line pb-3">
                  <h2 className="font-display text-base font-semibold text-ink">Recent Admin Audit Logs</h2>
                  <Link to="/admin/settings" className="inline-flex min-h-9 items-center text-xs font-semibold text-emerald-bright hover:underline">
                    Full logs &rarr;
                  </Link>
                </div>
                {auditLogs.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-muted">No administrative audit entries yet.</p>
                ) : (
                  <ul className="mt-3 divide-y divide-line text-xs">
                    {auditLogs.map((log) => (
                      <li key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                        <span className="min-w-0 break-words font-mono text-ink">{log.action}</span>
                        <span className="text-slate-muted tabular-nums">{new Date(log.created_at).toLocaleString()}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </SurfaceCard>
            </div>
          </>
        ) : null}
      </PortalShell>
    </>
  );
}
