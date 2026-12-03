export const inputBaseClasses =
  'min-h-11 w-full min-w-0 rounded-lg border bg-obsidian px-3 py-2.5 text-base text-ink placeholder:text-slate-muted transition-colors focus:border-emerald-bright focus:outline-none focus:ring-2 focus:ring-emerald/35 sm:text-sm';

export function getInputBorderClass(hasError?: boolean): string {
  return hasError ? 'border-rose-400' : 'border-[#46556b] hover:border-[#64748b]';
}
