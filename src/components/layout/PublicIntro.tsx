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
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14 lg:py-16">
        <div className="mb-5 inline-flex items-center gap-2.5 rounded-full border border-emerald/30 bg-emerald/10 px-3.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.15em] text-emerald-bright">
          <span className="size-1.5 shrink-0 rounded-full bg-emerald-bright" aria-hidden="true" />
          {eyebrow}
        </div>
        <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-14">
          <h1 className="max-w-[18ch] text-balance font-display text-[clamp(2.35rem,5vw,4.35rem)] leading-[1.03] font-semibold tracking-[-0.042em] text-ink">
            {title}
          </h1>
          <div className="studio-surface studio-left-accent max-w-lg rounded-2xl p-5 sm:p-6">
            <p className="text-[15px] leading-relaxed text-slate-muted sm:text-base">{description}</p>
            {next && (
              <Link
                to={next.to}
                className="group mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-emerald-bright transition-colors hover:text-ink"
              >
                {next.label}
                <ArrowRight aria-hidden="true" className="size-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
            )}
          </div>
        </div>
        {children}
      </div>
    </section>
  );
}
