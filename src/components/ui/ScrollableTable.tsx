import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function ScrollableTable({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div role="region" aria-label={label} tabIndex={0}
      className={cn('table-scroll max-w-full overflow-x-auto overscroll-x-contain rounded-md border border-line focus-visible:outline-offset-[-2px] [&_th]:text-left [&_th]:tracking-wide', className)}>
      {children}
    </div>
  );
}
