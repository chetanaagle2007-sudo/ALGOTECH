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
        variant === 'elevated' && 'studio-surface-elevated',
        variant === 'accent' && 'studio-surface studio-top-accent',
        interactive &&
          'transition-all duration-200 hover:border-emerald/60 hover:bg-[#131f31] focus-within:border-emerald/70',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
