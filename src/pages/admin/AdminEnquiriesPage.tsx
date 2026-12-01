import { useCallback, useEffect, useState } from 'react';
import { SeoHead } from '@/components/SeoHead';
import { getInputBorderClass, inputBaseClasses } from '@/components/forms/formStyles';
import { PortalShell } from '@/components/portal/PortalShell';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { apiFetch } from '@/lib/platformApi';
import { cn } from '@/lib/utils';

interface EnquiryRow {
  id: string;
  form_type: 'contact' | 'quote';
  full_name: string;
  email: string;
  company_name: string;
  service_required: string;
  subject_or_title: string;
  details: string;
  currency: string | null;
  budget_range: string;
  status: string;
  created_at: string;
}

export default function AdminEnquiriesPage() {
  const [enquiries, setEnquiries] = useState<EnquiryRow[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await apiFetch<{ enquiries: EnquiryRow[] }>('/api/admin/enquiries?limit=50');
    if (res.ok && res.data) setEnquiries(res.data.enquiries);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    void apiFetch<{ enquiries: EnquiryRow[] }>('/api/admin/enquiries?limit=50').then((res) => {
      if (!active) return;
      if (res.ok && res.data) setEnquiries(res.data.enquiries);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const updateStatus = async (enquiryId: string, status: string) => {
    await apiFetch('/api/admin/enquiries', {
      method: 'PATCH',
      body: { enquiryId, status },
    });
    await load();
  };

  const filtered = enquiries.filter((e) =>
    `${e.full_name} ${e.email} ${e.subject_or_title} ${e.service_required}`.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <>
      <SeoHead title="Admin Enquiries" description="Manage incoming enquiries." path="/admin/enquiries" noIndex />
      <PortalShell mode="admin" title="Enquiries Queue" subtitle="Contact and Quote enquiries submitted across ALGOTECH">
        <SurfaceCard>
          <div className="mb-4 max-w-sm">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search enquiries..."
              className={cn(inputBaseClasses, getInputBorderClass(false))}
            />
          </div>

          {loading ? (
            <p className="py-10 text-center text-sm text-[#94A3B8]">Loading enquiries...</p>
          ) : filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#94A3B8]">No matching enquiries recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {filtered.map((item) => (
                <div key={item.id} className="rounded-xl border border-[#1E293B] bg-[#090B10] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={item.status} />
                        <span className="font-mono text-[11px] uppercase text-[#34D399]">{item.form_type}</span>
                        {item.service_required && (
                          <span className="text-xs text-[#94A3B8]">{item.service_required}</span>
                        )}
                      </div>
                      <h2 className="mt-1.5 font-display text-base font-semibold text-[#F8FAFC]">
                        {item.subject_or_title}
                      </h2>
                      <p className="text-xs text-[#94A3B8]">
                        {item.full_name} &lt;{item.email}&gt;{item.company_name ? ` · ${item.company_name}` : ''}
                        {item.budget_range ? ` · ${item.currency || ''} ${item.budget_range}` : ''}
                      </p>
                    </div>

                    <select
                      aria-label={`Status for ${item.subject_or_title}`}
                      value={item.status}
                      onChange={(e) => void updateStatus(item.id, e.target.value)}
                      className="min-h-[44px] rounded-xl border border-[#1E293B] bg-[#101827] px-3 py-2 text-xs text-[#F8FAFC]"
                    >
                      <option value="new">New</option>
                      <option value="under_review">Under Review</option>
                      <option value="converted">Converted</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-xs leading-relaxed text-[#94A3B8]">{item.details}</p>
                </div>
              ))}
            </div>
          )}
        </SurfaceCard>
      </PortalShell>
    </>
  );
}
