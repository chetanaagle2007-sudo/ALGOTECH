import { useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  GitBranch,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { SeoHead } from '@/components/SeoHead';
import { BusinessMgmtSchematic } from '@/components/products/BusinessMgmtSchematic';
import { LinkButton } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { useAnalyticsConsent } from '@/contexts/AnalyticsConsentContext';
import { PUBLISHED_PRODUCTS } from '@/data/products';
import { PUBLIC_ORIGIN, industryPath, productPath, servicePath } from '@/data/publicRoutes';
import { SERVICES } from '@/data/services';
import { trackBusinessEvent } from '@/lib/analytics';
import NotFoundPage from './NotFoundPage';

export default function ProductDetailPage() {
  const { pathname } = useLocation();
  const { consent } = useAnalyticsConsent();
  const trackedRef = useRef<string | null>(null);
  const normalized = pathname.toLowerCase().replace(/\/$/, '');
  const product = PUBLISHED_PRODUCTS.find((item) => productPath(item.slug) === normalized);

  useEffect(() => {
    if (!product || consent !== 'granted') return;
    const key = `${product.slug}:${consent}`;
    if (trackedRef.current === key) return;
    if (
      trackBusinessEvent(
        'product_view',
        { product_slug: product.slug, product_stage: product.stageCode },
        productPath(product.slug),
      )
    ) {
      trackedRef.current = key;
    }
  }, [product, consent]);

  if (!product) return <NotFoundPage />;

  const path = productPath(product.slug);
  const quoteUrl = `/quote?service=${encodeURIComponent(product.quoteServiceParam)}&product=${encodeURIComponent(product.slug)}`;
  const relatedServices = product.relatedServiceSlugs
    .map((slug) => SERVICES.find((s) => s.slug === slug))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        name: product.name,
        description: product.metaDescription,
        applicationCategory: 'BusinessApplication',
        operatingSystem: product.supportedPlatforms.join('; '),
        url: PUBLIC_ORIGIN + path,
        author: {
          '@type': 'Organization',
          name: 'ALGOTECH Technologies',
          url: PUBLIC_ORIGIN,
        },
        // Intentionally NO Offer, NO price, and NO AggregateRating while checkout is disabled.
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${PUBLIC_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: 'Products', item: `${PUBLIC_ORIGIN}/products` },
          { '@type': 'ListItem', position: 3, name: product.shortTitle, item: PUBLIC_ORIGIN + path },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: product.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      },
    ],
  };

  const handleInquiryClick = (ctaSource: string) => {
    trackBusinessEvent(
      'product_inquiry',
      { product_slug: product.slug, product_stage: product.stageCode, cta_source: ctaSource },
      path,
    );
  };

  return (
    <>
      <SeoHead
        title={`${product.shortTitle} | ALGOTECH`}
        description={product.metaDescription}
        path={path}
        structuredData={structuredData}
      />

      <section className="intro-frame">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:py-16">
          <Link
            to="/products"
            className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-emerald-bright hover:underline"
          >
            <ArrowLeft className="size-4" aria-hidden="true" /> All products
          </Link>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <span className="rounded-full border border-emerald/35 bg-emerald/10 px-3 py-0.5 text-xs font-semibold text-emerald-bright">
              {product.ownershipType}
            </span>
            <span className="rounded-full border border-amber-400/35 bg-amber-500/10 px-3 py-0.5 text-xs font-medium text-amber-200">
              {product.releaseStatus}
            </span>
          </div>

          <p className="mt-5 font-mono text-xs uppercase tracking-[0.14em] text-slate-muted">
            {product.eyebrow}
          </p>
          <h1 className="mt-2 max-w-[20ch] text-balance font-display text-[clamp(2.1rem,5vw,4rem)] font-semibold leading-[1.04] tracking-[-0.04em] text-ink">
            {product.name}
          </h1>
          <p className="mt-5 max-w-3xl text-base leading-relaxed text-slate-muted sm:text-lg">
            {product.summary}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <LinkButton to={quoteUrl} size="lg" variant="primary" onClick={() => handleInquiryClick('hero_primary')}>
              Request product details
              <ArrowRight className="size-4" aria-hidden="true" />
            </LinkButton>
            <LinkButton to="/contact" size="lg" variant="secondary" onClick={() => handleInquiryClick('hero_licensing')}>
              Ask about licensing
            </LinkButton>
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="inline-flex min-h-[48px] cursor-not-allowed items-center gap-2 rounded-xl border border-line bg-panel px-4 text-sm font-medium text-slate-muted opacity-80"
            >
              <Lock className="size-4" aria-hidden="true" />
              Direct checkout disabled
            </button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-12 px-5 py-12 sm:px-8 sm:py-16">
        {/* Visual / Provenance */}
        {product.visualType === 'schematic' ? (
          <BusinessMgmtSchematic provenance={product.visualProvenance} />
        ) : (
          <section aria-label="Verified demonstration screenshots" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-semibold text-ink">Verified visual provenance</h2>
              <p className="text-xs text-slate-muted">{product.visualProvenance}</p>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {product.screenshots?.map((shot) => (
                <figure key={shot.src} className="overflow-hidden rounded-2xl border border-line bg-panel">
                  <img
                    src={shot.src}
                    srcSet={shot.src720 ? `${shot.src720} 720w, ${shot.src} ${shot.width}w` : undefined}
                    sizes={shot.src720 ? '(max-width: 768px) calc(100vw - 2.5rem), 400px' : undefined}
                    alt={shot.alt}
                    width={shot.width}
                    height={shot.height}
                    loading="lazy"
                    decoding="async"
                    className="h-52 w-full bg-canvas object-cover object-top"
                  />
                  <figcaption className="border-t border-line px-3.5 py-2.5 text-xs text-slate-muted">
                    {shot.caption}
                  </figcaption>
                </figure>
              ))}
            </div>
            {(product.liveDemoUrl || product.repoUrl) && (
              <div className="flex flex-wrap gap-3 pt-1">
                {product.liveDemoUrl && (
                  <a
                    href={product.liveDemoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackBusinessEvent(
                        'project_demo_click',
                        { project_slug: product.slug, link_type: 'live_demo' },
                        path,
                      )
                    }
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-panel px-4 text-xs font-semibold text-ink hover:border-emerald hover:text-emerald-bright"
                  >
                    Open Live Public Demo
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                )}
                {product.repoUrl && (
                  <a
                    href={product.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-panel px-4 text-xs font-semibold text-ink hover:border-emerald hover:text-emerald-bright"
                  >
                    Inspect Public Source Repo
                    <GitBranch className="size-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            )}
          </section>
        )}

        {/* Problem & Who It Serves */}
        <div className="grid gap-6 md:grid-cols-2">
          <SurfaceCard className="p-6">
            <h2 className="font-display text-xl font-semibold text-ink">Business problem</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-muted sm:text-base">{product.businessProblem}</p>
          </SurfaceCard>
          <SurfaceCard className="p-6">
            <div className="flex items-center gap-2 text-emerald-bright">
              <Users className="size-5" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold text-ink">Who it serves</h2>
            </div>
            <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-muted">
              {product.whoItServes.map((audience) => (
                <li key={audience} className="flex items-start gap-2.5">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-emerald-bright" aria-hidden="true" />
                  <span>{audience}</span>
                </li>
              ))}
            </ul>
          </SurfaceCard>
        </div>

        {/* Capabilities & Supported Platforms */}
        <div className="grid gap-6 md:grid-cols-2">
          <SurfaceCard className="p-6">
            <h2 className="font-display text-xl font-semibold text-ink">Verified capabilities</h2>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-muted">
              {product.verifiedCapabilities.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </SurfaceCard>

          <SurfaceCard className="p-6">
            <h2 className="font-display text-xl font-semibold text-ink">Supported platforms &amp; stack</h2>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-muted">
              {product.supportedPlatforms.map((platform) => (
                <li key={platform} className="flex items-start gap-2.5">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-emerald-bright" aria-hidden="true" />
                  <span>{platform}</span>
                </li>
              ))}
            </ul>
            <div className="mt-5 flex flex-wrap gap-1.5 border-t border-line pt-4">
              {product.technologies.map((tech) => (
                <span key={tech} className="rounded-md border border-line bg-obsidian px-2.5 py-1 font-mono text-xs text-ink">
                  {tech}
                </span>
              ))}
            </div>
          </SurfaceCard>
        </div>

        {/* Included vs Excluded */}
        <div className="grid gap-6 md:grid-cols-2">
          <SurfaceCard className="border-emerald/30 p-6">
            <h2 className="font-display text-xl font-semibold text-emerald-bright">What is included</h2>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-muted">
              {product.includedItems.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </SurfaceCard>

          <SurfaceCard className="border-amber-400/30 p-6">
            <h2 className="font-display text-xl font-semibold text-amber-300">What is excluded</h2>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-muted">
              {product.excludedItems.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <XCircle className="mt-0.5 size-4 shrink-0 text-amber-400" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </SurfaceCard>
        </div>

        {/* Buyer Prerequisites & Honest Limitations */}
        <div className="grid gap-6 md:grid-cols-2">
          <SurfaceCard className="p-6">
            <h2 className="font-display text-xl font-semibold text-ink">Buyer prerequisites</h2>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-muted">
              {product.prerequisites.map((req) => (
                <li key={req} className="border-l-2 border-emerald/55 pl-3.5">{req}</li>
              ))}
            </ul>
          </SurfaceCard>

          <SurfaceCard className="p-6">
            <div className="flex items-center gap-2 text-amber-300">
              <ShieldAlert className="size-5" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold text-ink">Honest limitations</h2>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-muted">
              {product.limitations.map((lim) => (
                <li key={lim} className="border-l-2 border-amber-400/50 pl-3.5">{lim}</li>
              ))}
            </ul>
          </SurfaceCard>
        </div>

        {/* Rights, Licensing & External Listings */}
        <SurfaceCard className="studio-left-accent space-y-4 p-6 sm:p-7">
          <div className="flex items-center gap-2 text-emerald-bright">
            <ShieldCheck className="size-5" aria-hidden="true" />
            <h2 className="font-display text-xl font-semibold text-ink">Rights, licensing &amp; availability status</h2>
          </div>
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-mono text-[11px] uppercase tracking-wider text-slate-muted">Licensing State</dt>
              <dd className="mt-1 text-ink">{product.licensingState}</dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] uppercase tracking-wider text-slate-muted">Pricing &amp; Checkout</dt>
              <dd className="mt-1 text-ink">{product.priceDisplay}</dd>
            </div>
          </dl>

          {product.externalListings && product.externalListings.length > 0 && (
            <div className="border-t border-line pt-4">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-muted">
                External Third-Party Listing References (Read-Only Disclosure)
              </p>
              <ul className="mt-3 space-y-3">
                {product.externalListings.map((ref) => (
                  <li key={ref.url} className="rounded-xl border border-line bg-canvas p-3.5 text-xs leading-relaxed text-slate-muted">
                    <a
                      href={ref.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-emerald-bright hover:underline"
                    >
                      {ref.platform}
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </a>
                    <p className="mt-1">{ref.verificationNote}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="text-xs text-slate-muted">
            See also:{' '}
            <Link to="/support#trust-boundaries" className="text-emerald-bright underline hover:text-ink">
              Buyer Trust, Privacy &amp; Delivery Boundaries
            </Link>
            .
          </p>
        </SurfaceCard>

        {/* Related Links */}
        <section aria-labelledby="product-related-heading">
          <h2 id="product-related-heading" className="font-display text-2xl font-semibold text-ink">
            Related services &amp; guides
          </h2>
          <div className="mt-4 flex flex-wrap gap-3">
            {relatedServices.map((service) => (
              <Link
                key={service.slug}
                to={servicePath(service.slug)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-panel px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-emerald/55 hover:text-emerald-bright"
              >
                {service.name}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            ))}
            {product.relatedIndustrySlug && (
              <Link
                to={industryPath(product.relatedIndustrySlug)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-emerald/35 bg-emerald/10 px-4 py-2 text-sm font-medium text-emerald-bright transition-colors hover:bg-emerald/20"
              >
                Related Industry Guide
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>
        </section>

        {/* Visible FAQs matching JSON-LD */}
        <section aria-labelledby="product-faq-heading" className="rounded-2xl border border-line bg-panel p-6 sm:p-8">
          <h2 id="product-faq-heading" className="font-display text-2xl font-semibold text-ink">
            Frequently asked questions
          </h2>
          <div className="mt-6 divide-y divide-line">
            {product.faqs.map((faq) => (
              <div key={faq.question} className="py-4 first:pt-0 last:pb-0">
                <h3 className="font-display text-base font-semibold text-ink">{faq.question}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-muted">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="border-t border-line bg-navy">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-5 py-10 sm:px-8">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">
              Want clear written scope before committing?
            </h2>
            <p className="mt-2 text-slate-muted">
              Ask about licensing terms, prerequisites, or custom adaptation for your environment.
            </p>
          </div>
          <LinkButton to={quoteUrl} variant="primary" onClick={() => handleInquiryClick('footer_cta')}>
            Request product details
            <ArrowRight className="size-4" aria-hidden="true" />
          </LinkButton>
        </div>
      </section>
    </>
  );
}
