import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { SeoHead } from '@/components/SeoHead';
import { LinkButton } from '@/components/ui/Button';
import { ServiceIcon } from '@/components/ui/ServiceIcon';
import { PUBLIC_ORIGIN, servicePath } from '@/data/publicRoutes';
import { SERVICES } from '@/data/services';
import NotFoundPage from './NotFoundPage';

export default function ServiceDetailPage() {
  const { pathname } = useLocation();
  const service = SERVICES.find(({ slug }) => servicePath(slug) === pathname.toLowerCase().replace(/\/$/, ''));
  if (!service) return <NotFoundPage />;
  const path = servicePath(service.slug);
  const quote = `/quote?service=${encodeURIComponent(service.quoteOptionValue)}`;

  return (
    <>
      <SeoHead title={service.name} description={service.shortSummary} path={path} structuredData={{
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: service.name,
        description: service.shortSummary,
        provider: { '@type': 'Organization', name: 'ALGOTECH', url: PUBLIC_ORIGIN },
        url: PUBLIC_ORIGIN + path,
      }} />
      <section className="intro-frame">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[1.6fr_1fr] lg:items-end lg:py-20">
          <div>
            <Link to="/services" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-emerald-bright">
              <ArrowLeft className="size-4" aria-hidden="true" /> All services
            </Link>
            <h1 className="mt-6 max-w-[16ch] text-balance font-display text-[clamp(2.75rem,7vw,6rem)] font-semibold leading-[0.99] tracking-[-0.055em] text-ink">{service.name}</h1>
            <p className="mt-6 max-w-2xl text-pretty text-lg leading-relaxed text-slate-muted">{service.description}</p>
            <LinkButton to={quote} className="mt-8">Discuss this service <ArrowRight className="size-4" aria-hidden="true" /></LinkButton>
          </div>
          <aside className="architecture-grid overflow-hidden rounded-lg border border-line border-t-emerald-bright p-6 sm:p-8">
            <ServiceIcon name={service.iconName} className="size-8 text-emerald-bright" />
            <h2 className="mt-5 font-display text-2xl font-semibold text-ink">What we can build</h2>
            <ul className="mt-4 divide-y divide-line border-y border-line bg-[#0c141f] px-4 text-slate-muted">
              {service.offerings.map((offering) => <li className="py-3" key={offering}>{offering}</li>)}
            </ul>
          </aside>
        </div>
      </section>
      <div className="mx-auto grid max-w-7xl gap-14 px-5 py-16 sm:px-8 md:grid-cols-2">
        <section>
          <h2 className="font-display text-3xl font-semibold text-ink">Where it fits</h2>
          <ul className="mt-5 space-y-4">
            {service.useCases.map((example) => <li className="border-l border-slate-700 pl-4 leading-relaxed text-slate-muted" key={example}>{example}</li>)}
          </ul>
        </section>
        <section>
          <h2 className="font-display text-3xl font-semibold text-ink">What we design for</h2>
          <ul className="mt-5 list-disc space-y-4 pl-5 leading-relaxed text-slate-muted marker:text-emerald-bright">
            {service.benefits.map((benefit) => <li key={benefit}>{benefit}</li>)}
          </ul>
        </section>
      </div>
      <section className="border-t border-slate-800 bg-navy">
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
