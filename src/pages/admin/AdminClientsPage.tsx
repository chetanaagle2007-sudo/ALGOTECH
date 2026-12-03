import { useEffect, useState } from 'react';
import { SeoHead } from '@/components/SeoHead';
import { getInputBorderClass, inputBaseClasses } from '@/components/forms/formStyles';
import { PortalShell } from '@/components/portal/PortalShell';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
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

  useEffect(() => {
    void apiFetch<{ clients: ClientRow[] }>('/api/admin/clients?limit=100').then((res) => {
      if (res.ok && res.data) setClients(res.data.clients);
      else setError(res.message || 'Unable to load the client directory.');
      setLoading(false);
    });
  }, []);

  const filtered = clients.filter((c) =>
    `${c.full_name} ${c.email} ${c.company_name}`.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <>
      <SeoHead title="Admin Clients" description="Manage registered ALGOTECH clients." path="/admin/clients" noIndex />
      <PortalShell mode="admin" title="Client Directory" subtitle="Registered client accounts and server-verified roles">
        <SurfaceCard>
          <div className="mb-4 max-w-sm">
            <input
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
            <p role="alert" className="py-10 text-center text-sm text-rose-200">{error}</p>
          ) : filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-muted">{search ? 'No clients match this filter.' : 'No registered client profiles found.'}</p>
          ) : (
            <ScrollableTable label="Registered client accounts">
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
          )}
        </SurfaceCard>
      </PortalShell>
    </>
  );
}
