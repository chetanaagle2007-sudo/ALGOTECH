import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface SurfaceCardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  variant?: 'default' | 'elevated' | 'accent';
  children: ReactNode;
}

export function SurfaceCard({
  interactive = false,
  variant = 'default',
  className,
  children,
  ...props
}: SurfaceCardProps) {
  return (
    <div
      className={cn(
        'relative min-w-0 rounded-xl border border-line p-4 sm:p-6',
        variant === 'default' && 'studio-surface',
        variant === 'elevated' && 'bg-panel-elevated shadow-[0_8px_24px_-12px_rgba(0,0,0,0.55)]',
        variant === 'accent' && 'studio-surface studio-top-accent',
        interactive &&
          'transition-colors duration-200 hover:border-emerald/70 hover:bg-[#142033] focus-within:border-emerald/70',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
