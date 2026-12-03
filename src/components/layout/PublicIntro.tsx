import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export function PublicIntro({ eyebrow, title, description, next, children }: {
  eyebrow: string;
  title: string;
  description: string;
  next?: { to: string; label: string };
  children?: ReactNode;
}) {
  return (
    <section className="border-b border-[#29384c] bg-obsidian">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-18 lg:py-22">
        <p className="mb-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-emerald-bright">
          <span className="h-px w-8 shrink-0 bg-emerald" aria-hidden="true" />{eyebrow}
        </p>
        <div className="grid items-end gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:gap-12">
          <h1 className="max-w-[23ch] text-balance font-display text-[clamp(2.4rem,5.6vw,5rem)] leading-[1.02] font-semibold tracking-[-0.045em]">{title}</h1>
          <div className="max-w-lg border-l border-[#3b524d] pl-4 sm:pl-6">
            <p className="text-base leading-relaxed text-slate-muted sm:text-lg">{description}</p>
            {next && <Link to={next.to} className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-emerald-bright hover:underline">
              {next.label}<ArrowRight aria-hidden="true" className="size-4 shrink-0" />
            </Link>}
          </div>
        </div>
        {children}
      </div>
    </section>
  );
}
