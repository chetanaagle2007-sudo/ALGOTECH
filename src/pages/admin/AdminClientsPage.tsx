import { useEffect, useState } from 'react';
import { SeoHead } from '@/components/SeoHead';
import { getInputBorderClass, inputBaseClasses } from '@/components/forms/formStyles';
import { PortalShell } from '@/components/portal/PortalShell';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { Button } from '@/components/ui/Button';
import { ScrollableTable } from '@/components/ui/ScrollableTable';
import { apiFetch } from '@/lib/platformApi';
import { cn } from '@/lib/utils';

interface ClientRow {
  id: string;
  email: string;
  full_name: string;
  company_name: string;
  country: string;
  role: string;
  created_at: string;
}

export default function AdminClientsPage() {
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    void apiFetch<{ clients: ClientRow[] }>('/api/admin/clients?limit=100').then((res) => {
      if (!active) return;
      if (res.ok && res.data) {
        setClients(res.data.clients);
        setError('');
      }
      else setError(res.message || 'Unable to load the client directory.');
      setLoading(false);
    });
    return () => { active = false; };
  }, [revision]);

  const filtered = clients.filter((c) =>
    `${c.full_name} ${c.email} ${c.company_name}`.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <>
      <SeoHead title="Admin Clients" description="Manage registered ALGOTECH clients." path="/admin/clients" noIndex />
      <PortalShell mode="admin" title="Client Directory" subtitle="Registered client accounts and server-verified roles">
        <SurfaceCard>
          <div className="mb-4 max-w-sm">
            <label htmlFor="client-directory-filter" className="mb-2 block text-sm font-medium text-ink">Filter loaded clients</label>
            <input
              id="client-directory-filter"
              type="search"
              aria-label="Filter client directory"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter clients..."
              className={cn(inputBaseClasses, getInputBorderClass(false))}
            />
          </div>

          {loading ? (
            <p className="py-10 text-center text-sm text-[#94A3B8]">Loading clients...</p>
          ) : error ? (
            <div className="space-y-3 py-6">
              <p role="alert" className="text-sm text-rose-200">{error}</p>
              <Button size="sm" variant="secondary" onClick={() => { setLoading(true); setRevision((value) => value + 1); }}>Retry client directory</Button>
            </div>
          ) : filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-muted">{search ? 'No clients match this filter.' : 'No registered client profiles found.'}</p>
          ) : (
            <>
            <ul className="divide-y divide-line md:hidden" aria-label="Registered client accounts">
              {filtered.map((client) => (
                <li key={client.id} className="py-4 first:pt-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="break-all font-semibold text-ink">{client.full_name || client.email}</p>
                    <StatusBadge status={client.role} />
                  </div>
                  <p className="mt-1 break-all text-sm text-slate-muted">{client.email}</p>
                  <p className="mt-1 text-sm text-slate-muted">{client.company_name || 'No company recorded'} · Joined {new Date(client.created_at).toLocaleDateString()}</p>
                </li>
              ))}
            </ul>
            <ScrollableTable label="Registered client accounts" className="hidden md:block">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#1E293B] uppercase text-[#94A3B8]">
                  <tr>
                    <th className="py-3 pr-4">Name</th>
                    <th className="py-3 pr-4">Email</th>
                    <th className="py-3 pr-4">Company</th>
                    <th className="py-3 pr-4">Role</th>
                    <th className="py-3">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E293B] text-[#F8FAFC]">
                  {filtered.map((c) => (
                    <tr key={c.id}>
                      <td className="py-3 pr-4 font-semibold">{c.full_name || '—'}</td>
                      <td className="py-3 pr-4 text-[#94A3B8]">{c.email}</td>
                      <td className="py-3 pr-4 text-[#94A3B8]">{c.company_name || '—'}</td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={c.role} />
                      </td>
                      <td className="py-3 font-mono text-[#94A3B8]">{new Date(c.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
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
