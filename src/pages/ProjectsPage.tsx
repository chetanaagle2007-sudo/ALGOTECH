import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, ExternalLink, GitBranch, ShieldAlert } from 'lucide-react';
import { SeoHead } from '@/components/SeoHead';
import { LinkButton } from '@/components/ui/Button';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { ProjectModal } from '@/components/projects/ProjectModal';
import { ProjectPreviewGraphic } from '@/components/projects/ProjectPreviewGraphic';
import {
  PROJECT_CATEGORIES,
  PROJECTS,
  type ProjectCategory,
  type ProjectItem,
} from '@/data/projects';
import { cn } from '@/lib/utils';

export default function ProjectsPage() {
  const [activeCategory, setActiveCategory] = useState<ProjectCategory>('All');
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);

  const filteredProjects = useMemo(() => {
    if (activeCategory === 'All') return PROJECTS;
    return PROJECTS.filter((project) => project.categories.includes(activeCategory));
  }, [activeCategory]);

  return (
    <>
      <SeoHead
        title="Projects & Technical Portfolio"
        description="Explore verified software engineering and cybersecurity builds by ALGOTECH, including Notsopedia and the PDF Malware Analysis Toolkit."
        path="/projects"
      />

      <section className="border-b border-[#1E293B]/70 bg-[#090B10]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <SectionHeading
            as="h1"
            eyebrow="Project Portfolio"
            title="Verified software builds &amp; technical demonstrations."
            description="Every project showcased here reflects real codebases and documented engineering architecture. Independent and R&amp;D projects are labeled transparently."
          />

          <div
            role="tablist"
            aria-label="Filter projects by category"
            className="mt-8 flex flex-wrap gap-2"
          >
            {PROJECT_CATEGORIES.map((category) => {
              const isSelected = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveCategory(category)}
                  className={cn(
                    'min-h-[44px] cursor-pointer rounded-lg border px-4 py-2 text-sm font-medium transition-colors',
                    isSelected
                      ? 'border-[#34D399]/50 bg-[#10B981]/15 text-[#34D399]'
                      : 'border-[#1E293B] bg-[#101827] text-[#94A3B8] hover:border-[#334155] hover:text-[#F8FAFC]',
                  )}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-[#090B10]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            {filteredProjects.map((project) => (
              <SurfaceCard key={project.id} interactive className="flex h-full flex-col">
                <ProjectPreviewGraphic project={project} />

                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-0.5 text-xs font-semibold text-[#34D399]">
                    {project.category}
                  </span>
                  <span className="rounded-full border border-[#1E293B] bg-[#090B10] px-3 py-0.5 text-xs text-[#94A3B8]">
                    {project.engagementType}
                  </span>
                </div>

                <h2 className="mt-3 font-display text-2xl font-bold text-[#F8FAFC]">{project.name}</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{project.description}</p>

                <ul className="mt-4 space-y-2 text-xs text-[#94A3B8]">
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
                      className="rounded-md border border-[#1E293B] bg-[#090B10] px-2.5 py-1 font-mono text-xs text-[#F8FAFC]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#1E293B] pt-4">
                  <button
                    type="button"
                    onClick={() => setSelectedProject(project)}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-[#10B981]/40 bg-[#10B981]/12 px-4 py-2 text-sm font-semibold text-[#34D399] transition-colors hover:bg-[#10B981]/20"
                  >
                    Inspect Architecture
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>

                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#1E293B] bg-[#090B10] px-3.5 py-2 text-xs font-medium text-[#F8FAFC] hover:border-[#10B981]/50"
                    >
                      Live Demo
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}

                  {project.repoUrl && (
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#1E293B] bg-[#090B10] px-3.5 py-2 text-xs font-medium text-[#F8FAFC] hover:border-[#10B981]/50"
                    >
                      GitHub
                      <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </SurfaceCard>
            ))}
          </div>

          <SurfaceCard className="mt-12 flex flex-col items-start justify-between gap-6 border-[#1E293B] bg-[#101827]/70 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#34D399]" aria-hidden="true" />
              <div>
                <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
                  Want a live technical walkthrough?
                </h2>
                <p className="mt-1 text-sm text-[#94A3B8]">
                  Request a guided demo of our architecture, code quality practices, or discuss how we can build your product.
                </p>
              </div>
            </div>
            <LinkButton to="/quote" variant="primary" size="md" className="shrink-0">
              Start Your Project
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
          </SurfaceCard>
        </div>
      </section>

      <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />
    </>
  );
}
