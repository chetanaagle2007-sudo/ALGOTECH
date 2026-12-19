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
    <section className="intro-frame">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:py-22">
        <p className="mb-7 flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-emerald-bright">
          <span className="size-2 shrink-0 rounded-[2px] border border-emerald-bright bg-emerald/25" aria-hidden="true" />
          {eyebrow}
        </p>
        <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,1.58fr)_minmax(0,1fr)] lg:gap-16">
          <h1 className="max-w-[19ch] text-balance font-display text-[clamp(2.45rem,5.8vw,5.2rem)] leading-[1.0] font-semibold tracking-[-0.048em] text-ink">{title}</h1>
          <div className="max-w-lg border-t border-line pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
            <p className="text-base leading-relaxed text-slate-muted sm:text-lg">{description}</p>
            {next && <Link to={next.to} className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-emerald-bright transition-colors hover:text-ink">
              {next.label}<ArrowRight aria-hidden="true" className="size-4 shrink-0" />
            </Link>}
          </div>
        </div>
        {children}
      </div>
    </section>
  );
}
