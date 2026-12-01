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
        'relative rounded-2xl border border-[#1E293B] bg-gradient-to-b from-[#111A2B]/90 to-[#0C121E]/95 p-6 shadow-[inset_0_1px_0_rgba(248,250,252,0.04)]',
        interactive &&
          'transition-all duration-200 hover:-translate-y-0.5 hover:border-[#10B981]/45 hover:shadow-[0_16px_40px_-14px_rgba(16,185,129,0.2)]',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
