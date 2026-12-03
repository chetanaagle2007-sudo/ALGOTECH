import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, FileText, Lock, ShieldCheck } from 'lucide-react';
import { SeoHead } from '@/components/SeoHead';
import { FormField } from '@/components/forms/FormField';
import { getInputBorderClass, inputBaseClasses } from '@/components/forms/formStyles';
import { PortalShell } from '@/components/portal/PortalShell';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { Button } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { apiFetch } from '@/lib/platformApi';
import { cn } from '@/lib/utils';

interface NdaRow {
  id: string;
  title: string;
  terms_version: string;
  signed_by_name: string;
  status: string;
  acknowledged_at: string | null;
}

interface TrustPolicies {
  business_display_name: string;
  cancellation_policy: string;
  refund_policy: string;
  ip_ownership_terms: string;
  confidentiality_terms: string;
  support_email: string;
}

export default function ClientTrustPage() {
  const [agreements, setAgreements] = useState<NdaRow[]>([]);
  const [policies, setPolicies] = useState<TrustPolicies | null>(null);
  const [signedName, setSignedName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async () => {
    const res = await apiFetch<{ agreements: NdaRow[]; policies: TrustPolicies | null }>('/api/client/nda');
    if (res.ok && res.data) {
      setAgreements(res.data.agreements);
      setPolicies(res.data.policies);
    }
    setLoadError(res.ok ? '' : res.message || 'Unable to load confidentiality terms.');
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    void apiFetch<{ agreements: NdaRow[]; policies: TrustPolicies | null }>('/api/client/nda').then((res) => {
      if (!active) return;
      if (res.ok && res.data) {
        setAgreements(res.data.agreements);
        setPolicies(res.data.policies);
      }
      setLoadError(res.ok ? '' : res.message || 'Unable to load confidentiality terms.');
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleAcknowledge = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setSubmitting(true);
    const res = await apiFetch('/api/client/nda', {
      method: 'POST',
      body: { signedByName: signedName },
    });
    setSubmitting(false);
    if (res.ok) {
      setSignedName('');
      setNotice('Confidentiality & Mutual NDA acknowledgement recorded.');
      await load();
    } else {
      setNotice(res.message || 'Unable to record acknowledgement.');
    }
  };

  return (
    <>
      <SeoHead title="Trust, Legal & NDA" description="Transparency terms and confidentiality workflow." path="/client/trust" noIndex />
      <PortalShell
        mode="client"
        title="Trust, Confidentiality & Terms"
        subtitle="Verified commercial policies, intellectual property ownership, and NDA acknowledgements"
      >
        {loading ? <p role="status" className="text-slate-muted">Loading current terms…</p> : loadError || !policies ? (
          <p role="alert" className="rounded-lg border border-rose-500/35 bg-navy p-4 text-rose-200">
            {loadError || 'Confirmed confidentiality terms are unavailable.'}
          </p>
        ) : <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            {[
              {
                title: 'Confidentiality & Non-Disclosure Terms',
                body: policies.confidentiality_terms,
                icon: Lock,
              },
              {
                title: 'Intellectual Property Ownership',
                body: policies.ip_ownership_terms,
                icon: ShieldCheck,
              },
              {
                title: 'Cancellation & Refund Policy',
                body: `${policies.cancellation_policy} ${policies.refund_policy}`.trim(),
                icon: FileText,
              },
            ].map((section) => {
              const Icon = section.icon;
              return (
                <SurfaceCard key={section.title}>
                  <div className="flex items-center gap-2.5 text-[#34D399]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <h2 className="font-display text-base font-semibold text-[#F8FAFC]">{section.title}</h2>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">{section.body}</p>
                </SurfaceCard>
              );
            })}
          </div>

          <div className="space-y-6 lg:col-span-5">
            <SurfaceCard>
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">Mutual NDA Acknowledgement</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">
                Record a timestamped confidentiality acknowledgement prior to sharing sensitive technical documents.
              </p>

              <form onSubmit={handleAcknowledge} className="mt-4 space-y-4">
                <FormField id="nda-name" label="Typed Authorized Name" required>
                  <input
                    id="nda-name"
                    type="text"
                    required
                    minLength={2}
                    value={signedName}
                    onChange={(e) => setSignedName(e.target.value)}
                    placeholder="Full legal name"
                    className={cn(inputBaseClasses, getInputBorderClass(false))}
                  />
                </FormField>
                {notice && (
                  <p role="status" className="flex items-center gap-1.5 text-sm text-emerald-bright">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {notice}
                  </p>
                )}
                <Button type="submit" size="md" variant="primary" disabled={submitting} className="w-full">
                  {submitting ? 'Recording...' : 'Acknowledge Confidentiality Terms'}
                </Button>
              </form>

              {agreements.length > 0 && (
                <div className="mt-6 border-t border-[#1E293B] pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">Recorded Acknowledgements</p>
                  <ul className="mt-2.5 space-y-2">
                    {agreements.map((ag) => (
                      <li key={ag.id} className="flex items-center justify-between gap-2 rounded-lg border border-[#1E293B] bg-[#090B10] px-3 py-2 text-xs">
                        <div>
                          <p className="font-medium text-[#F8FAFC]">{ag.signed_by_name}</p>
                          <p className="text-[#94A3B8]">
                            v{ag.terms_version} &middot; {ag.acknowledged_at ? new Date(ag.acknowledged_at).toLocaleDateString() : 'Pending'}
                          </p>
                        </div>
                        <StatusBadge status={ag.status} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </SurfaceCard>
          </div>
        </div>}
      </PortalShell>
    </>
  );
}
