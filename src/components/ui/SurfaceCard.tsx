import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface SurfaceCardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  children: ReactNode;
}

/**
 * Reusable Deep Navy elevated surface container with subtle border illumination.
 */
export function SurfaceCard({ interactive = false, className, children, ...props }: SurfaceCardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-[#1E293B] bg-[#101827]/85 p-6 backdrop-blur-sm',
        interactive &&
          'transition-all duration-200 hover:-translate-y-0.5 hover:border-[#10B981]/45 hover:bg-[#101827] hover:shadow-[0_12px_36px_-12px_rgba(16,185,129,0.18)]',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
