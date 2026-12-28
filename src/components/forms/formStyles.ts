export const inputBaseClasses =
  'min-h-11 w-full min-w-0 rounded-xl border bg-obsidian/90 px-4 py-3 text-base text-ink placeholder:text-slate-muted/70 shadow-[inset_0_1px_2px_rgba(0,0,0,0.28)] transition-all duration-150 focus:border-emerald-bright focus:bg-canvas focus:ring-2 focus:ring-emerald/20 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-bright sm:text-sm';

export function getInputBorderClass(hasError?: boolean): string {
  return hasError ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-400/20' : 'border-line-strong hover:border-slate-muted/70';
}
