import { ArrowUpRight, Mail, MessageSquare } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SERVICES } from '@/data/services';
import { SITE_CONFIG } from '@/data/site';
import { BrandLogo } from '@/components/ui/BrandLogo';

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-[#1E293B] bg-[#090B10]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link to="/" className="inline-block rounded-lg">
              <BrandLogo showTagline />
              <span className="sr-only">Home</span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#94A3B8]">
              {SITE_CONFIG.positioning} Built for businesses in India and worldwide seeking dependable architecture and purposeful digital products.
            </p>
            <p className="mt-4 text-xs text-[#94A3B8]">{SITE_CONFIG.brandNotice}</p>
          </div>

          <div className="lg:col-span-2">
            <h2 className="font-display text-sm font-semibold uppercase tracking-[0.08em] text-[#F8FAFC]">
              Navigation
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {SITE_CONFIG.navItems.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-[#94A3B8] transition-colors hover:text-[#34D399]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/quote"
                  className="font-medium text-[#34D399] transition-colors hover:text-[#F8FAFC]"
                >
                  Request a Quote
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h2 className="font-display text-sm font-semibold uppercase tracking-[0.08em] text-[#F8FAFC]">
              Services
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {SERVICES.slice(0, 6).map((service) => (
                <li key={service.id}>
                  <Link
                    to={`/services#${service.slug}`}
                    className="text-[#94A3B8] transition-colors hover:text-[#34D399]"
                  >
                    {service.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/services"
                  className="inline-flex items-center gap-1 font-medium text-[#34D399] transition-colors hover:text-[#F8FAFC]"
                >
                  View all 9 services
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h2 className="font-display text-sm font-semibold uppercase tracking-[0.08em] text-[#F8FAFC]">
              Connect
            </h2>
            <div className="mt-4 space-y-3 text-sm text-[#94A3B8]">
              {SITE_CONFIG.publicEmail ? (
                <a
                  href={`mailto:${SITE_CONFIG.publicEmail}`}
                  className="flex items-center gap-2 text-[#F8FAFC] transition-colors hover:text-[#34D399]"
                >
                  <Mail className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
                  <span>{SITE_CONFIG.publicEmail}</span>
                </a>
              ) : (
                <p className="text-xs leading-relaxed text-[#94A3B8]">
                  Project enquiries and consultations are routed directly through our verified online forms.
                </p>
              )}

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to="/contact"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#1E293B] bg-[#101827] px-3.5 py-2 text-xs font-medium text-[#F8FAFC] transition-colors hover:border-[#10B981]/50 hover:text-[#34D399]"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                  Contact Us
                </Link>
                <Link
                  to="/client/login"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#10B981]/35 bg-[#10B981]/10 px-3.5 py-2 text-xs font-medium text-[#34D399] transition-colors hover:bg-[#10B981]/20"
                >
                  Client Portal
                </Link>
              </div>

              <div className="pt-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#F8FAFC]">
                  Social Channels
                </p>
                {SITE_CONFIG.socialLinks.length > 0 ? (
                  <ul className="mt-2 flex flex-wrap gap-3">
                    {SITE_CONFIG.socialLinks.map((social) => (
                      <li key={social.label}>
                        <a
                          href={social.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-[#94A3B8] transition-colors hover:text-[#34D399]"
                        >
                          {social.label}
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1.5 text-xs text-[#94A3B8]">
                    Official social profiles can be connected via environment configuration once published.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#1E293B] pt-8 text-xs text-[#94A3B8] sm:flex-row sm:items-center">
          <p>
            &copy; {currentYear} {SITE_CONFIG.brandName}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <Link
              to="/admin/login"
              className="inline-flex min-h-[44px] items-center text-[#94A3B8] transition-colors hover:text-[#34D399] focus-visible:outline-2 focus-visible:outline-[#34D399]"
            >
              Admin Login
            </Link>
            {SITE_CONFIG.legalItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="text-[#94A3B8] transition-colors hover:text-[#34D399]"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
