import { ArrowRight, Building2, CheckCircle2, Compass, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SeoHead } from '@/components/SeoHead';
import { PublicIntro } from '@/components/layout/PublicIntro';
import { LinkButton } from '@/components/ui/Button';
import { Reveal } from '@/components/ui/Reveal';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { PUBLISHED_INDUSTRIES, ROADMAP_INDUSTRIES } from '@/data/industries';
import { PUBLIC_ORIGIN, industryPath } from '@/data/publicRoutes';

export default function IndustriesPage() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: 'Industry Software Solutions | ALGOTECH Technologies',
        description:
          'Custom software, workflow portals, CRM/ERP systems & automation architectures tailored to five priority sectors in India and globally.',
        url: `${PUBLIC_ORIGIN}/industries`,
      },
      {
        '@type': 'ItemList',
        name: 'Published Industry Software Solutions',
        url: `${PUBLIC_ORIGIN}/industries`,
        itemListElement: PUBLISHED_INDUSTRIES.map((industry, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: industry.name,
          url: `${PUBLIC_ORIGIN}${industryPath(industry.slug)}`,
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${PUBLIC_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: 'Industries', item: `${PUBLIC_ORIGIN}/industries` },
        ],
      },
    ],
  };

  return (
    <>
      <SeoHead
        title="Industry Software Solutions | ALGOTECH"
        description="Custom software, portals, CRM/ERP & AI automation for education, manufacturing, retail, professional services & business operations."
        path="/industries"
        structuredData={structuredData}
      />

      <PublicIntro
        eyebrow="Industries"
        title="Domain-focused systems built around how teams actually work."
        description="Generic templates miss the approvals, documents, and handoffs that define each sector. Explore five substantive industry solution guides—clearly distinguishing proposed architecture patterns from verified independent engineering builds."
        next={{ to: '/solutions', label: 'Explore reusable architecture blueprints' }}
      >
        <p className="mt-6 max-w-3xl rounded-2xl border border-line bg-canvas/80 px-4 py-3 text-xs leading-relaxed text-slate-muted">
          <strong className="font-semibold text-emerald-bright">Honest scope framing:</strong> Only industries with genuinely differentiated workflows receive dedicated pages. Planned verticals stay transparently on our roadmap below rather than creating thin placeholder pages.
        </p>
      </PublicIntro>

      <section className="border-b border-line bg-obsidian">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:py-20">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-bright">
                Priority Sectors
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                Five published industry guides.
              </h2>
            </div>
            <LinkButton to="/quote" variant="primary" size="md" className="self-start sm:self-auto">
              Discuss Your Sector
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {PUBLISHED_INDUSTRIES.map((industry, index) => (
              <Reveal key={industry.slug} className={index === 4 ? 'lg:col-span-2' : undefined}>
                <article className="studio-surface-elevated studio-top-accent flex h-full flex-col justify-between rounded-3xl p-6 sm:p-8">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="inline-flex size-11 items-center justify-center rounded-2xl border border-emerald/35 bg-emerald/10 text-emerald-bright">
                        <Building2 className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="rounded-full border border-line bg-canvas px-3 py-1 font-mono text-[11px] font-medium text-slate-muted tabular-nums">
                        Sector 0{index + 1}
                      </span>
                    </div>

                    <p className="mt-5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-bright">
                      {industry.eyebrow}
                    </p>
                    <h3 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-ink">
                      {industry.name}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-slate-muted">
                      {industry.summary}
                    </p>
                    <p className="mt-3 text-xs text-slate-muted">{industry.deliveryStatusLabel}</p>

                    <div className="mt-5 border-t border-line pt-4">
                      <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
                        Representative Modules
                      </p>
                      <ul className="mt-2.5 grid grid-cols-1 gap-2 text-sm text-slate-muted sm:grid-cols-2">
                        {industry.modules.slice(0, 4).map((mod) => (
                          <li key={mod} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" />
                            <span>{mod}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5">
                    <LinkButton to={industryPath(industry.slug)} variant="primary" size="sm">
                      Explore {industry.shortTitle}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </LinkButton>
                    <Link
                      to={`/quote?service=${encodeURIComponent(industry.quoteServiceParam)}&industry=${encodeURIComponent(industry.slug)}`}
                      className="inline-flex min-h-[40px] items-center rounded-xl border border-line bg-panel px-3.5 text-xs font-medium text-ink transition-colors hover:border-emerald/55 hover:text-emerald-bright"
                    >
                      Request a scoped quote
                    </Link>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="editorial-band">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:py-20">
          <div className="flex items-start gap-3">
            <Compass className="mt-1 h-5 w-5 shrink-0 text-emerald-bright" aria-hidden="true" />
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-bright">
                Transparent Roadmap
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-semibold text-ink sm:text-3xl">
                Additional industries we evaluate custom briefs for
              </h2>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-muted">
                These sectors remain planned roadmap entries rather than thin landing pages. If your team operates in one of them, share your actual workflow requirements for an honest feasibility review.
              </p>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {ROADMAP_INDUSTRIES.map((item) => (
              <SurfaceCard key={item.name} className="flex flex-col justify-between p-5">
                <div>
                  <h3 className="font-display text-lg font-semibold text-ink">{item.name}</h3>
                  <p className="mt-2 text-sm text-slate-muted">{item.focus}</p>
                </div>
                <p className="mt-4 border-t border-line pt-3 text-xs leading-relaxed text-slate-muted">
                  {item.reason}
                </p>
              </SurfaceCard>
            ))}
          </div>

          <SurfaceCard className="mt-12 flex flex-col items-start justify-between gap-6 border-line bg-navy/70 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <Layers className="mt-0.5 h-5 w-5 shrink-0 text-emerald-bright" aria-hidden="true" />
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">
                  Looking for practical engineering guides?
                </h2>
                <p className="mt-1 text-sm text-slate-muted">
                  Read technical articles on AI automation, custom CRMs, and when bespoke software makes commercial sense.
                </p>
              </div>
            </div>
            <LinkButton to="/insights" variant="outline" size="md" className="shrink-0">
              Read Insights
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
          </SurfaceCard>
        </div>
      </section>
    </>
  );
}
