import { useState } from 'react';
import { ArrowRight, CheckCircle2, FileCheck2, FolderKanban, Inbox, Receipt } from 'lucide-react';
import { cn } from '@/lib/utils';

const STAGES = [
  {
    step: '01',
    title: 'Public intake',
    shortDesc: 'Durable brief with validation & spam defense.',
    artifact: 'Structured enquiry',
    detail: 'Contact and quote briefs are validated server-side, rate-limited, and recorded durably before review.',
    checks: ['Required fields & currency scoping', 'Anti-spam & bounded deduplication'],
    icon: Inbox,
  },
  {
    step: '02',
    title: 'Versioned scope',
    shortDesc: 'Line-item proposals locked by version.',
    artifact: 'Proposal PDF & decision',
    detail: 'Every scope revision carries a version number. Acceptance locks that exact version with an immutable timestamp.',
    checks: ['Deliverables & milestone schedule', 'Stale-version conflict protection'],
    icon: FileCheck2,
  },
  {
    step: '03',
    title: 'Private delivery',
    shortDesc: 'Role-isolated workspace for files & tasks.',
    artifact: 'Client workspace',
    detail: 'Milestones, client-visible tasks, threaded messages, and versioned private documents live in one protected portal.',
    checks: ['Private buckets with digest checks', 'Grant revocation & tenant isolation'],
    icon: FolderKanban,
  },
  {
    step: '04',
    title: 'Verified billing',
    shortDesc: 'Minor-unit invoices & auditable records.',
    artifact: 'Invoice PDF & ledger',
    detail: 'Invoices calculate totals in integer minor units and tie back to accepted proposals with downloadable PDFs.',
    checks: ['Draft invoices stay hidden until issued', 'Signed provider webhook reconciliation'],
    icon: Receipt,
  },
] as const;

export function DeliveryBlueprint() {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = STAGES[activeIndex];
  const ActiveIcon = active.icon;

  return (
    <figure className="studio-surface-elevated min-w-0 overflow-hidden rounded-2xl bg-[#0b121c]">
      <figcaption className="flex items-center justify-between gap-3 border-b border-line bg-[#0d1522] px-4 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-ink sm:px-5">
        <span className="flex items-center gap-2.5">
          <span className="size-2 shrink-0 rounded-full bg-emerald-bright" aria-hidden="true" />
          Delivery system blueprint
        </span>
        <span className="shrink-0 whitespace-nowrap rounded border border-line bg-[#090B10] px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-bright tabular-nums">
          Stage {active.step} / 04
        </span>
      </figcaption>

      <div className="architecture-grid p-4 sm:p-5">
        <div role="tablist" aria-label="Delivery stages" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {STAGES.map((stage, index) => {
            const Icon = stage.icon;
            const selected = index === activeIndex;
            return (
              <button
                key={stage.step}
                type="button"
                role="tab"
                id={`blueprint-tab-${stage.step}`}
                aria-selected={selected}
                aria-controls={`blueprint-panel-${stage.step}`}
                onClick={() => setActiveIndex(index)}
                className={cn(
                  'group flex min-h-[68px] cursor-pointer items-start gap-3 rounded-lg border p-3 text-left transition-colors',
                  selected
                    ? 'border-emerald/75 bg-[#12262e] text-ink'
                    : 'border-line bg-[#0f1826]/95 text-slate-muted hover:border-line-strong hover:text-ink',
                )}
              >
                <span
                  className={cn(
                    'grid size-9 shrink-0 place-items-center rounded-md border transition-colors',
                    selected
                      ? 'border-emerald/60 bg-emerald/15 text-emerald-bright'
                      : 'border-line bg-[#0b111b] text-slate-muted group-hover:text-emerald-bright',
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 font-display text-sm font-semibold text-ink">
                    <span className="font-mono text-[11px] text-emerald-bright">{stage.step}</span>
                    <span className="truncate">{stage.title}</span>
                  </span>
                  <span className="mt-0.5 block text-xs leading-snug text-slate-muted">{stage.shortDesc}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id={`blueprint-panel-${active.step}`}
          aria-labelledby={`blueprint-tab-${active.step}`}
          className="studio-left-accent mt-4 rounded-lg border border-line bg-[#0d1624] p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pl-1.5">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-emerald-bright">
              <ActiveIcon className="size-3.5" aria-hidden="true" />
              {active.artifact}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-muted">
              Select stage <ArrowRight className="size-3" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 pl-1.5 text-sm leading-relaxed text-ink/90">{active.detail}</p>
          <ul className="mt-3 space-y-1.5 pl-1.5">
            {active.checks.map((item) => (
              <li key={item} className="flex items-center gap-2 text-xs text-slate-muted">
                <CheckCircle2 className="size-3.5 shrink-0 text-emerald" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </figure>
  );
}
