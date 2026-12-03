import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface SurfaceCardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  children: ReactNode;
}

export function SurfaceCard({ interactive = false, className, children, ...props }: SurfaceCardProps) {
  return (
    <div
      className={cn(
        'relative min-w-0 rounded-xl border border-[#29384c] bg-navy p-4 sm:p-6',
        interactive &&
          'transition-colors duration-200 hover:border-emerald/65 hover:bg-[#142033]',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
