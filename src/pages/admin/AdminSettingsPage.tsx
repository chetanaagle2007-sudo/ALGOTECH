import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Download, ShieldCheck } from 'lucide-react';
import { SeoHead } from '@/components/SeoHead';
import { FormField } from '@/components/forms/FormField';
import { getInputBorderClass, inputBaseClasses } from '@/components/forms/formStyles';
import { PortalShell } from '@/components/portal/PortalShell';
import { Button } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { triggerCsvDownload } from '@/lib/csvExport';
import { apiFetch } from '@/lib/platformApi';
import { loadSupabaseClient } from '@/lib/supabaseClient';
import { cn } from '@/lib/utils';

export default function AdminSettingsPage() {
  const [businessDisplayName, setBusinessDisplayName] = useState('ALGOTECH');
  const [taxRegistrationLabel, setTaxRegistrationLabel] = useState('');
  const [taxRegistrationId, setTaxRegistrationId] = useState('');
  const [defaultTaxRateBps, setDefaultTaxRateBps] = useState('0');
  const [cancellationPolicy, setCancellationPolicy] = useState('');
  const [refundPolicy, setRefundPolicy] = useState('');
  const [ipOwnershipTerms, setIpOwnershipTerms] = useState('');
  const [integrations, setIntegrations] = useState<Record<string, boolean>>({});
  const [auditLogs, setAuditLogs] = useState<Array<{ id: string; action: string; target_type: string; created_at: string }>>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [billingReady, setBillingReady] = useState(false);
  const [readError, setReadError] = useState('');
  const [outboundPaused, setOutboundPaused] = useState<boolean | null>(null);
  const [auditSearch, setAuditSearch] = useState('');
  const [mfaQr, setMfaQr] = useState<string | null>(null);
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');

  const load = useCallback(async () => {
    const [setRes, logRes] = await Promise.all([
      apiFetch<{
        settings: {
          business_display_name?: string;
          tax_registration_label?: string;
          tax_registration_id?: string;
          default_tax_rate_bps?: number;
          cancellation_policy?: string;
          refund_policy?: string;
          ip_ownership_terms?: string;
        } | null;
        integrations: Record<string, boolean>;
        outboundPaused?: boolean;
      }>('/api/admin/settings'),
      apiFetch<{ logs: Array<{ id: string; action: string; target_type: string; created_at: string }> }>(
        '/api/admin/audit-logs?limit=25',
      ),
    ]);

    setBillingReady(Boolean(setRes.ok && setRes.data?.settings));
    setReadError(!setRes.ok || !setRes.data?.settings ? 'Billing settings are unavailable.' : !logRes.ok ? 'Audit records could not be loaded.' : '');
    if (setRes.ok && setRes.data) {
      setIntegrations(setRes.data.integrations);
      setOutboundPaused(setRes.data.outboundPaused ?? null);
      const s = setRes.data.settings;
      if (s) {
        setBusinessDisplayName(s.business_display_name || 'ALGOTECH');
        setTaxRegistrationLabel(s.tax_registration_label || '');
        setTaxRegistrationId(s.tax_registration_id || '');
        setDefaultTaxRateBps(String(s.default_tax_rate_bps ?? 0));
        setCancellationPolicy(s.cancellation_policy || '');
        setRefundPolicy(s.refund_policy || '');
        setIpOwnershipTerms(s.ip_ownership_terms || '');
      }
    }
    if (logRes.ok && logRes.data) {
      setAuditLogs(logRes.data.logs);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.all([
      apiFetch<{
        settings: {
          business_display_name?: string;
          tax_registration_label?: string;
          tax_registration_id?: string;
          default_tax_rate_bps?: number;
          cancellation_policy?: string;
          refund_policy?: string;
          ip_ownership_terms?: string;
        } | null;
        integrations: Record<string, boolean>;
          outboundPaused?: boolean;
      }>('/api/admin/settings'),
      apiFetch<{ logs: Array<{ id: string; action: string; target_type: string; created_at: string }> }>(
        '/api/admin/audit-logs?limit=25',
      ),
    ]).then(([setRes, logRes]) => {
      if (!active) return;
      setBillingReady(Boolean(setRes.ok && setRes.data?.settings));
      setReadError(!setRes.ok || !setRes.data?.settings ? 'Billing settings are unavailable.' : !logRes.ok ? 'Audit records could not be loaded.' : '');
      if (setRes.ok && setRes.data) {
        setIntegrations(setRes.data.integrations);
        setOutboundPaused(setRes.data.outboundPaused ?? null);
        const s = setRes.data.settings;
        if (s) {
          setBusinessDisplayName(s.business_display_name || 'ALGOTECH');
          setTaxRegistrationLabel(s.tax_registration_label || '');
          setTaxRegistrationId(s.tax_registration_id || '');
          setDefaultTaxRateBps(String(s.default_tax_rate_bps ?? 0));
          setCancellationPolicy(s.cancellation_policy || '');
          setRefundPolicy(s.refund_policy || '');
          setIpOwnershipTerms(s.ip_ownership_terms || '');
        }
      }
      if (logRes.ok && logRes.data) {
        setAuditLogs(logRes.data.logs);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!billingReady) return;
    setNotice(null);
    const res = await apiFetch('/api/admin/settings', {
      method: 'PATCH',
      body: {
        businessDisplayName,
        taxRegistrationLabel,
        taxRegistrationId,
        defaultTaxRateBps: Number(defaultTaxRateBps),
        cancellationPolicy,
        refundPolicy,
        ipOwnershipTerms,
      },
    });
    setNotice(res.ok ? 'Settings saved and audited.' : res.message || 'Unable to save settings.');
    if (res.ok) await load();
  };

  const handleEnrollMfa = async () => {
    const client = await loadSupabaseClient();
    if (!client) return;
    const { data, error } = await client.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'ALGOTECH Admin TOTP' });
    if (error || !data) {
      setNotice(error?.message || 'Unable to initialize MFA.');
      return;
    }
    setMfaFactorId(data.id);
    setMfaQr(data.totp.qr_code);
  };

  const handleVerifyMfa = async (e: FormEvent) => {
    e.preventDefault();
    const client = await loadSupabaseClient();
    if (!client || !mfaFactorId) return;
    const challenge = await client.auth.mfa.challenge({ factorId: mfaFactorId });
    if (challenge.error || !challenge.data) {
      setNotice(challenge.error?.message || 'MFA challenge failed.');
      return;
    }
    const verify = await client.auth.mfa.verify({
      factorId: mfaFactorId,
      challengeId: challenge.data.id,
      code: mfaCode.trim(),
    });
    if (verify.error) {
      setNotice(verify.error.message);
      return;
    }
    setMfaQr(null);
    setMfaCode('');
    setNotice('Administrator TOTP MFA verified and active.');
  };

  return (
    <>
      <SeoHead title="Admin Settings & Audit" description="Platform settings and audit trail." path="/admin/settings" noIndex />
      <PortalShell mode="admin" title="Settings, Security & Audit Logs" subtitle="Configurable invoice/tax terms, administrator MFA, and immutable audit history">
        {readError && <div className="mb-5 rounded-md border border-rose-400/45 p-4">
          <p role="alert" className="text-sm text-rose-200">{readError}</p>
          <Button variant="outline" size="sm" className="mt-2" onClick={() => void load()}>Reload settings and audit</Button>
        </div>}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-4">
          {outboundPaused !== null && <SurfaceCard className="p-4">
            <p className="text-sm text-slate-muted">Pages outbound delivery</p>
            <p className="mt-1 text-sm font-semibold text-ink">{outboundPaused ? 'Paused' : 'Pause inactive'}</p>
          </SurfaceCard>}
          {Object.entries(integrations).map(([key, enabled]) => (
            <SurfaceCard key={key} className="p-4">
              <p className="font-mono text-[11px] uppercase text-[#94A3B8]">{key}</p>
              <p className={cn('mt-1 font-mono text-sm font-bold', enabled ? 'text-[#34D399]' : 'text-amber-300')}>
                {enabled ? 'Configured' : 'Not Configured'}
              </p>
            </SurfaceCard>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <SurfaceCard className="lg:col-span-6">
            <h2 className="font-display text-base font-semibold text-[#F8FAFC]">Configurable Billing &amp; Commercial Policies</h2>
            <form onSubmit={handleSave} className="mt-4 space-y-3">
              <fieldset disabled={!billingReady} className="min-w-0 space-y-3">
              <FormField id="set-biz" label="Issuer Display Name">
                <input
                  id="set-biz"
                  type="text"
                  value={businessDisplayName}
                  onChange={(e) => setBusinessDisplayName(e.target.value)}
                  className={cn(inputBaseClasses, getInputBorderClass(false))}
                />
              </FormField>
              <div className="grid grid-cols-3 gap-2.5">
                <FormField id="set-taxlabel" label="Optional Tax Label">
                  <input
                    id="set-taxlabel"
                    type="text"
                    placeholder="Optional"
                    value={taxRegistrationLabel}
                    onChange={(e) => setTaxRegistrationLabel(e.target.value)}
                    className={cn(inputBaseClasses, getInputBorderClass(false))}
                  />
                </FormField>
                <FormField id="set-taxid" label="Optional Tax ID">
                  <input
                    id="set-taxid"
                    type="text"
                    placeholder="Blank if none"
                    value={taxRegistrationId}
                    onChange={(e) => setTaxRegistrationId(e.target.value)}
                    className={cn(inputBaseClasses, getInputBorderClass(false))}
                  />
                </FormField>
                <FormField id="set-taxbps" label="Default Tax (bps)">
                  <input
                    id="set-taxbps"
                    type="number"
                    min="0"
                    max="5000"
                    value={defaultTaxRateBps}
                    onChange={(e) => setDefaultTaxRateBps(e.target.value)}
                    className={cn(inputBaseClasses, getInputBorderClass(false))}
                  />
                </FormField>
              </div>
              <FormField id="set-cancel" label="Cancellation Policy">
                <textarea
                  id="set-cancel"
                  rows={2}
                  value={cancellationPolicy}
                  onChange={(e) => setCancellationPolicy(e.target.value)}
                  className={cn(inputBaseClasses, getInputBorderClass(false))}
                />
              </FormField>
              <FormField id="set-refund" label="Refund Policy">
                <textarea
                  id="set-refund"
                  rows={2}
                  value={refundPolicy}
                  onChange={(e) => setRefundPolicy(e.target.value)}
                  className={cn(inputBaseClasses, getInputBorderClass(false))}
                />
              </FormField>
              <FormField id="set-ip" label="IP Ownership Terms">
                <textarea
                  id="set-ip"
                  rows={2}
                  value={ipOwnershipTerms}
                  onChange={(e) => setIpOwnershipTerms(e.target.value)}
                  className={cn(inputBaseClasses, getInputBorderClass(false))}
                />
              </FormField>
              {notice && <p className="text-xs text-[#34D399]">{notice}</p>}
              <Button type="submit" size="md" variant="primary">Save Settings</Button>
              </fieldset>
            </form>
          </SurfaceCard>

          <div className="space-y-6 lg:col-span-6">
            <SurfaceCard>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[#34D399]">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <h2 className="font-display text-base font-semibold text-[#F8FAFC]">Administrator MFA (TOTP)</h2>
                </div>
                <Button size="sm" variant="secondary" onClick={() => void handleEnrollMfa()}>
                  Enroll TOTP MFA
                </Button>
              </div>
              {mfaQr && (
                <form onSubmit={handleVerifyMfa} className="mt-4 space-y-3">
                  <img src={mfaQr} alt="Scan authenticator QR code" className="h-36 w-36 rounded-lg bg-white p-2" />
                  <input
                    type="text"
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value)}
                    placeholder="Enter 6-digit authenticator code"
                    className={cn(inputBaseClasses, getInputBorderClass(false))}
                  />
                  <Button type="submit" size="sm" variant="primary">Verify MFA Factor</Button>
                </form>
              )}
            </SurfaceCard>

            <SurfaceCard>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                <h2 className="font-display text-base font-semibold text-ink">
                  Immutable Audit Trail
                </h2>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={auditLogs.length === 0}
                  onClick={() => triggerCsvDownload(
                    'algotech-audit-logs.csv',
                    ['ID', 'Action', 'Target Type', 'Created At'],
                    auditLogs
                      .filter((log) => `${log.action} ${log.target_type}`.toLowerCase().includes(auditSearch.trim().toLowerCase()))
                      .map((log) => [log.id, log.action, log.target_type, log.created_at]),
                  )}
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Export CSV
                </Button>
              </div>
              {auditLogs.length > 0 && (
                <div className="mt-3">
                  <input
                    type="search"
                    value={auditSearch}
                    onChange={(e) => setAuditSearch(e.target.value)}
                    aria-label="Filter loaded audit entries"
                    placeholder="Filter action or target…"
                    className={cn(inputBaseClasses, getInputBorderClass(false), 'text-xs')}
                  />
                </div>
              )}
              {(() => {
                const visibleLogs = auditLogs.filter((log) =>
                  `${log.action} ${log.target_type}`.toLowerCase().includes(auditSearch.trim().toLowerCase()),
                );
                if (auditLogs.length === 0) {
                  return <p className="py-6 text-center text-xs text-slate-muted">No audit entries recorded yet.</p>;
                }
                if (visibleLogs.length === 0) {
                  return <p className="py-6 text-center text-xs text-slate-muted">No audit entries match your filter.</p>;
                }
                return (
                  <ul className="mt-3 max-h-72 space-y-2 overflow-y-auto text-xs">
                    {visibleLogs.map((log) => (
                      <li key={log.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-obsidian px-3 py-2">
                        <span className="min-w-0 break-words font-mono text-ink">{log.action} ({log.target_type})</span>
                        <span className="text-slate-muted tabular-nums">{new Date(log.created_at).toLocaleString()}</span>
                      </li>
                    ))}
                  </ul>
                );
              })()}
            </SurfaceCard>
          </div>
        </div>
      </PortalShell>
    </>
  );
}
