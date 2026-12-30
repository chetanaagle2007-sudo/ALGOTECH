import { ArrowRight, BookOpen, Calendar, Clock } from 'lucide-react';
import { SeoHead } from '@/components/SeoHead';
import { PublicIntro } from '@/components/layout/PublicIntro';
import { LinkButton } from '@/components/ui/Button';
import { Reveal } from '@/components/ui/Reveal';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { EDITORIAL_BACKLOG, PUBLISHED_ARTICLES } from '@/data/articles';
import { PUBLIC_ORIGIN, insightPath } from '@/data/publicRoutes';

export default function InsightsPage() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: 'Engineering Insights & Guides | ALGOTECH Technologies',
        description:
          'Practical, original guides on AI workflow automation, custom CRM decisions, and software architecture by Chetan Aagle.',
        url: `${PUBLIC_ORIGIN}/insights`,
      },
      {
        '@type': 'Blog',
        name: 'ALGOTECH Engineering Insights',
        url: `${PUBLIC_ORIGIN}/insights`,
        publisher: {
          '@type': 'Organization',
          name: 'ALGOTECH Technologies',
          url: PUBLIC_ORIGIN,
        },
        blogPost: PUBLISHED_ARTICLES.map((article) => ({
          '@type': 'BlogPosting',
          headline: article.title,
          description: article.metaDescription,
          datePublished: article.publishedAt,
          author: { '@type': 'Person', name: article.author },
          url: `${PUBLIC_ORIGIN}${insightPath(article.slug)}`,
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${PUBLIC_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: 'Insights', item: `${PUBLIC_ORIGIN}/insights` },
        ],
      },
    ],
  };

  return (
    <>
      <SeoHead
        title="Engineering Insights & Guides | ALGOTECH"
        description="Practical guides on AI business automation, custom CRM vs SaaS, and planning custom software by ALGOTECH founder Chetan Aagle."
        path="/insights"
        structuredData={structuredData}
      />

      <PublicIntro
        eyebrow="Engineering Insights"
        title="Practical writing on software, automation, and architecture."
        description="Original guides written for founders and operations leads weighing real build-vs-buy decisions, AI approval safeguards, and custom system design—without fluff or fabricated benchmarks."
        next={{ to: '/industries', label: 'Explore industry solutions' }}
      />

      <section className="border-b border-line bg-obsidian">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:py-20">
          <div className="mb-10">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-bright">
              Published Articles
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Three foundational guides.
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {PUBLISHED_ARTICLES.map((article) => (
              <Reveal key={article.slug}>
                <article className="studio-surface-elevated studio-top-accent flex h-full flex-col justify-between rounded-3xl p-6 sm:p-7">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full border border-emerald/35 bg-emerald/10 px-3 py-0.5 text-xs font-semibold text-emerald-bright">
                        {article.category}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-muted">
                        <Clock className="size-3.5" aria-hidden="true" />
                        {article.readingTime}
                      </span>
                    </div>

                    <h3 className="mt-4 font-display text-xl font-semibold leading-snug text-ink">
                      {article.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-slate-muted">
                      {article.summary}
                    </p>
                  </div>

                  <div className="mt-6 flex flex-col gap-4 border-t border-line pt-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-muted">
                      <span>By {article.author}</span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Calendar className="size-3.5" aria-hidden="true" />
                        {article.publishedAt}
                      </span>
                    </div>
                    <LinkButton to={insightPath(article.slug)} variant="primary" size="sm" className="self-start">
                      Read article
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </LinkButton>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="editorial-band">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:py-20">
          <div className="flex items-start gap-3">
            <BookOpen className="mt-1 h-5 w-5 shrink-0 text-emerald-bright" aria-hidden="true" />
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-bright">
                Editorial Backlog
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-semibold text-ink sm:text-3xl">
                Upcoming topics (transparent schedule)
              </h2>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-muted">
                We publish full, deeply reviewed articles rather than thin placeholder pages. Below are the next nine engineering topics queued for publication.
              </p>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {EDITORIAL_BACKLOG.map((topic) => (
              <SurfaceCard key={topic.number} className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-emerald-bright tabular-nums">
                    #{String(topic.number).padStart(2, '0')}
                  </span>
                  <span className="rounded-full border border-line bg-canvas px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-muted">
                    {topic.category}
                  </span>
                </div>
                <h3 className="mt-3 font-display text-base font-semibold text-ink">{topic.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-muted">{topic.angle}</p>
              </SurfaceCard>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
