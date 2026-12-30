import { useEffect, useRef } from 'react';
import { ArrowRight, CheckCircle2, X } from 'lucide-react';
import type { ProjectItem } from '@/data/projects';
import { industryPath, servicePath } from '@/data/publicRoutes';
import { LinkButton } from '@/components/ui/Button';
import { ProjectPreviewGraphic } from '@/components/projects/ProjectPreviewGraphic';
import { ProjectLinks } from '@/components/projects/ProjectLinks';

interface ProjectModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

/**
 * Accessible dialog presenting detailed verified specifications for a selected portfolio project.
 */
export function ProjectModal({ project, onClose }: ProjectModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const panel = dialog.current;
    if (!project || !panel) return;
    const opener = document.activeElement;
    if (!panel.open) panel.showModal();
    return () => {
      if (panel.open) panel.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, [project]);

  if (!project) return null;

  return (
    <dialog ref={dialog}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-xl border border-[#3b4c65] bg-navy text-ink backdrop:bg-obsidian/80"
      aria-labelledby="project-modal-title"
      onClose={onClose}
    >
      <div className="p-5 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-0.5 text-xs font-semibold text-[#34D399]">
                {project.category}
              </span>
              <span className="rounded-full border border-[#1E293B] bg-[#090B10] px-3 py-0.5 text-xs text-[#94A3B8]">
                {project.engagementType}
              </span>
            </div>
            <h2 id="project-modal-title" className="mt-3 font-display text-2xl font-bold text-[#F8FAFC]">
              {project.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label="Close project details"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#1E293B] bg-[#090B10] text-[#94A3B8] transition-colors hover:border-[#10B981]/50 hover:text-[#F8FAFC]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5">
          <ProjectPreviewGraphic project={project} gallery />
        </div>

        <p className="mt-5 text-sm leading-relaxed text-[#94A3B8] sm:text-base">{project.description}</p>
        <p className="mt-2 font-mono text-xs text-emerald-bright">{project.status}</p>

        <div className="mt-6 grid gap-px border border-slate-800 bg-slate-800 sm:grid-cols-2">
          <section className="bg-[#0d1522] p-4">
            <h3 className="font-display font-semibold text-ink">Engineering problem</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-muted">{project.challenge}</p>
          </section>
          <section className="bg-[#0d1522] p-4">
            <h3 className="font-display font-semibold text-ink">Design approach</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-muted">{project.approach}</p>
          </section>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <section className="rounded-xl border border-[#1E293B] bg-[#0d1522] p-4">
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-ink">
              Objectives
            </h3>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#94A3B8]">
              {project.objectives.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-emerald-bright" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl border border-[#1E293B] bg-[#0d1522] p-4">
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-ink">
              Development Challenges
            </h3>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#94A3B8]">
              {project.developmentChallenges.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-emerald-bright" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="mt-6">
          <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-[#F8FAFC]">
            Engineering &amp; Architecture Highlights
          </h3>
          <ul className="mt-3 space-y-2.5">
            {project.architectureHighlights.map((highlight) => (
              <li key={highlight} className="flex items-start gap-2.5 text-sm text-[#94A3B8]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
                <span>{highlight}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <section className="rounded-xl border border-[#1E293B] bg-[#0d1522] p-4">
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-ink">
              Verified Testing
            </h3>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#94A3B8]">
              {project.verifiedTesting.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-[#10B981]" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl border border-[#1E293B] bg-[#0d1522] p-4">
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-ink">
              Security Considerations
            </h3>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#94A3B8]">
              {project.securityConsiderations.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-emerald-bright" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="mt-6 rounded-xl border border-[#1E293B] bg-[#090B10] p-4">
          <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-ink">
            Actual Outcomes &amp; Transparency
          </h3>
          <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[#94A3B8]">
            {project.actualOutcomes.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="mt-6">
          <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-[#F8FAFC]">
            Technologies Used
          </h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {project.technologies.map((tech) => (
              <span
                key={tech}
                className="rounded-lg border border-[#1E293B] bg-[#090B10] px-2.5 py-1 font-mono text-xs text-[#F8FAFC]"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-[#1E293B] pt-5">
          <ProjectLinks project={project} />
          <LinkButton to={servicePath(project.relatedService)} variant="outline" size="md" onClick={onClose}>Related service</LinkButton>
          {project.relatedIndustry && (
            <LinkButton to={industryPath(project.relatedIndustry)} variant="secondary" size="md" onClick={onClose}>Related industry</LinkButton>
          )}
          <LinkButton to="/quote" variant="primary" size="md" onClick={onClose}>
            Build Something Similar
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </LinkButton>
        </div>
      </div>
    </dialog>
  );
}
