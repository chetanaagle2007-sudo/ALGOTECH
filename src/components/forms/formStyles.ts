export const inputBaseClasses =
  'w-full rounded-xl border bg-[#090B10] px-4 py-3 text-sm text-[#F8FAFC] placeholder:text-[#8494AB] transition-colors focus:border-[#34D399] focus:outline-none focus:ring-2 focus:ring-[#10B981]/25';

export function getInputBorderClass(hasError?: boolean): string {
  return hasError ? 'border-rose-500/80' : 'border-[#1E293B] hover:border-[#334155]';
}
