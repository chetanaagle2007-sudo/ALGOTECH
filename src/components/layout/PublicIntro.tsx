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
      <div className="mx-auto max-w-7xl px-5 py-11 sm:px-8 sm:py-16 lg:py-20">
        <p className="mb-7 flex items-center gap-3 font-mono text-xs font-medium uppercase tracking-[0.14em] text-emerald-bright">
          <span className="size-2 shrink-0 border border-emerald-bright" aria-hidden="true" />{eyebrow}
        </p>
        <div className="grid items-end gap-7 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-16">
          <h1 className="max-w-[20ch] text-balance font-display text-[clamp(2.5rem,6vw,5.5rem)] leading-[0.99] font-semibold tracking-[-0.055em]">{title}</h1>
          <div className="max-w-lg border-t border-line pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-7">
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
