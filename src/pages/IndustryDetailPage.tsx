import {
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  PlugZap,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { SeoHead } from '@/components/SeoHead';
import { ProjectLinks } from '@/components/projects/ProjectLinks';
import { LinkButton } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { PUBLISHED_INDUSTRIES } from '@/data/industries';
import { PROJECTS } from '@/data/projects';
import { PUBLIC_ORIGIN, industryPath, servicePath } from '@/data/publicRoutes';
import { SERVICES } from '@/data/services';
import NotFoundPage from './NotFoundPage';

export default function IndustryDetailPage() {
  const { pathname } = useLocation();
  const normalized = pathname.toLowerCase().replace(/\/$/, '');
  const industry = PUBLISHED_INDUSTRIES.find((item) => industryPath(item.slug) === normalized);

  if (!industry) return <NotFoundPage />;

  const path = industryPath(industry.slug);
  const quoteUrl = `/quote?service=${encodeURIComponent(industry.quoteServiceParam)}&industry=${encodeURIComponent(industry.slug)}`;
  const relatedServices = industry.relatedServiceSlugs
    .map((slug) => SERVICES.find((s) => s.slug === slug))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));
  const relatedProjects = industry.relatedProjectIds
    .map((id) => PROJECTS.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Service',
        name: industry.name,
        serviceType: industry.name,
        description: industry.metaDescription,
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
        areaServed: ['Pune', 'India', 'Worldwide'],
        url: PUBLIC_ORIGIN + path,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${PUBLIC_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: 'Industries', item: `${PUBLIC_ORIGIN}/industries` },
          { '@type': 'ListItem', position: 3, name: industry.shortTitle, item: PUBLIC_ORIGIN + path },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: industry.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      },
    ],
  };

  return (
    <>
      <SeoHead
        title={`${industry.name} | ALGOTECH`}
        description={industry.metaDescription}
        path={path}
        structuredData={structuredData}
      />

      <section className="intro-frame">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[1.5fr_1fr] lg:items-end lg:py-20">
          <div>
            <Link
              to="/industries"
              className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-emerald-bright hover:underline"
            >
              <ArrowLeft className="size-4" aria-hidden="true" /> All industries
            </Link>
            <p className="mt-5 font-mono text-xs uppercase tracking-[0.14em] text-slate-muted">
              {industry.eyebrow}
            </p>
            <h1 className="mt-2 max-w-[18ch] text-balance font-display text-[clamp(2.2rem,5.4vw,4.6rem)] font-semibold leading-[1.02] tracking-[-0.045em] text-ink">
              {industry.name}
            </h1>
            <p className="mt-6 max-w-2xl text-pretty text-base leading-relaxed text-slate-muted sm:text-lg">
              {industry.summary}
            </p>
            <p className="mt-4 max-w-2xl rounded-xl border border-line bg-canvas/80 px-4 py-2.5 text-xs leading-relaxed text-slate-muted">
              <strong className="font-semibold text-emerald-bright">Status disclosure:</strong>{' '}
              {industry.deliveryStatusLabel}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton to={quoteUrl} size="lg">
                Request a Consultation
                <ArrowRight className="size-4" aria-hidden="true" />
              </LinkButton>
              <LinkButton to="/solutions" variant="outline" size="lg">
                Architecture Blueprints
              </LinkButton>
            </div>
          </div>

          <aside className="architecture-grid studio-top-accent overflow-hidden rounded-xl border border-line p-6 sm:p-7">
            <Wrench className="size-7 text-emerald-bright" aria-hidden="true" />
            <h2 className="mt-4 font-display text-2xl font-semibold text-ink">Core modules</h2>
            <ul className="mt-4 divide-y divide-line rounded-lg border border-line bg-canvas px-4 text-sm text-ink">
              {industry.modules.map((mod) => (
                <li className="flex items-start gap-2.5 py-3" key={mod}>
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald" aria-hidden="true" />
                  <span>{mod}</span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-12 px-5 py-14 sm:px-8 sm:py-16">
        <div className="grid gap-10 md:grid-cols-2">
          <section>
            <h2 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
              Common operational friction
            </h2>
            <ul className="mt-5 space-y-4">
              {industry.problems.map((problem) => (
                <li key={problem} className="border-l-2 border-line-strong pl-4 text-sm leading-relaxed text-slate-muted sm:text-base">
                  {problem}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
              Proposed software patterns
            </h2>
            <ul className="mt-5 space-y-3.5 text-sm leading-relaxed text-slate-muted sm:text-base">
              {industry.proposedSolutions.map((solution) => (
                <li key={solution} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-1 size-4 shrink-0 text-emerald-bright" aria-hidden="true" />
                  <span>{solution}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <SurfaceCard>
            <div className="flex items-center gap-2.5 text-emerald-bright">
              <Bot className="size-5 shrink-0" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold text-ink">AI &amp; workflow automation</h2>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-muted">
              {industry.automationOpportunities.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-emerald-bright" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </SurfaceCard>

          <SurfaceCard>
            <div className="flex items-center gap-2.5 text-emerald-bright">
              <ShieldCheck className="size-5 shrink-0" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold text-ink">Security &amp; data boundaries</h2>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-muted">
              {industry.securityConsiderations.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-emerald-bright" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </SurfaceCard>

          <SurfaceCard>
            <div className="flex items-center gap-2.5 text-emerald-bright">
              <PlugZap className="size-5 shrink-0" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold text-ink">Typical integrations</h2>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-muted">
              {industry.integrations.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-emerald-bright" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </SurfaceCard>

          <SurfaceCard>
            <div className="flex items-center gap-2.5 text-emerald-bright">
              <Sparkles className="size-5 shrink-0" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold text-ink">Expected operational benefits</h2>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-muted">
              {industry.expectedBenefits.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </SurfaceCard>
        </div>

        {relatedProjects.length > 0 && (
          <section aria-labelledby="industry-projects-heading">
            <h2 id="industry-projects-heading" className="font-display text-2xl font-semibold text-ink">
              Related verified independent build
            </h2>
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
                    <LinkButton to="/projects" variant="secondary" size="sm">
                      Inspect in portfolio
                    </LinkButton>
                    <ProjectLinks project={project} />
                  </div>
                </SurfaceCard>
              ))}
            </div>
          </section>
        )}

        <section aria-labelledby="industry-services-heading">
          <h2 id="industry-services-heading" className="font-display text-2xl font-semibold text-ink">
            Related engineering services
          </h2>
          <div className="mt-4 flex flex-wrap gap-3">
            {relatedServices.map((service) => (
              <Link
                key={service.slug}
                to={servicePath(service.slug)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-panel px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-emerald/55 hover:text-emerald-bright"
              >
                {service.name}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="industry-faq-heading" className="rounded-2xl border border-line bg-panel p-6 sm:p-8">
          <h2 id="industry-faq-heading" className="font-display text-2xl font-semibold text-ink">
            Frequently asked questions
          </h2>
          <div className="mt-6 divide-y divide-line">
            {industry.faqs.map((faq) => (
              <div key={faq.question} className="py-4 first:pt-0 last:pb-0">
                <h3 className="font-display text-base font-semibold text-ink">{faq.question}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-muted">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="border-t border-line bg-navy">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-5 py-10 sm:px-8">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">
              Ready to map your {industry.shortTitle.toLowerCase()} workflow?
            </h2>
            <p className="mt-2 text-slate-muted">
              Share your current process, team roles, and constraints for an honest scoped estimate.
            </p>
          </div>
          <LinkButton to={quoteUrl} variant="primary">
            Start a project brief
            <ArrowRight className="size-4" aria-hidden="true" />
          </LinkButton>
        </div>
      </section>
    </>
  );
}
