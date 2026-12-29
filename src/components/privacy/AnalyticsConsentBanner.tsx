import { ShieldCheck, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAnalyticsConsent } from '@/contexts/AnalyticsConsentContext';
import { isEligiblePublicAnalyticsRoute } from '@/lib/analytics';

export function AnalyticsConsentBanner() {
  const { pathname } = useLocation();
  const {
    consent,
    isHydrated,
    isPreferencesOpen,
    acceptAnalytics,
    rejectAnalytics,
    closePreferences,
  } = useAnalyticsConsent();

  if (!isHydrated) return null;
  if (!isEligiblePublicAnalyticsRoute(pathname)) return null;
  if (consent !== 'unset' && !isPreferencesOpen) return null;

  const statusLabel =
    consent === 'granted' ? 'Accepted' : consent === 'denied' ? 'Rejected' : 'Not set';

  return (
    <aside
      role="region"
      aria-label="Analytics privacy preferences"
      data-analytics-consent-banner
      className="fixed right-3 bottom-3 left-3 z-50 mx-auto max-w-4xl rounded-2xl border border-line-strong bg-navy/95 p-4 text-ink shadow-2xl backdrop-blur-md sm:right-6 sm:bottom-5 sm:left-6 sm:p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-bright" aria-hidden="true" />
            <h2 className="font-display text-sm font-semibold text-ink">
              Optional Analytics Preferences
            </h2>
            {isPreferencesOpen && (
              <span className="rounded-full border border-line bg-obsidian px-2 py-0.5 font-mono text-[11px] text-slate-muted">
                {statusLabel}
              </span>
            )}
          </div>
          <p className="text-xs leading-relaxed text-slate-muted">
            With your permission, ALGOTECH uses Google Analytics 4 on public pages only to measure aggregate traffic and enquiry conversions. No ads, no remarketing, no form contents or client portal data, and nothing loads until you accept. Read our{' '}
            <Link to="/privacy-policy" className="text-emerald-bright underline hover:text-ink">
              Privacy Policy
            </Link>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          <button
            type="button"
            onClick={rejectAnalytics}
            className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center rounded-xl border border-line-strong bg-obsidian px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-emerald/55 hover:text-emerald-bright sm:flex-none"
          >
            Reject Analytics
          </button>
          <button
            type="button"
            onClick={acceptAnalytics}
            className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center rounded-xl border border-emerald/60 bg-emerald px-4 py-2 text-xs font-semibold text-[#05130E] transition-colors hover:bg-emerald-bright sm:flex-none"
          >
            Accept Analytics
          </button>
          {isPreferencesOpen && consent !== 'unset' && (
            <button
              type="button"
              onClick={closePreferences}
              aria-label="Close analytics preferences"
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-line bg-obsidian text-slate-muted transition-colors hover:border-line-strong hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
