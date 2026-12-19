import type { ReactNode } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

export function SkeletonBlock({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('skeleton-shimmer rounded-md', className)} />;
}

export function SkeletonList({ rows = 3 }: { rows?: number }) {
  return (
    <div aria-busy="true" className="space-y-3 py-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="rounded-lg border border-line bg-[#0c1420] p-4">
          <div className="flex items-center justify-between gap-4">
            <SkeletonBlock className="h-4 w-2/5" />
            <SkeletonBlock className="h-5 w-16 rounded-full" />
          </div>
          <SkeletonBlock className="mt-2.5 h-3 w-3/5" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center rounded-xl border border-dashed border-line-strong bg-[#0c1420]/60 px-6 py-10 text-center', className)}>
      {icon && (
        <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-navy text-emerald-bright">
          {icon}
        </span>
      )}
      <p className="font-display text-base font-semibold text-ink">{title}</p>
      {description && <p className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export interface FilterPillOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export function FilterPills<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: {
  options: ReadonlyArray<FilterPillOption<T>>;
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div role="group" aria-label={ariaLabel} className={cn('flex flex-wrap gap-2', className)}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              'inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm',
              active
                ? 'border-emerald/60 bg-emerald/15 text-emerald-bright'
                : 'border-line bg-navy text-slate-muted hover:border-line-strong hover:text-ink',
            )}
          >
            <span>{opt.label}</span>
            {typeof opt.count === 'number' && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 font-mono text-[11px] leading-none tabular-nums',
                  active ? 'bg-emerald/20 text-emerald-bright' : 'bg-[#0b111b] text-slate-muted',
                )}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function ProgressBar({
  value,
  label,
  className,
}: {
  value: number;
  label: string;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(Number.isFinite(value) ? value : 0)));
  return (
    <div className={cn('w-full', className)}>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        className="h-1.5 w-full overflow-hidden rounded-full bg-[#1a2636]"
      >
        <div
          className="h-full rounded-full bg-emerald transition-[width] duration-300"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

export function ActionBanner({
  tone = 'warning',
  title,
  action,
  className,
}: {
  tone?: 'info' | 'warning' | 'error' | 'success';
  title: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const styles = {
    info: 'border-sky-400/35 bg-sky-500/10 text-sky-200',
    warning: 'border-amber-400/35 bg-amber-500/10 text-amber-200',
    error: 'border-rose-400/35 bg-rose-500/10 text-rose-200',
    success: 'border-emerald/40 bg-emerald/10 text-emerald-bright',
  }[tone];

  const Icon = {
    info: Info,
    warning: AlertTriangle,
    error: AlertCircle,
    success: CheckCircle2,
  }[tone];

  return (
    <div
      role={tone === 'error' || tone === 'warning' ? 'alert' : 'status'}
      className={cn('flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm', styles, className)}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div className="min-w-0 leading-relaxed">{title}</div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
