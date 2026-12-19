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
    <section className="intro-frame -mt-[4.25rem] pt-[5.75rem] sm:-mt-[4.75rem] sm:pt-[6.75rem]">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:py-20">
        <div className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-emerald/35 bg-emerald/10 px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-bright">
          <span className="size-1.5 shrink-0 rounded-full bg-emerald-bright" aria-hidden="true" />
          {eyebrow}
        </div>
        <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] lg:gap-16">
          <h1 className="max-w-[18ch] text-balance font-display text-[clamp(2.5rem,5.9vw,5.25rem)] leading-[0.99] font-semibold tracking-[-0.048em] text-ink">
            {title}
          </h1>
          <div className="studio-surface max-w-lg rounded-2xl p-5 sm:p-6">
            <p className="text-base leading-relaxed text-slate-muted">{description}</p>
            {next && (
              <Link
                to={next.to}
                className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-emerald-bright transition-colors hover:text-ink"
              >
                {next.label}
                <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
              </Link>
            )}
          </div>
        </div>
        {children}
      </div>
    </section>
  );
}
