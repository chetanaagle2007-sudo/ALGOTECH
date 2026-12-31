import { ArrowRight, CheckCircle2, Globe2, Handshake, ShieldCheck, Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SeoHead } from '@/components/SeoHead';
import { PublicIntro } from '@/components/layout/PublicIntro';
import { LinkButton } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { PUBLIC_ORIGIN } from '@/data/publicRoutes';
import { trackBusinessEvent } from '@/lib/analytics';

const COMMERCIAL_OFFERS = [
  {
    title: 'Workflow Automation Discovery',
    fit: 'Operations leads & SMEs',
    deliverables: [
      'Audit of one repeating manual workflow (inputs, bottlenecks, error points)',
      'Data boundary & human-approval gate design',
      'Written feasibility note covering build-vs-buy trade-offs and milestone outline',
    ],
    exclusions: 'Live third-party credentials, unapproved automated outreach, or guaranteed ROI numbers.',
    to: '/quote?service=AI%20%26%20Automation',
  },
  {
    title: 'Custom Internal Software / MVP',
    fit: 'Founders & growing businesses',
    deliverables: [
      'Typed React / TypeScript / Python / PostgreSQL implementation scoped to phase 1',
      'Automated unit, static, and responsive browser QA checks',
      'Clean repository handover and environment setup notes',
    ],
    exclusions: 'Fabricated user growth metrics, hosting bills, or ongoing 24/7 SRE coverage unless separately agreed.',
    to: '/quote?service=Web%20Application',
  },
  {
    title: 'Source Code Licensing & Adaptation',
    fit: 'Technical buyers & studios',
    deliverables: [
      'Written licensing eligibility review and prerequisite verification',
      'Explicit included vs excluded item schedule before any fee is requested',
      'Optional scoped customization for buyer-owned infrastructure',
    ],
    exclusions: 'Self-serve checkout disabled until final owner-approved license terms and gateway checks pass.',
    to: '/products',
  },
  {
    title: 'Agency / Subcontractor Technical Delivery',
    fit: 'International agencies & product studios',
    deliverables: [
      'Scoped feature modules, API integrations, frontend modernization, or QA automation',
      'Clean pull requests, type safety, and transparent weekly status notes',
      'Confidentiality boundaries aligned with your client agreements',
    ],
    exclusions: 'Fabricated multi-engineer staffing claims — delivered directly by Chetan Aagle with honest single-founder capacity.',
    to: '/quote?service=Custom%20Software&product=agency-partnership',
  },
] as const;

const PROCESS_STEPS = [
  { step: '01', title: 'Qualified Brief', desc: 'Share problem, stack, target window, and client constraints (zero secrets or credentials).' },
  { step: '02', title: 'Written Proposal', desc: 'Exact scope, prerequisites, exclusions, estimate preference (INR/USD/EUR/GBP), and milestones.' },
  { step: '03', title: 'Milestone Build & QA', desc: 'Incremental PRs, typecheck/lint/tests, and responsive checks verified before sign-off.' },
  { step: '04', title: 'Clean Handover', desc: 'Repository delivery, configuration docs, and agreed post-handover terms.' },
] as const;

