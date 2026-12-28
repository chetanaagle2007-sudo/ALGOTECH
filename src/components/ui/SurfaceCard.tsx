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
        'relative min-w-0 rounded-2xl border border-line p-5 sm:p-6',
        variant === 'default' && 'studio-surface',
        variant === 'elevated' && 'studio-surface-elevated',
        variant === 'accent' && 'studio-surface studio-top-accent',
        interactive &&
          'transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald/50 hover:bg-panel-elevated hover:shadow-[0_24px_48px_-28px_rgba(16,185,129,0.16)] focus-within:border-emerald/70',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
