import { useEffect, useState } from 'react';
import {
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
import { SurfaceCard } from '@/components/ui/SurfaceCard';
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

  useEffect(() => {
    let active = true;
    void apiFetch<{ metrics: OverviewMetrics; recentAuditLogs: AuditItem[] }>('/api/admin/overview').then((res) => {
      if (!active) return;
      if (res.ok && res.data) {
        setMetrics(res.data.metrics);
        setAuditLogs(res.data.recentAuditLogs);
      } else {
        setError(res.message || 'Unable to load admin metrics.');
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const cards = metrics
    ? [
        { label: 'New / Total Enquiries', value: `${metrics.newEnquiries} / ${metrics.totalEnquiries}`, to: '/admin/enquiries', icon: Inbox },
        { label: 'Registered Clients', value: metrics.registeredClients, to: '/admin/clients', icon: Users },
        { label: 'Unread Client Messages', value: metrics.unreadClientMessages, to: '/admin/messages', icon: MessageSquare },
        { label: 'Pending / Accepted Proposals', value: `${metrics.pendingProposals} / ${metrics.acceptedProposals}`, to: '/admin/proposals', icon: FileCheck2 },
        { label: 'Active / Completed Projects', value: `${metrics.activeProjects} / ${metrics.completedProjects}`, to: '/admin/projects', icon: FolderKanban },
        { label: 'Pending Invoices', value: metrics.pendingInvoices, to: '/admin/invoices', icon: Receipt },
        { label: 'Confirmed Payments', value: metrics.confirmedPaymentCount, to: '/admin/payments', icon: CreditCard },
      ]
    : [];

  return (
    <>
      <SeoHead title="Admin Overview" description="ALGOTECH administration dashboard." path="/admin/dashboard" noIndex />
      <PortalShell mode="admin" title="Operations overview" subtitle="Review intake, active delivery, and outstanding balances">
        {error && (
          <SurfaceCard role="alert" className="mb-6 border-rose-500/35 bg-rose-500/10 p-4 text-sm text-rose-200">{error}</SurfaceCard>
        )}

        {loading ? (
          <p role="status" className="py-12 text-center text-sm text-slate-muted">Loading operations overview…</p>
        ) : metrics ? (
          <>
            <section aria-labelledby="admin-work-queue">
            <h2 id="admin-work-queue" className="mb-3 font-display text-xl font-semibold text-ink">Work queue</h2>
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line lg:grid-cols-4">
              {cards.map((c) => {
                const Icon = c.icon;
                return (
                  <Link key={c.label} to={c.to} className="min-w-0 bg-panel p-4 transition-colors last:col-span-2 hover:bg-[#172e38] focus-visible:outline-offset-[-2px] sm:p-5">
                    <div className="flex items-start justify-between gap-2 text-slate-muted">
                      <span className="text-xs font-medium">{c.label}</span>
                      <Icon className="size-4 shrink-0 text-emerald-bright" aria-hidden="true" />
                    </div>
                    <p className="mt-3 font-display text-2xl font-semibold text-ink tabular-nums">{c.value}</p>
                  </Link>
                );
              })}
            </div>
            </section>

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
              <SurfaceCard className="border-t-emerald-bright">
                <h2 className="border-b border-line pb-3 font-display text-xl font-semibold text-ink">
                  Verified ledger
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#1E293B] bg-[#090B10] p-4">
                    <p className="text-xs text-[#94A3B8]">Gross captures before refunds</p>
                    {Object.keys(metrics.confirmedByCurrency).length === 0 ? (
                      <p className="mt-1 font-mono text-sm text-[#F8FAFC]">None recorded</p>
                    ) : (
                      Object.entries(metrics.confirmedByCurrency).map(([curr, minor]) => (
                        <p key={curr} className="mt-1 font-mono text-lg font-bold text-[#34D399]">
                          {formatMinorCurrency(minor, curr)}
                        </p>
                      ))
                    )}
                  </div>
                  <div className="rounded-xl border border-[#1E293B] bg-[#090B10] p-4">
                    <p className="text-xs text-[#94A3B8]">Outstanding Invoice Balances</p>
                    {Object.keys(metrics.outstandingByCurrency).length === 0 ? (
                      <p className="mt-1 font-mono text-sm text-[#F8FAFC]">None pending</p>
                    ) : (
                      Object.entries(metrics.outstandingByCurrency).map(([curr, minor]) => (
                        <p key={curr} className="mt-1 font-mono text-lg font-bold text-amber-300">
                          {formatMinorCurrency(minor, curr)}
                        </p>
                      ))
                    )}
                  </div>
                </div>
              </SurfaceCard>

              <SurfaceCard>
                <div className="flex items-center justify-between border-b border-[#1E293B] pb-3">
                  <h2 className="font-display text-base font-semibold text-[#F8FAFC]">Recent Admin Audit Logs</h2>
                  <Link to="/admin/settings" className="inline-flex min-h-9 items-center text-xs font-semibold text-emerald-bright">
                    Full logs &rarr;
                  </Link>
                </div>
                {auditLogs.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#94A3B8]">No administrative audit entries yet.</p>
                ) : (
                  <ul className="mt-3 divide-y divide-[#1E293B] text-xs">
                    {auditLogs.map((log) => (
                      <li key={log.id} className="flex items-center justify-between gap-2 py-2.5">
                        <span className="min-w-0 break-words font-mono text-ink">{log.action}</span>
                        <span className="text-[#94A3B8]">{new Date(log.created_at).toLocaleString()}</span>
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
