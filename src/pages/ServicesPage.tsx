import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { SeoHead } from '@/components/SeoHead';
import { LinkButton } from '@/components/ui/Button';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ServiceIcon } from '@/components/ui/ServiceIcon';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { SERVICES } from '@/data/services';

export default function ServicesPage() {
  return (
    <>
      <SeoHead
        title="Software Development Services"
        description="Explore ALGOTECH services: Website Development, Web Applications, Mobile Apps, Custom Software, AI & Automation, E-commerce, UI/UX Design, Cloud & Databases, and Maintenance."
        path="/services"
      />

      <section className="border-b border-[#1E293B]/70 bg-[#090B10]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <SectionHeading
            as="h1"
            eyebrow="Services"
            title="Focused software services engineered for clarity, reliability, and scale."
            description="Every capability we offer reflects real engineering disciplines our team delivers—from initial UI/UX architecture to production cloud deployment and ongoing support."
          />

          {/* Quick Jump Index */}
          <nav aria-label="Service sections" className="mt-10 flex flex-wrap gap-2">
            {SERVICES.map((service) => (
              <a
                key={service.id}
                href={`#${service.slug}`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#1E293B] bg-[#101827] px-3.5 py-2 text-xs font-medium text-[#94A3B8] transition-colors hover:border-[#10B981]/50 hover:text-[#34D399]"
              >
                <ServiceIcon name={service.iconName} className="h-3.5 w-3.5 text-[#10B981]" />
                <span>{service.name}</span>
              </a>
            ))}
          </nav>
        </div>
      </section>

      <section className="bg-[#090B10]">
        <div className="mx-auto max-w-7xl space-y-8 px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          {SERVICES.map((service, idx) => (
            <SurfaceCard
              key={service.id}
              id={service.slug}
              className="scroll-mt-24 p-6 sm:p-8"
            >
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 text-[#34D399]">
                      <ServiceIcon name={service.iconName} className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#94A3B8]">
                      {String(idx + 1).padStart(2, '0')} / CAPABILITY
                    </span>
                  </div>
                  <h2 className="mt-4 font-display text-2xl font-bold text-[#F8FAFC]">
                    {service.name}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#94A3B8] sm:text-base">
                    {service.description}
                  </p>

                  <div className="mt-5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F8FAFC]">
                      Core Deliverables
                    </h3>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {service.offerings.map((offering) => (
                        <span
                          key={offering}
                          className="rounded-lg border border-[#1E293B] bg-[#090B10] px-3 py-1 text-xs font-medium text-[#F8FAFC]"
                        >
                          {offering}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6">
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

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-7">
                  <div className="rounded-xl border border-[#1E293B] bg-[#090B10]/70 p-5">
                    <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-[#34D399]">
                      Key Benefits
                    </h3>
                    <ul className="mt-3 space-y-2.5 text-sm text-[#94A3B8]">
                      {service.benefits.map((benefit) => (
                        <li key={benefit} className="flex items-start gap-2.5">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-[#1E293B] bg-[#090B10]/70 p-5">
                    <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-[#F8FAFC]">
                      Suitable Use Cases
                    </h3>
                    <ul className="mt-3 space-y-2.5 text-sm text-[#94A3B8]">
                      {service.useCases.map((useCase) => (
                        <li key={useCase} className="flex items-start gap-2.5">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#34D399]" aria-hidden="true" />
                          <span>{useCase}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </SurfaceCard>
          ))}
        </div>
      </section>
    </>
  );
}
