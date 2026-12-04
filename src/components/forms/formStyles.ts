export const inputBaseClasses =
  'min-h-11 w-full min-w-0 rounded-md border bg-[#0c141f] px-3.5 py-2.5 text-base text-ink placeholder:text-slate-muted transition-colors focus:border-emerald-bright focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-bright sm:text-sm';

export function getInputBorderClass(hasError?: boolean): string {
  return hasError ? 'border-rose-400' : 'border-[#596b82] hover:border-slate-400';
}
