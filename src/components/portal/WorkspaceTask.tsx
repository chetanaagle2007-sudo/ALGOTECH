import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

export function WorkspaceTask({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group rounded-lg border border-line bg-[#0c141f]">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-md px-4 py-3 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
        <span>{title}</span>
        <ChevronDown className="size-4 shrink-0 text-emerald-bright group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="border-t border-line px-4 pb-4">{children}</div>
    </details>
  );
}
