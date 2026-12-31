import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Search } from 'lucide-react';
import { SeoHead } from '@/components/SeoHead';
import { getInputBorderClass, inputBaseClasses } from '@/components/forms/formStyles';
import { PublicIntro } from '@/components/layout/PublicIntro';
import { LinkButton } from '@/components/ui/Button';
import { ServiceIcon } from '@/components/ui/ServiceIcon';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { EmptyState, FilterPills } from '@/components/ui/WorkspacePrimitives';
import { SERVICE_GROUPS, SERVICES, type ServiceGroupFilter } from '@/data/services';
import { PUBLIC_ORIGIN, servicePath } from '@/data/publicRoutes';
import { cn } from '@/lib/utils';

export default function ServicesPage() {
  const [group, setGroup] = useState<ServiceGroupFilter>('All');
  const [query, setQuery] = useState('');

  const groupOptions = useMemo(() => {
    return SERVICE_GROUPS.map((g) => ({
      value: g,
      label: g,
      count: g === 'All' ? SERVICES.length : SERVICES.filter((s) => s.group === g).length,
    }));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SERVICES.filter((service) => {
      if (group !== 'All' && service.group !== group) return false;
      if (!q) return true;
      return `${service.name} ${service.shortSummary} ${service.offerings.join(' ')} ${service.useCases.join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [group, query]);

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'ALGOTECH Technologies Software Engineering Services',
    url: `${PUBLIC_ORIGIN}/services`,
    itemListElement: SERVICES.map((service, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: service.name,
      url: `${PUBLIC_ORIGIN}${servicePath(service.slug)}`,
    })),
  };

  return (
    <>
      <SeoHead
        title="Custom Software, Web, Mobile & AI Services | ALGOTECH"
        description="Explore 9 ALGOTECH services: websites, web & mobile apps, custom CRM/ERP software, AI automation, e-commerce, UI/UX, cloud databases, and support."
        path="/services"
        structuredData={structuredData}
      />

      <PublicIntro
        eyebrow="Services"
        title="Engineering for the work your team needs to do."
        description="From public websites to internal systems and approval-gated AI workflows, we scope each engagement around the people who use the software and clear delivery criteria."
        next={{ to: '/quote', label: 'Discuss a project' }}
      >
        <div className="mt-8 space-y-4 border-t border-line pt-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <FilterPills
              options={groupOptions}
              value={group}
              onChange={setGroup}
              ariaLabel="Filter services by capability group"
            />
            <div className="relative w-full lg:max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-muted" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search services"
                placeholder="Filter capabilities…"
                className={cn(inputBaseClasses, getInputBorderClass(false), 'pl-10')}
              />
            </div>
          </div>

          <nav aria-label="Service sections" className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((service) => (
              <a
                key={service.id}
                href={`#${service.slug}`}
                className="group flex min-h-12 items-center gap-3 bg-panel px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-navy focus-visible:outline-offset-[-2px]"
              >
                <ServiceIcon name={service.iconName} className="h-4 w-4 shrink-0 text-emerald-bright" />
                <span className="flex-1 truncate transition-colors group-hover:text-emerald-bright">{service.name}</span>
                <ArrowRight className="size-3.5 shrink-0 text-slate-muted transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-emerald-bright" aria-hidden="true" />
              </a>
            ))}
          </nav>
          <div className="flex flex-wrap gap-3">
            <LinkButton to="/products" variant="primary" size="sm">
              Explore Products &amp; Licensing
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
            <LinkButton to="/partners" variant="outline" size="sm">
              Agency Partnerships
            </LinkButton>
            <LinkButton to="/industries" variant="outline" size="sm">
              Industry Solutions
            </LinkButton>
            <LinkButton to="/insights" variant="secondary" size="sm">
              Engineering Insights
            </LinkButton>
          </div>
        </div>
      </PublicIntro>

      <section className="bg-obsidian">
        <div className="mx-auto max-w-7xl space-y-6 px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          {filtered.length === 0 ? (
            <EmptyState
              icon={<Search className="h-5 w-5" aria-hidden="true" />}
              title="No matching services"
              description="Clear your search filter to inspect all 9 ALGOTECH engineering capabilities."
              action={
                <button
                  type="button"
                  onClick={() => { setGroup('All'); setQuery(''); }}
                  className="min-h-11 rounded-lg border border-emerald/50 bg-emerald/15 px-4 text-sm font-medium text-emerald-bright hover:bg-emerald/25"
                >
                  Show all 9 services
                </button>
              }
            />
          ) : (
            filtered.map((service) => (
              <SurfaceCard
                key={service.id}
                id={service.slug}
                className="studio-left-accent scroll-mt-24 p-5 sm:p-8"
              >
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald/35 bg-emerald/10 text-emerald-bright">
                        <ServiceIcon name={service.iconName} className="h-5 w-5" />
                      </span>
                      <span className="rounded-full border border-line bg-canvas px-3 py-0.5 font-mono text-[11px] uppercase tracking-wider text-slate-muted">
                        {service.group}
                      </span>
                    </div>
                    <h2 className="mt-4 font-display text-2xl font-bold text-ink">
                      {service.name}
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-slate-muted sm:text-base">
                      {service.description}
                    </p>

                    <div className="mt-5">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
                        Core Deliverables
                      </h3>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {service.offerings.map((offering) => (
                          <span
                            key={offering}
                            className="rounded-lg border border-line bg-obsidian px-3 py-1 text-xs font-medium text-ink"
                          >
                            {offering}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-6 flex flex-wrap gap-3">
                      <LinkButton to={servicePath(service.slug)} variant="outline" size="md">
                        Explore {service.name}
                      </LinkButton>
                      <LinkButton
                        to={`/quote?service=${encodeURIComponent(service.quoteOptionValue)}`}
                        variant="primary"
                        size="md"
                        className="w-full sm:w-auto"
                      >
                        Request a Quote
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </LinkButton>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
                    <div className="rounded-xl border border-line bg-[#0b121c] p-5">
                      <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-emerald-bright">
                        Key Benefits
                      </h3>
                      <ul className="mt-3 space-y-2.5 text-sm text-slate-muted">
                        {service.benefits.map((benefit) => (
                          <li key={benefit} className="flex items-start gap-2.5">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" />
                            <span>{benefit}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-line bg-[#0b121c] p-5">
                      <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-ink">
                        Suitable Use Cases
                      </h3>
                      <ul className="mt-3 space-y-2.5 text-sm text-slate-muted">
                        {service.useCases.map((useCase) => (
                          <li key={useCase} className="flex items-start gap-2.5">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-bright" aria-hidden="true" />
                            <span>{useCase}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-line bg-[#0b121c] p-5 sm:col-span-2">
                      <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-muted">
                        Delivery Stages
                      </h3>
                      <ol className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                        {service.deliveryStages.map((stage, idx) => (
                          <li key={stage} className="rounded-lg border border-line bg-navy px-3 py-2 text-xs text-ink">
                            <span className="mr-1.5 font-mono text-emerald-bright">0{idx + 1}</span>
                            {stage}
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                </div>
              </SurfaceCard>
            ))
          )}
        </div>
      </section>
    </>
  );
}
