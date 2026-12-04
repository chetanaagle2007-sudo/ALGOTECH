import { ArrowDown, FileCheck2, FolderKanban, Inbox } from 'lucide-react';

const stages = [
  { title: 'Public intake', description: 'An enquiry captures the work your team needs to review.', icon: Inbox },
  { title: 'Shared scope', description: 'A proposal turns the brief into deliverables and decisions.', icon: FileCheck2 },
  { title: 'Private delivery', description: 'A client workspace connects milestones, files and approvals.', icon: FolderKanban },
];

export function DeliveryBlueprint() {
  return (
    <figure className="min-w-0 overflow-hidden rounded-lg border border-line bg-[#0c131e]">
      <figcaption className="flex items-center gap-3 border-b border-line px-4 py-4 text-sm font-semibold text-ink sm:px-6">
        <span className="size-2 shrink-0 bg-emerald-bright" aria-hidden="true" />
        From enquiry to delivery
      </figcaption>
      <ol className="architecture-grid grid gap-0 px-4 py-5 sm:px-6 sm:py-7">
        {stages.map(({ title, description, icon: Icon }, index) => (
          <li key={title}>
            {index > 0 && <div className="flex h-7 w-10 items-center justify-center text-emerald-bright" aria-hidden="true"><ArrowDown className="size-4" /></div>}
            <div className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-start gap-3 rounded-md border border-line bg-[#111e2a] p-3 sm:p-4">
              <span className="grid size-10 place-items-center rounded-sm border border-emerald/40 bg-[#132d2b] text-emerald-bright">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-display font-semibold text-ink">{title}</p>
                <p className="mt-1 text-sm leading-relaxed text-slate-muted">{description}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </figure>
  );
}
