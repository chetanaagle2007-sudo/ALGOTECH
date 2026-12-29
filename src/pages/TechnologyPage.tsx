import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { SeoHead } from '@/components/SeoHead';
import { PublicIntro } from '@/components/layout/PublicIntro';
import { LinkButton } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { PUBLIC_ORIGIN } from '@/data/publicRoutes';
import { TECHNOLOGY_CATEGORIES } from '@/data/technology';

export default function TechnologyPage() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'Technology Stack — React, TypeScript, Python & Cloud | ALGOTECH',
    description: 'Frontend, backend, database, mobile, AI, and cloud technologies used by ALGOTECH Technologies.',
    url: `${PUBLIC_ORIGIN}/technology`,
    about: TECHNOLOGY_CATEGORIES.map((category) => category.title),
  };

  return (
    <>
      <SeoHead
        title="Technology Stack — React, TypeScript, Python & Cloud | ALGOTECH"
        description="Frontend, backend, PostgreSQL/Supabase, React Native, Python, AI automation & cloud stacks engineered by ALGOTECH Technologies."
        path="/technology"
        structuredData={structuredData}
      />

      <PublicIntro eyebrow="Technology"
        title="Choose the right tools for the job."
        description="We select frameworks, databases and infrastructure based on the people, workflows and constraints each project needs to serve."
        next={{ to: "/projects", label: "Explore technical demonstrations" }} />

      <section className="bg-obsidian">
        <div className="mx-auto max-w-7xl space-y-8 px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {TECHNOLOGY_CATEGORIES.map((category) => (
              <SurfaceCard key={category.id} variant="accent" interactive className="flex h-full flex-col">
                <div className="border-b border-line pb-4">
                  <h2 className="font-display text-2xl font-bold text-ink">{category.title}</h2>
                  <p className="mt-2 text-sm text-slate-muted">{category.description}</p>
                </div>

                <ul className="mt-3 divide-y divide-line">
                  {category.items.map((item) => (
                    <li
                      key={item.name}
                      className="flex items-start gap-3 py-3"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
                      <div>
                        <p className="font-mono text-sm font-semibold text-ink">{item.name}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-muted">{item.role}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </SurfaceCard>
            ))}
          </div>

          <SurfaceCard className="flex flex-col items-start justify-between gap-6 border-emerald/30 bg-navy sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-xl font-bold text-ink">
                Unsure which stack fits your project?
              </h2>
              <p className="mt-1 text-sm text-slate-muted">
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
