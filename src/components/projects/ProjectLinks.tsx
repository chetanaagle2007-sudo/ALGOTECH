import { ExternalLink, GitBranch } from 'lucide-react';
import type { ProjectItem } from '@/data/projects';
import { trackBusinessEvent } from '@/lib/analytics';

const linkClass = 'inline-flex min-h-11 items-center gap-2 rounded-lg border border-line bg-obsidian px-3 py-2 text-xs font-semibold text-ink hover:border-emerald hover:text-emerald-bright';

export function ProjectLinks({ project }: { project: ProjectItem }) {
  return (
    <>
      {project.liveUrl && <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className={linkClass}
        onClick={() => trackBusinessEvent('project_demo_click', {
          project_slug: project.slug,
          project_category: project.category,
          link_type: 'live_demo',
        })}
        aria-label={`Visit Live Project: ${project.name}`}>
        Visit Live Project <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
      </a>}
      {project.repoUrl && <a href={project.repoUrl} target="_blank" rel="noopener noreferrer" className={linkClass}
        aria-label={`View Source Code: ${project.name}`}>
        View Source Code <GitBranch className="size-3.5 shrink-0" aria-hidden="true" />
      </a>}
    </>
  );
}
