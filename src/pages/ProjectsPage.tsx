import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, ShieldAlert } from 'lucide-react';
import { SeoHead } from '@/components/SeoHead';
import { PublicIntro } from '@/components/layout/PublicIntro';
import { LinkButton } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { ProjectModal } from '@/components/projects/ProjectModal';
import { ProjectPreviewGraphic } from '@/components/projects/ProjectPreviewGraphic';
import { ProjectLinks } from '@/components/projects/ProjectLinks';
import { useAnalyticsConsent } from '@/contexts/AnalyticsConsentContext';
import {
  PROJECT_CATEGORIES,
  PROJECTS,
  type ProjectCategory,
  type ProjectItem,
} from '@/data/projects';
import { PUBLIC_ORIGIN } from '@/data/publicRoutes';
import { trackBusinessEvent } from '@/lib/analytics';
import { cn } from '@/lib/utils';

export default function ProjectsPage() {
  const [activeCategory, setActiveCategory] = useState<ProjectCategory>('All');
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const { consent } = useAnalyticsConsent();
  const trackedPortfolioRef = useRef(false);

  useEffect(() => {
    if (consent !== 'granted') {
      trackedPortfolioRef.current = false;
      return;
    }
    if (trackedPortfolioRef.current) return;
    if (trackBusinessEvent('portfolio_view', { page_path: '/projects' }, '/projects')) {
      trackedPortfolioRef.current = true;
    }
  }, [consent]);

  const filteredProjects = useMemo(() => {
    if (activeCategory === 'All') return PROJECTS;
    return PROJECTS.filter((project) => project.categories.includes(activeCategory));
  }, [activeCategory]);

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: 'Engineering Portfolio & Verified Projects | ALGOTECH',
        description: 'Verified independent engineering builds with live demos and public repositories by ALGOTECH Technologies.',
        url: `${PUBLIC_ORIGIN}/projects`,
      },
      ...PROJECTS.map((project) => ({
        '@type': 'SoftwareSourceCode',
        name: project.name,
        description: project.tagline,
        url: project.liveUrl,
        codeRepository: project.repoUrl,
        programmingLanguage: project.technologies,
        author: { '@type': 'Organization', name: 'ALGOTECH Technologies', url: PUBLIC_ORIGIN },
      })),
    ],
  };

  return (
    <>
      <SeoHead
        title="Engineering Portfolio & Verified Projects | ALGOTECH"
        description="Inspect two verified independent builds with live demos & source: Notsopedia (AI study hub) and the PDF Malware Analysis Toolkit."
        path="/projects"
        structuredData={structuredData}
      />

      <PublicIntro eyebrow="Technical portfolio"
        title="See how the software is put together."
        description="Explore independent builds and technical demonstrations. Each entry describes its scope and the engineering decisions behind it."
        next={{ to: "/services", label: "Explore our capabilities" }}>
          <div
            role="group"
            aria-label="Filter projects by category"
            className="mt-8 flex flex-wrap gap-2 border-t border-line pt-5"
          >
            {PROJECT_CATEGORIES.map((category) => {
              const isSelected = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setActiveCategory(category)}
                  className={cn(
                    'min-h-[44px] cursor-pointer rounded-lg border px-4 py-2 text-sm font-medium transition-colors',
                    isSelected
                      ? 'border-emerald/65 bg-emerald/14 text-emerald-bright ring-1 ring-emerald/30'
                      : 'border-line bg-navy/85 text-slate-muted hover:border-line-strong hover:bg-panel-elevated hover:text-ink',
                  )}
                >
                  {category}
                </button>
              );
            })}
          </div>
      </PublicIntro>

      <section className="bg-obsidian">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="mb-8 rounded-2xl border border-line bg-panel/70 p-4 text-xs leading-relaxed text-slate-muted sm:p-5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-bright">
              Portfolio Classification Standard
            </p>
            <p className="mt-1.5">
              Every project is labeled honestly as <span className="text-ink">Independent engineering project</span>,{' '}
              <span className="text-ink">Demonstration project</span>, <span className="text-ink">Client project</span>,{' '}
              <span className="text-ink">Commercially released product</span>, or{' '}
              <span className="text-ink">Under development</span>. Private or unauthorized client work is never disclosed publicly without written permission.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-8">
            {filteredProjects.map((project) => (
              <SurfaceCard key={project.id} interactive className={cn('grid gap-5 lg:gap-8',
                project.screenshots?.length && 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)]')}>
                {Boolean(project.screenshots?.length) && <div className="min-w-0 self-start">
                  <ProjectPreviewGraphic project={project} />
                </div>}

                <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-emerald/35 bg-emerald/10 px-3 py-0.5 text-xs font-semibold text-emerald-bright">
                    {project.category}
                  </span>
                  <span className="rounded-full border border-line bg-obsidian px-3 py-0.5 text-xs text-slate-muted">
                    {project.engagementType}
                  </span>
                  <span className="rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-0.5 text-xs font-medium text-sky-200">
                    Live demo &amp; source verified
                  </span>
                </div>

                <h2 className="mt-3 font-display text-2xl font-bold text-ink">{project.name}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-muted">{project.challenge}</p>
                {project.liveNote && <p className="mt-2 text-sm text-slate-muted">{project.liveNote}</p>}

                <ul className="mt-4 space-y-2 text-xs text-slate-muted">
                  {project.architectureHighlights.slice(0, 3).map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-5 flex flex-wrap gap-1.5">
                  {project.technologies.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-md border border-line bg-obsidian px-2.5 py-1 font-mono text-xs text-ink"
                    >
                      {tech}
                    </span>
                  ))}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-4">
                  <button
                    type="button"
                    data-project-details
                    onClick={() => setSelectedProject(project)}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-emerald/40 bg-emerald/12 px-4 py-2 text-sm font-semibold text-emerald-bright transition-colors hover:bg-emerald/20"
                  >
                    Read the case study
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <ProjectLinks project={project} />
                </div>
                </div>
              </SurfaceCard>
            ))}
          </div>

          <SurfaceCard className="mt-12 flex flex-col items-start justify-between gap-6 border-line bg-navy/70 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-emerald-bright" aria-hidden="true" />
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">
                  Want a live technical walkthrough?
                </h2>
                <p className="mt-1 text-sm text-slate-muted">
                  Request a guided demo of our architecture, code quality practices, or discuss how we can build your product.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <LinkButton to="/products" variant="secondary" size="md">
                Products &amp; Licensing
              </LinkButton>
              <LinkButton to="/industries" variant="outline" size="md">
                Industry Solutions
              </LinkButton>
              <LinkButton to="/quote" variant="primary" size="md">
                Start Your Project
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </LinkButton>
            </div>
          </SurfaceCard>
        </div>
      </section>

      <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />
    </>
  );
}
