import { ArrowLeft, ArrowRight, Calendar, CheckCircle2, Clock, User } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { SeoHead } from '@/components/SeoHead';
import { LinkButton } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { PUBLISHED_ARTICLES } from '@/data/articles';
import { PUBLIC_ORIGIN, industryPath, insightPath, servicePath } from '@/data/publicRoutes';
import NotFoundPage from './NotFoundPage';

export default function ArticleDetailPage() {
  const { pathname } = useLocation();
  const normalized = pathname.toLowerCase().replace(/\/$/, '');
  const article = PUBLISHED_ARTICLES.find((item) => insightPath(item.slug) === normalized);

  if (!article) return <NotFoundPage />;

  const path = insightPath(article.slug);
  const otherArticles = PUBLISHED_ARTICLES.filter((item) => item.slug !== article.slug);

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: article.title,
        description: article.metaDescription,
        articleSection: article.category,
        datePublished: article.publishedAt,
        dateModified: article.publishedAt,
        author: {
          '@type': 'Person',
          name: article.author,
        },
        publisher: {
          '@type': 'Organization',
          name: 'ALGOTECH Technologies',
          url: PUBLIC_ORIGIN,
          logo: {
            '@type': 'ImageObject',
            url: `${PUBLIC_ORIGIN}/favicon.svg`,
          },
        },
        mainEntityOfPage: PUBLIC_ORIGIN + path,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${PUBLIC_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: 'Insights', item: `${PUBLIC_ORIGIN}/insights` },
          { '@type': 'ListItem', position: 3, name: article.shortTitle, item: PUBLIC_ORIGIN + path },
        ],
      },
    ],
  };

  return (
    <>
      <SeoHead
        title={`${article.shortTitle} | ALGOTECH`}
        description={article.metaDescription}
        path={path}
        structuredData={structuredData}
      />

      <article>
        <section className="intro-frame">
          <div className="mx-auto max-w-4xl px-5 py-12 sm:px-8 lg:py-20">
            <Link
              to="/insights"
              className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-emerald-bright hover:underline"
            >
              <ArrowLeft className="size-4" aria-hidden="true" /> All insights
            </Link>

            <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-slate-muted">
              <span className="rounded-full border border-emerald/35 bg-emerald/10 px-3 py-0.5 font-semibold text-emerald-bright">
                {article.category}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <User className="size-3.5" aria-hidden="true" />
                {article.author}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                <Calendar className="size-3.5" aria-hidden="true" />
                {article.publishedAt}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Clock className="size-3.5" aria-hidden="true" />
                {article.readingTime}
              </span>
            </div>

            <h1 className="mt-4 text-balance font-display text-[clamp(2rem,4.5vw,3.4rem)] font-semibold leading-[1.08] tracking-[-0.035em] text-ink">
              {article.title}
            </h1>
            <p className="mt-5 text-base leading-relaxed text-slate-muted sm:text-lg">
              {article.summary}
            </p>
          </div>
        </section>

        <div className="mx-auto max-w-4xl space-y-10 px-5 py-12 sm:px-8 sm:py-16">
          <SurfaceCard className="studio-left-accent p-6 sm:p-7">
            <h2 className="font-display text-lg font-semibold text-ink">Key takeaways</h2>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-muted">
              {article.keyTakeaways.map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-bright" aria-hidden="true" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </SurfaceCard>

          <div className="space-y-10">
            {article.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-[1.75rem]">
                  {section.heading}
                </h2>
                <div className="mt-4 space-y-4 text-base leading-relaxed text-slate-muted">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
                {section.bullets && section.bullets.length > 0 && (
                  <ul className="mt-5 space-y-3 rounded-2xl border border-line bg-panel p-5 text-sm leading-relaxed text-slate-muted sm:p-6">
                    {section.bullets.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span className="mt-2 size-1.5 shrink-0 rounded-full bg-emerald-bright" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          <SurfaceCard className="flex flex-col gap-4 border-line bg-navy/70 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-bright">
                Related Capabilities
              </p>
              <div className="mt-2 flex flex-wrap gap-2.5">
                <Link
                  to={servicePath(article.relatedServiceSlug)}
                  className="inline-flex min-h-[40px] items-center rounded-xl border border-line bg-panel px-3.5 text-xs font-medium text-ink transition-colors hover:border-emerald/55 hover:text-emerald-bright"
                >
                  {article.relatedServiceName}
                </Link>
                {article.relatedIndustrySlug && article.relatedIndustryName && (
                  <Link
                    to={industryPath(article.relatedIndustrySlug)}
                    className="inline-flex min-h-[40px] items-center rounded-xl border border-line bg-panel px-3.5 text-xs font-medium text-ink transition-colors hover:border-emerald/55 hover:text-emerald-bright"
                  >
                    {article.relatedIndustryName}
                  </Link>
                )}
              </div>
            </div>
            <LinkButton
              to={
                article.relatedIndustrySlug
                  ? `/quote?industry=${encodeURIComponent(article.relatedIndustrySlug)}`
                  : '/quote'
              }
              variant="primary"
              size="md"
              className="shrink-0"
            >
              Discuss your project
              <ArrowRight className="size-4" aria-hidden="true" />
            </LinkButton>
          </SurfaceCard>

          {otherArticles.length > 0 && (
            <section aria-labelledby="more-insights-heading" className="border-t border-line pt-10">
              <h2 id="more-insights-heading" className="font-display text-xl font-semibold text-ink">
                More engineering guides
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {otherArticles.map((other) => (
                  <Link
                    key={other.slug}
                    to={insightPath(other.slug)}
                    className="group rounded-2xl border border-line bg-panel p-5 transition-colors hover:border-emerald/55"
                  >
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-bright">
                      {other.category}
                    </p>
                    <h3 className="mt-2 font-display text-base font-semibold text-ink transition-colors group-hover:text-emerald-bright">
                      {other.title}
                    </h3>
                    <p className="mt-2 text-xs text-slate-muted">{other.readingTime}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </article>
    </>
  );
}
