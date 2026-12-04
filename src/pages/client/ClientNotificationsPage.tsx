import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SeoHead } from '@/components/SeoHead';
import { PortalShell } from '@/components/portal/PortalShell';
import { Button } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { useAuth } from '@/contexts/useAuth';
import { apiFetch } from '@/lib/platformApi';

interface NotificationRow {
  id: string;
  type: string;
  title: string;
  body: string;
  link_path: string;
  read_at: string | null;
  created_at: string;
}

export default function ClientNotificationsPage({ mode = 'client' }: { mode?: 'client' | 'admin' }) {
  const { refreshNotificationsCount } = useAuth();
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const res = await apiFetch<{ notifications: NotificationRow[] }>('/api/notifications?limit=50');
    if (res.ok && res.data) setItems(res.data.notifications);
    setError(res.ok ? '' : res.message || 'Unable to load notifications.');
    setLoading(false);
    await refreshNotificationsCount();
  }, [refreshNotificationsCount]);

  useEffect(() => {
    let active = true;
    void apiFetch<{ notifications: NotificationRow[] }>('/api/notifications?limit=50').then((res) => {
      if (!active) return;
      if (res.ok && res.data) setItems(res.data.notifications);
      setError(res.ok ? '' : res.message || 'Unable to load notifications.');
      setLoading(false);
      void refreshNotificationsCount();
    });
    return () => {
      active = false;
    };
  }, [refreshNotificationsCount]);

  const markRead = async (id: string) => {
    const result = await apiFetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
    if (result.ok) await load();
    else setError(result.message || 'Unable to update notifications.');
  };

  return (
    <>
      <SeoHead title="Notifications" description="ALGOTECH portal alerts." path={`/${mode}/notifications`} noIndex />
      <PortalShell
        mode={mode}
        title="Notification Center"
        subtitle="Workspace updates for messages, proposals, milestones and billing"
        actions={
          <Button size="sm" variant="secondary" disabled={loading || !items.some((item) => !item.read_at)} onClick={() => void markRead('all')}>
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            Mark All Read
          </Button>
        }
      >
        <SurfaceCard>
          {error && <div className="mb-4 rounded-md border border-rose-400/45 p-3">
            <p role="alert" className="text-sm text-rose-200">{error}</p>
            <button type="button" className="min-h-11 text-sm text-emerald-bright underline" onClick={() => void load()}>Reload notifications</button>
          </div>}
          {loading ? (
            <p className="py-10 text-center text-sm text-[#94A3B8]">Loading notifications...</p>
          ) : items.length === 0 && !error ? (
            <div className="py-12 text-center">
              <Bell className="mx-auto h-8 w-8 text-[#94A3B8]" aria-hidden="true" />
              <p className="mt-3 text-sm text-[#94A3B8]">You have no notifications yet.</p>
            </div>
          ) : (
            <ul className="divide-y divide-[#1E293B]">
              {items.map((n) => (
                <li key={n.id} className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {!n.read_at && <span className="h-2 w-2 shrink-0 rounded-full bg-[#34D399]" />}
                      <p className="text-sm font-semibold text-[#F8FAFC]">{n.title}</p>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">{n.body}</p>
                    <p className="mt-1 font-mono text-[11px] text-slate-muted">
                      {new Date(n.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Link
                      to={n.link_path.startsWith(`/${mode}/`) && !n.link_path.includes('\\') ? n.link_path : `/${mode}/dashboard`}
                      className="inline-flex min-h-[44px] items-center rounded-lg border border-[#1E293B] bg-[#090B10] px-3 py-2 text-xs font-medium text-[#34D399] hover:border-[#10B981]/40"
                    >
                      Open
                    </Link>
                    {!n.read_at && (
                      <Button size="sm" variant="outline" onClick={() => void markRead(n.id)}>
                        Mark Read
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SurfaceCard>
      </PortalShell>
    </>
  );
}
