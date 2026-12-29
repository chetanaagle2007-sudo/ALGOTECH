import { useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldAlert } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { SeoHead } from '@/components/SeoHead';
import { ProjectLinks } from '@/components/projects/ProjectLinks';
import { LinkButton } from '@/components/ui/Button';
import { ServiceIcon } from '@/components/ui/ServiceIcon';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { useAnalyticsConsent } from '@/contexts/AnalyticsConsentContext';
import { PROJECTS } from '@/data/projects';
import { PUBLIC_ORIGIN, servicePath } from '@/data/publicRoutes';
import { SERVICES } from '@/data/services';
import { trackBusinessEvent } from '@/lib/analytics';
import NotFoundPage from './NotFoundPage';

export default function ServiceDetailPage() {
  const { pathname } = useLocation();
  const { consent } = useAnalyticsConsent();
  const trackedServiceRef = useRef<string | null>(null);
  const service = SERVICES.find(({ slug }) => servicePath(slug) === pathname.toLowerCase().replace(/\/$/, ''));
  useEffect(() => {
    if (!service || consent !== 'granted') return;
    const key = `${service.slug}:${consent}`;
    if (trackedServiceRef.current === key) return;
    if (trackBusinessEvent('service_view', { service_slug: service.slug, service_group: service.group }, servicePath(service.slug))) {
      trackedServiceRef.current = key;
    }
  }, [service, consent]);
  if (!service) return <NotFoundPage />;
  const path = servicePath(service.slug);
  const quote = `/quote?service=${encodeURIComponent(service.quoteOptionValue)}`;
  const relatedProjects = (service.relatedProjectIds ?? [])
    .map((id) => PROJECTS.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <>
      <SeoHead
        title={service.name}
        description={service.shortSummary}
        path={path}
        structuredData={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Service',
              name: service.name,
              serviceType: service.name,
              description: service.shortSummary,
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
              url: PUBLIC_ORIGIN + path,
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: `${PUBLIC_ORIGIN}/` },
                { '@type': 'ListItem', position: 2, name: 'Services', item: `${PUBLIC_ORIGIN}/services` },
                { '@type': 'ListItem', position: 3, name: service.name, item: PUBLIC_ORIGIN + path },
              ],
            },
          ],
        }}
      />
      <section className="intro-frame">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[1.55fr_1fr] lg:items-end lg:py-20">
          <div>
            <Link to="/services" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-emerald-bright hover:underline">
              <ArrowLeft className="size-4" aria-hidden="true" /> All services
            </Link>
            <p className="mt-5 font-mono text-xs uppercase tracking-[0.14em] text-slate-muted">{service.group}</p>
            <h1 className="mt-2 max-w-[16ch] text-balance font-display text-[clamp(2.4rem,6.5vw,5.25rem)] font-semibold leading-[0.99] tracking-[-0.055em] text-ink">
              {service.name}
            </h1>
            <p className="mt-6 max-w-2xl text-pretty text-base leading-relaxed text-slate-muted sm:text-lg">{service.description}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton to={quote} size="lg">
                Discuss this service <ArrowRight className="size-4" aria-hidden="true" />
              </LinkButton>
              <LinkButton to="/projects" variant="outline" size="lg">
                View portfolio
              </LinkButton>
            </div>
          </div>
          <aside className="architecture-grid studio-top-accent overflow-hidden rounded-xl border border-line p-6 sm:p-7">
            <ServiceIcon name={service.iconName} className="size-8 text-emerald-bright" />
            <h2 className="mt-4 font-display text-2xl font-semibold text-ink">What we can build</h2>
            <ul className="mt-4 divide-y divide-line rounded-lg border border-line bg-canvas px-4 text-sm text-ink">
              {service.offerings.map((offering) => (
                <li className="flex items-center gap-2.5 py-3" key={offering}>
                  <CheckCircle2 className="size-4 shrink-0 text-emerald" aria-hidden="true" />
                  <span>{offering}</span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-12 px-5 py-14 sm:px-8 sm:py-16">
        <div className="grid gap-10 md:grid-cols-2">
          <section>
            <h2 className="font-display text-2xl font-semibold text-ink sm:text-3xl">Where it fits</h2>
            <ul className="mt-5 space-y-4">
              {service.useCases.map((example) => (
                <li className="border-l-2 border-emerald/60 pl-4 leading-relaxed text-slate-muted" key={example}>
                  {example}
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="font-display text-2xl font-semibold text-ink sm:text-3xl">What we design for</h2>
            <ul className="mt-5 space-y-3.5 leading-relaxed text-slate-muted">
              {service.benefits.map((benefit) => (
                <li key={benefit} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-1 size-4 shrink-0 text-emerald-bright" aria-hidden="true" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section aria-labelledby="delivery-stages-heading" className="rounded-xl border border-line bg-panel p-6 sm:p-8">
          <h2 id="delivery-stages-heading" className="font-display text-2xl font-semibold text-ink">Typical delivery stages</h2>
          <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {service.deliveryStages.map((stage, index) => (
              <li key={stage} className="rounded-lg border border-line bg-panel p-4">
                <span className="font-mono text-xs font-semibold text-emerald-bright">Stage 0{index + 1}</span>
                <p className="mt-1.5 font-display text-base font-semibold text-ink">{stage}</p>
              </li>
            ))}
          </ol>
        </section>

        <div className="grid gap-6 md:grid-cols-2">
          <SurfaceCard>
            <div className="flex items-center gap-2.5 text-amber-300">
              <ShieldAlert className="size-4 shrink-0" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-ink">Scope boundaries</h2>
            </div>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-slate-muted">
              {service.scopeBoundaries.map((boundary) => (
                <li key={boundary} className="border-l border-line-strong pl-3.5">{boundary}</li>
              ))}
            </ul>
          </SurfaceCard>

          <SurfaceCard>
            <h2 className="font-display text-lg font-semibold text-ink">Support &amp; handover assumptions</h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-muted">{service.supportAssumptions}</p>
            <p className="mt-4 rounded-lg border border-line bg-canvas px-3.5 py-2.5 text-xs text-slate-muted">
              Exact deliverables, acceptance criteria, third-party costs, and support terms are agreed inside your versioned proposal before work begins.
            </p>
          </SurfaceCard>
        </div>

        {relatedProjects.length > 0 && (
          <section aria-labelledby="related-work-heading">
            <h2 id="related-work-heading" className="font-display text-2xl font-semibold text-ink">Related independent engineering build</h2>
            <div className="mt-4 grid gap-5 md:grid-cols-2">
              {relatedProjects.map((project) => (
                <SurfaceCard key={project.id} interactive className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-emerald/35 bg-emerald/10 px-2.5 py-0.5 text-xs font-medium text-emerald-bright">
                      {project.category}
                    </span>
                    <span className="text-xs text-slate-muted">{project.engagementType}</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-ink">{project.name}</h3>
                  <p className="text-sm leading-relaxed text-slate-muted">{project.tagline}</p>
                  <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-line pt-4">
                    <LinkButton to="/projects" variant="secondary" size="sm">Inspect in portfolio</LinkButton>
                    <ProjectLinks project={project} />
                  </div>
                </SurfaceCard>
              ))}
            </div>
          </section>
        )}
      </div>

      <section className="border-t border-line bg-navy">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-5 py-10 sm:px-8">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">Start with the problem you want to solve</h2>
            <p className="mt-2 text-slate-muted">Tell us who will use it, what needs to change, and when you need it.</p>
          </div>
          <LinkButton to={quote} variant="outline">Prepare a project brief</LinkButton>
        </div>
      </section>
    </>
  );
}
