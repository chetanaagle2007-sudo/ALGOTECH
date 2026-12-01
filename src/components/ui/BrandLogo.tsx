import { cn } from '@/lib/utils';

interface BrandLogoProps {
  className?: string;
  showTagline?: boolean;
}

/**
 * Custom geometric ALGOTECH brand emblem and wordmark.
 */
export function BrandLogo({ className, showTagline = false }: BrandLogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-3 select-none', className)}>
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#10B981]/35 bg-[#101827] shadow-[0_0_20px_rgba(16,185,129,0.15)]">
        <svg
          width="22"
          height="22"
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
          className="h-5 w-5"
        >
          <path
            d="M32 10L51 48H43.4L39.1 39.2H24.9L20.6 48H13L32 10ZM32 21.8L27.7 32.6H36.3L32 21.8Z"
            fill="#F8FAFC"
          />
          <circle cx="49" cy="15" r="5" fill="#34D399" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-lg font-bold tracking-[0.06em] text-[#F8FAFC]">
          ALGO<span className="text-[#34D399]">TECH</span>
        </span>
        {showTagline && (
          <span className="mt-1 text-[11px] font-medium tracking-wide text-[#94A3B8]">
            Intelligent Software Solutions
          </span>
        )}
      </span>
    </span>
  );
}
