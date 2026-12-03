import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { SeoHead } from '@/components/SeoHead';
import { PublicIntro } from '@/components/layout/PublicIntro';
import { LinkButton } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TECHNOLOGY_CATEGORIES } from '@/data/technology';

export default function TechnologyPage() {
  return (
    <>
      <SeoHead
        title="Our Technology Stack"
        description="Explore the frontend, backend, database, mobile, AI, and cloud development technologies ALGOTECH uses to build reliable software."
        path="/technology"
      />

      <PublicIntro eyebrow="Technology"
        title="Choose the right tools for the job."
        description="We select frameworks, databases and infrastructure based on the people, workflows and constraints each project needs to serve."
        next={{ to: "/projects", label: "Explore technical demonstrations" }} />

      <section className="bg-[#090B10]">
        <div className="mx-auto max-w-7xl space-y-8 px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {TECHNOLOGY_CATEGORIES.map((category) => (
              <SurfaceCard key={category.id} className="flex h-full flex-col">
                <div className="border-b border-[#1E293B] pb-4">
                  <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">{category.title}</h2>
                  <p className="mt-2 text-sm text-[#94A3B8]">{category.description}</p>
                </div>

                <ul className="mt-5 space-y-3.5">
                  {category.items.map((item) => (
                    <li
                      key={item.name}
                      className="flex items-start gap-3 rounded-xl border border-[#1E293B]/80 bg-[#090B10]/80 p-3.5"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
                      <div>
                        <p className="font-mono text-sm font-semibold text-[#F8FAFC]">{item.name}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#94A3B8]">{item.role}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </SurfaceCard>
            ))}
          </div>

          <SurfaceCard className="flex flex-col items-start justify-between gap-6 border-[#10B981]/30 bg-[#101827] sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
                Unsure which stack fits your project?
              </h2>
              <p className="mt-1 text-sm text-[#94A3B8]">
                Tell us your requirements and constraints—we will recommend the simplest reliable architecture.
              </p>
            </div>
            <LinkButton to="/quote" variant="primary" size="md" className="shrink-0">
              Discuss Architecture
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
          </SurfaceCard>
        </div>
      </section>
    </>
  );
}