export default function PartnersPage() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        name: 'Agency Partnerships & Delivery Offers | ALGOTECH Technologies',
        description:
          'Technical delivery partnerships, workflow discovery, custom MVPs, and honest procurement options for international software agencies and founders.',
        url: `${PUBLIC_ORIGIN}/partners`,
      },
      {
        '@type': 'Service',
        name: 'Agency & Subcontractor Software Delivery',
        serviceType: 'Software Engineering Delivery Support',
        provider: {
          '@type': 'Organization',
          name: 'ALGOTECH Technologies',
          url: PUBLIC_ORIGIN,
          address: {
            '@type': 'PostalAddress',
            addressLocality: 'Pune',
            addressRegion: 'Maharashtra',
            addressCountry: 'IN',
          },
        },
        areaServed: ['India', 'Worldwide'],
        url: `${PUBLIC_ORIGIN}/partners`,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${PUBLIC_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: 'Partners', item: `${PUBLIC_ORIGIN}/partners` },
        ],
      },
    ],
  };

  const handlePartnerCta = () => {
    trackBusinessEvent(
      'product_inquiry',
      { product_slug: 'agency-partnership', cta_source: 'partners_page' },
      '/partners',
    );
  };

  return (
    <>
      <SeoHead
        title="Agency Partnerships & Delivery Offers | ALGOTECH"
        description="Direct founder-led engineering support, workflow discovery, custom MVPs & subcontractor delivery for international agencies and product teams."
        path="/partners"
        structuredData={structuredData}
      />

      <PublicIntro
        eyebrow="Partnerships & Procurement"
        title="Reliable, founder-led engineering capacity for agencies and global teams."
        description="ALGOTECH Technologies partners directly with international software agencies, product studios, and founders who need clean React, TypeScript, Python, PostgreSQL, and automation delivery—without opaque layers or inflated headcount claims."
        next={{ to: '/projects', label: 'Inspect verified engineering proof' }}
      >
        <p className="mt-6 max-w-3xl rounded-2xl border border-line bg-canvas/80 px-4 py-3 text-xs leading-relaxed text-slate-muted">
          <strong className="font-semibold text-emerald-bright">Capacity transparency:</strong>{' '}
          Engagements are executed directly by founder <strong className="text-ink">Chetan Aagle</strong> from Pune, Maharashtra, India (IST / UTC+5:30). No fabricated team headcounts or 24/7 SLA guarantees—availability is confirmed honestly per milestone schedule.
        </p>
      </PublicIntro>

      {/* Four Focused Commercial Offers */}
      <section className="border-b border-line bg-obsidian">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:py-20">
          <div className="mb-10 max-w-2xl">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-bright">
              Focused Commercial Offers
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Clear deliverables, explicit exclusions, estimate-only scoping.
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {COMMERCIAL_OFFERS.map((offer) => (
              <SurfaceCard key={offer.title} className="studio-top-accent flex h-full flex-col justify-between p-6 sm:p-7">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-bright">
                      {offer.fit}
                    </span>
                    <Wrench className="size-4 text-slate-muted" aria-hidden="true" />
                  </div>
                  <h3 className="mt-2 font-display text-2xl font-semibold text-ink">{offer.title}</h3>
                  <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-muted">
                    {offer.deliverables.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-4 rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-xs leading-relaxed text-slate-muted">
                    <strong className="text-ink">Exclusions:</strong> {offer.exclusions}
                  </p>
                </div>
                <div className="mt-6 border-t border-line pt-4">
                  <LinkButton
                    to={offer.to}
                    size="sm"
                    variant="primary"
                    onClick={offer.to.includes('agency-partnership') ? handlePartnerCta : undefined}
                  >
                    Discuss this offer
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </LinkButton>
                </div>
              </SurfaceCard>
            ))}
          </div>
        </div>
      </section>

      {/* International Procurement & Process */}
      <section className="editorial-band">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-bright">
                <Globe2 className="size-4" aria-hidden="true" />
                International Procurement
              </div>
              <h2 className="mt-2 font-display text-3xl font-semibold text-ink">
                Written proposals, clean handovers, honest billing disclosures.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-muted sm:text-base">
                Quotes can be prepared using <strong className="text-ink">INR, USD, EUR, or GBP</strong> as estimate preferences. Foreign-currency online checkout is not claimed as enabled—final payment channels and invoicing terms are confirmed in writing inside your approved agreement.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <LinkButton
                  to="/quote?service=Custom%20Software&product=agency-partnership"
                  size="md"
                  variant="primary"
                  onClick={handlePartnerCta}
                >
                  Start a partnership brief
                  <ArrowRight className="size-4" aria-hidden="true" />
                </LinkButton>
                <Link
                  to="/support#trust-boundaries"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-panel px-4 text-xs font-semibold text-ink hover:border-emerald/55 hover:text-emerald-bright"
                >
                  <ShieldCheck className="size-4 text-emerald-bright" aria-hidden="true" />
                  Buyer Trust Boundaries
                </Link>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              {PROCESS_STEPS.map((item) => (
                <SurfaceCard key={item.step} className="p-5">
                  <span className="font-mono text-xs font-semibold text-emerald-bright tabular-nums">
                    {item.step}
                  </span>
                  <h3 className="mt-2 font-display text-lg font-semibold text-ink">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-muted">{item.desc}</p>
                </SurfaceCard>
              ))}
            </div>
          </div>

          <SurfaceCard className="mt-12 flex flex-col items-start justify-between gap-6 border-line bg-navy/70 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <Handshake className="mt-0.5 h-5 w-5 shrink-0 text-emerald-bright" aria-hidden="true" />
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">
                  Want to verify code quality before reaching out?
                </h2>
                <p className="mt-1 text-sm text-slate-muted">
                  Inspect live public demos and open GitHub repositories in our portfolio and product hub.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <LinkButton to="/projects" variant="outline" size="md">Projects</LinkButton>
              <LinkButton to="/products" variant="secondary" size="md">Products</LinkButton>
            </div>
          </SurfaceCard>
        </div>
      </section>
    </>
  );
}
