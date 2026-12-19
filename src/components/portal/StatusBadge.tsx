import { cn } from '@/lib/utils';

const STATUS_STYLES: Record<string, string> = {
  accepted: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  approved: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  completed: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  delivered: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  paid: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  captured: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  processed: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  acknowledged: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  done: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  open: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  converted: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',

  sent: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  viewed: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  issued: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  authorized: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  in_progress: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  development: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  under_review: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  new: 'border-sky-500/40 bg-sky-500/15 text-sky-300',

  in_review: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  changes_requested: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  partially_paid: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  partially_refunded: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  refunded: 'border-violet-400/40 bg-violet-500/15 text-violet-200',
  awaiting_approval: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  advance_payment_pending: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  final_payment_pending: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  client_review: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  on_hold: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  pending: 'border-amber-500/40 bg-amber-500/15 text-amber-300',

  rejected: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  failed: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  cancelled: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  overdue: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  blocked: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  expired: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const label = typeof status === 'string' && status.trim() ? status.trim() : 'Unknown';
  const key = label.toLowerCase().replace(/[\s&-]+/g, '_');
  const style = STATUS_STYLES[key] || 'border-[#334155] bg-[#090B10] text-[#94A3B8]';
  return (
    <span
      className={cn(
        'inline-flex max-w-full shrink-0 items-center gap-1.5 break-words rounded-md border px-2 py-1 text-xs font-semibold capitalize',
        style,
        className,
      )}
    >
      <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" />
      {label.replace(/_/g, ' ')}
    </span>
  );
}
