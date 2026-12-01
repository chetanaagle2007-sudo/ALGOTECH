import type { ProjectItem } from '@/data/projects';

interface ProjectPreviewGraphicProps {
  project: ProjectItem;
}

/**
 * Displays verified project screenshot when available, or an accurate system-architecture preview card.
 */
export function ProjectPreviewGraphic({ project }: ProjectPreviewGraphicProps) {
  if (project.screenshotUrl) {
    return (
      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-[#1E293B] bg-[#090B10]">
        <img
          src={project.screenshotUrl}
          alt={`${project.name} application interface preview`}
          loading="lazy"
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  const isSecurity = project.id === 'pdf-malware-analysis';

  return (
    <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-[#1E293B] bg-[#090B10] p-4">
      <div className="bg-tech-grid pointer-events-none absolute inset-0 opacity-45" aria-hidden="true" />
      <div className="relative z-10 flex h-full flex-col justify-between">
        <div className="flex items-center justify-between gap-2 border-b border-[#1E293B] pb-2">
          <span className="font-mono text-[11px] text-[#34D399]">
            {isSecurity ? 'STATIC ANALYSIS PIPELINE' : 'RDBMS REVISION WORKSPACE'}
          </span>
          <span className="rounded border border-[#1E293B] bg-[#101827] px-2 py-0.5 font-mono text-[10px] text-[#94A3B8]">
            Architecture Preview
          </span>
        </div>

        {isSecurity ? (
          <div className="my-auto grid grid-cols-3 gap-2 py-2 font-mono text-[10px]">
            <div className="rounded-lg border border-[#1E293B] bg-[#101827]/90 p-2">
              <p className="text-[#94A3B8]">PARSER</p>
              <p className="mt-1 font-semibold text-[#F8FAFC]">pikepdf</p>
              <p className="mt-0.5 text-[#34D399]">No Execution</p>
            </div>
            <div className="rounded-lg border border-[#1E293B] bg-[#101827]/90 p-2">
              <p className="text-[#94A3B8]">SIGNATURES</p>
              <p className="mt-1 font-semibold text-[#F8FAFC]">/JS /OpenAction</p>
              <p className="mt-0.5 text-[#34D399]">IOC + CVE Scan</p>
            </div>
            <div className="rounded-lg border border-[#1E293B] bg-[#101827]/90 p-2">
              <p className="text-[#94A3B8]">OUTPUT</p>
              <p className="mt-1 font-semibold text-[#F8FAFC]">0–100 Risk</p>
              <p className="mt-0.5 text-[#34D399]">JSON / Streamlit</p>
            </div>
          </div>
        ) : (
          <div className="my-auto grid grid-cols-3 gap-2 py-2 font-mono text-[10px]">
            <div className="rounded-lg border border-[#1E293B] bg-[#101827]/90 p-2">
              <p className="text-[#94A3B8]">CLIENT PWA</p>
              <p className="mt-1 font-semibold text-[#F8FAFC]">React + TS</p>
              <p className="mt-0.5 text-[#34D399]">Offline SW</p>
            </div>
            <div className="rounded-lg border border-[#1E293B] bg-[#101827]/90 p-2">
              <p className="text-[#94A3B8]">MODULES</p>
              <p className="mt-1 font-semibold text-[#F8FAFC]">SQL Sim + Quiz</p>
              <p className="mt-0.5 text-[#34D399]">Study Engine</p>
            </div>
            <div className="rounded-lg border border-[#1E293B] bg-[#101827]/90 p-2">
              <p className="text-[#94A3B8]">API LAYER</p>
              <p className="mt-1 font-semibold text-[#F8FAFC]">Express + AI</p>
              <p className="mt-0.5 text-[#34D399]">Supabase Sync</p>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
          <span>{project.engagementType}</span>
          <span className="text-[#34D399]">{project.technologies.length} Core Technologies</span>
        </div>
      </div>
    </div>
  );
}
