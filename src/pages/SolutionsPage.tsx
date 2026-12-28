import { useState } from 'react';
import {
  ArrowRight,
  Bot,
  Building2,
  CloudCog,
  GraduationCap,
  Layers,
  Receipt,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { SeoHead } from '@/components/SeoHead';
import { PublicIntro } from '@/components/layout/PublicIntro';
import { LinkButton } from '@/components/ui/Button';
import { Reveal } from '@/components/ui/Reveal';
import {
  SOLUTION_BLUEPRINTS,
  SOLUTION_CATEGORIES,
  type SolutionBlueprint,
  type SolutionCategory,
} from '@/data/solutions';
import { PUBLIC_ORIGIN, servicePath } from '@/data/publicRoutes';
import { cn } from '@/lib/utils';

const ICONS: Record<SolutionBlueprint['iconName'], typeof Layers> = {
  Layers,
  Bot,
  Building2,
  Receipt,
  ShoppingBag,
  ShieldAlert,
  GraduationCap,
  CloudCog,
};

export default function SolutionsPage() {
  const [selectedCategory, setSelectedCategory] = useState<SolutionCategory>('All');

  const visibleSolutions =
    selectedCategory === 'All'
      ? SOLUTION_BLUEPRINTS
      : SOLUTION_BLUEPRINTS.filter((item) => item.category === selectedCategory);

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Solutions & Industry Architecture Blueprints | ALGOTECH Technologies',
    description:
      'Custom software, AI automation, enterprise systems, billing reconciliation, cloud, and security architecture blueprints tailored to business requirements.',
    url: `${PUBLIC_ORIGIN}/solutions`,
  };

  return (
    <>
      <SeoHead
        title="Solutions & Industry Blueprints | ALGOTECH"
        description="Explore custom software, SaaS, AI automation, enterprise systems, e-commerce, cybersecurity tooling, education, and cloud architecture blueprints built by ALGOTECH Technologies."
        path="/solutions"
        structuredData={structuredData}
      />

      <PublicIntro
        eyebrow="Solutions & Industries"
        title="Tailored architecture blueprints for real operational problems."
        description="Every business operates differently. Explore how ALGOTECH Technologies approaches custom software, intelligent automation, industry workflows, cloud modernization, and security-conscious systems — scoped transparently to your actual requirements."
        next={{ to: '/projects', label: 'Inspect verified independent projects' }}
      >
        <p className="mt-6 max-w-3xl rounded-2xl border border-line bg-canvas/80 px-4 py-3 text-xs leading-relaxed text-slate-muted">
          <strong className="font-semibold text-emerald-bright">Transparent framing:</strong> These blueprints represent our engineering approach and reusable architecture patterns — not fabricated client case studies or guaranteed third-party outcomes.
        </p>
      </PublicIntro>

      <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:py-20">
        <div
          role="tablist"
          aria-label="Filter solution blueprints by category"
          className="mb-10 flex flex-wrap gap-2"
        >
          {SOLUTION_CATEGORIES.map((category) => {
            const active = category === selectedCategory;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={cn(
                  'inline-flex min-h-[42px] cursor-pointer items-center rounded-xl border px-4 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'border-emerald/65 bg-emerald/14 text-emerald-bright ring-1 ring-emerald/30'
                    : 'border-line bg-panel text-slate-muted hover:border-line-strong hover:bg-navy/70 hover:text-ink',
                )}
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {visibleSolutions.map((solution) => {
            const Icon = ICONS[solution.iconName];
            return (
              <Reveal key={solution.id}>
                <article className="studio-surface-elevated flex h-full flex-col justify-between rounded-3xl p-6 sm:p-8">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="inline-flex size-11 items-center justify-center rounded-2xl border border-emerald/35 bg-emerald/10 text-emerald-bright">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="rounded-full border border-line bg-canvas px-3 py-1 font-mono text-[11px] font-medium text-slate-muted">
                        {solution.category}
                      </span>
                    </div>

                    <p className="mt-5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-bright">
                      {solution.eyebrow}
                    </p>
                    <h2 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-ink">
                      {solution.title}
                    </h2>

                    <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-muted">
                      <p>
                        <strong className="font-semibold text-ink">Problem:</strong> {solution.problem}
                      </p>
                      <p>
                        <strong className="font-semibold text-ink">Architecture:</strong>{' '}
                        {solution.architecturePattern}
                      </p>
                    </div>

                    <div className="mt-5 border-t border-line pt-4">
                      <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
                        Key Capabilities
                      </p>
                      <ul className="mt-2.5 space-y-1.5 text-sm text-slate-muted">
                        {solution.capabilities.map((cap) => (
                          <li key={cap} className="flex items-start gap-2">
                            <span
                              className="mt-2 size-1.5 shrink-0 rounded-full bg-emerald-bright"
                              aria-hidden="true"
                            />
                            <span>{cap}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-5 rounded-2xl border border-line bg-canvas/80 p-4">
                      <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-bright">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Security Built In
                      </p>
                      <ul className="mt-2 space-y-1 text-xs leading-relaxed text-slate-muted">
                        {solution.securityNotes.map((note) => (
                          <li key={note}>{note}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5">
                    <LinkButton
                      to={`/quote?service=${encodeURIComponent(solution.quoteServiceParam)}`}
                      size="sm"
                      variant="primary"
                    >
                      Scope This Solution
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </LinkButton>
                    <Link
                      to={servicePath(solution.relatedServiceSlug)}
                      className="inline-flex min-h-[40px] items-center rounded-xl border border-line bg-panel px-3.5 text-xs font-medium text-ink transition-colors hover:border-emerald/55 hover:text-emerald-bright"
                    >
                      {solution.relatedServiceName}
                    </Link>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>

        <div className="studio-surface mt-14 flex flex-col items-start justify-between gap-6 rounded-3xl p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-bright">
              Custom Feasibility Review
            </p>
            <h2 className="mt-2 font-display text-2xl font-semibold text-ink sm:text-3xl">
              Have a requirement outside these blueprints?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-muted">
              ALGOTECH evaluates custom software, mobile, desktop, integration, research, and modernization proposals individually — with honest scoping of feasibility, timeline, and trade-offs.
            </p>
          </div>
          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
            <LinkButton to="/quote" size="md" variant="primary">
              Request a Consultation
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
            <LinkButton to="/support" size="md" variant="secondary">
              Support Hub
            </LinkButton>
          </div>
        </div>
      </section>
    </>
  );
}
