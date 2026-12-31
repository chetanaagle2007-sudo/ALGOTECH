import { ArrowRight, ArrowUpRight, Mail, MessageSquare } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FOOTER_CAPABILITY_LINKS } from '@/data/routeSlugs';
import { servicePath } from '@/data/publicRoutes';
import { SITE_CONFIG } from '@/data/site';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { LinkButton } from '@/components/ui/Button';
import { useAnalyticsConsent } from '@/contexts/AnalyticsConsentContext';
import { trackBusinessEvent } from '@/lib/analytics';

export function Footer() {
  const currentYear = new Date().getFullYear();
  const { openPreferences } = useAnalyticsConsent();

  return (
    <footer className="border-t border-line bg-canvas">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
        {/* Top architectural CTA banner inside footer */}
        <div className="studio-surface-elevated studio-top-accent architecture-grid mb-12 flex flex-col items-start justify-between gap-6 rounded-3xl p-7 sm:flex-row sm:items-center sm:p-9">
          <div className="max-w-xl">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-bright">
              Ready when you are
            </p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              Scope your software system with clarity.
            </h2>
            <p className="mt-2 text-sm text-slate-muted">
              Direct founder-led scoping — clear architecture, milestones, and honest trade-offs.
            </p>
          </div>
          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
            <LinkButton to="/quote" size="md" variant="primary">
              Request a Quote
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
            <LinkButton to="/client/login" size="md" variant="secondary">
              Client Portal
            </LinkButton>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-4">
            <Link to="/" className="inline-block rounded-lg">
              <BrandLogo />
              <span className="sr-only">Home</span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-muted">
              {SITE_CONFIG.positioning}
            </p>
            <p className="mt-4 text-xs leading-relaxed text-slate-muted">{SITE_CONFIG.brandNotice}</p>
          </div>

          <div className="lg:col-span-2">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink">
              Platform
            </h2>
            <ul className="mt-3 space-y-1 text-sm">
              {SITE_CONFIG.navItems.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="inline-flex min-h-8 items-center text-slate-muted transition-colors hover:text-emerald-bright"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/partners"
                  className="inline-flex min-h-8 items-center text-slate-muted transition-colors hover:text-emerald-bright"
                >
                  Partners
                </Link>
              </li>
              <li>
                <Link
                  to="/industries"
                  className="inline-flex min-h-8 items-center text-slate-muted transition-colors hover:text-emerald-bright"
                >
                  Industries
                </Link>
              </li>
              <li>
                <Link
                  to="/insights"
                  className="inline-flex min-h-8 items-center text-slate-muted transition-colors hover:text-emerald-bright"
                >
                  Insights
                </Link>
              </li>
              <li>
                <Link
                  to="/support"
                  className="inline-flex min-h-8 items-center text-slate-muted transition-colors hover:text-emerald-bright"
                >
                  Support Hub
                </Link>
              </li>
              <li>
                <Link
                  to="/support#trust-boundaries"
                  className="inline-flex min-h-8 items-center text-slate-muted transition-colors hover:text-emerald-bright"
                >
                  Buyer Trust
                </Link>
              </li>
              <li>
                <Link
                  to="/quote"
                  className="inline-flex min-h-8 items-center font-medium text-emerald-bright transition-colors hover:text-ink"
                >
                  Request a Quote
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink">
              Capabilities
            </h2>
            <ul className="mt-3 space-y-1 text-sm">
              {FOOTER_CAPABILITY_LINKS.map((service) => (
                <li key={service.id}>
                  <Link
                    to={servicePath(service.slug)}
                    className="inline-flex min-h-8 items-center text-slate-muted transition-colors hover:text-emerald-bright"
                  >
                    {service.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/services"
                  className="inline-flex min-h-8 items-center gap-1 font-medium text-emerald-bright transition-colors hover:text-ink"
                >
                  View all 9 services
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink">
              Connect
            </h2>
            <div className="mt-3 space-y-3 text-sm text-slate-muted">
              {SITE_CONFIG.publicEmail ? (
                <a
                  href={`mailto:${SITE_CONFIG.publicEmail}`}
                  onClick={() => trackBusinessEvent('email_contact_click', { contact_location: 'footer' })}
                  className="flex items-center gap-2 text-ink transition-colors hover:text-emerald-bright"
                >
                  <Mail className="h-4 w-4 text-emerald" aria-hidden="true" />
                  <span className="break-all">{SITE_CONFIG.publicEmail}</span>
                </a>
              ) : (
                <p className="text-xs leading-relaxed text-slate-muted">
                  Project enquiries and consultations are routed directly through our verified online forms.
                </p>
              )}

              <div className="flex flex-wrap gap-2.5 pt-1">
                <Link
                  to="/contact"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line bg-panel px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:border-emerald/55 hover:text-emerald-bright"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-emerald" aria-hidden="true" />
                  Contact Us
                </Link>
                <Link
                  to="/client/login"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald/40 bg-emerald/10 px-3.5 py-2 text-xs font-medium text-emerald-bright transition-colors hover:bg-emerald/20"
                >
                  Client Login
                </Link>
              </div>

              {SITE_CONFIG.socialLinks.length > 0 && (
                <ul className="flex flex-wrap gap-3 pt-2">
                  {SITE_CONFIG.socialLinks.map((social) => (
                    <li key={social.label}>
                      <a
                        href={social.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-slate-muted transition-colors hover:text-emerald-bright"
                      >
                        {social.label}
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-line pt-8 text-xs text-slate-muted sm:flex-row sm:items-center">
          <p>
            &copy; {currentYear} {SITE_CONFIG.businessName} · Pune, Maharashtra, India · Individual / Unregistered. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <Link
              to="/admin/login"
              className="inline-flex min-h-[44px] items-center text-slate-muted transition-colors hover:text-emerald-bright"
            >
              Admin Login
            </Link>
            {SITE_CONFIG.legalItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="inline-flex min-h-[44px] items-center text-slate-muted transition-colors hover:text-emerald-bright"
              >
                {item.label}
              </Link>
            ))}
            <button
              type="button"
              onClick={openPreferences}
              className="inline-flex min-h-[44px] cursor-pointer items-center text-slate-muted transition-colors hover:text-emerald-bright"
            >
              Privacy &amp; Analytics
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
