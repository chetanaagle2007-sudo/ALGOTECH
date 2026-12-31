import { ArrowRight, CheckCircle2, Compass, FlaskConical, Package, ShieldAlert, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SeoHead } from '@/components/SeoHead';
import { PublicIntro } from '@/components/layout/PublicIntro';
import { LinkButton } from '@/components/ui/Button';
import { Reveal } from '@/components/ui/Reveal';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { CANDIDATE_PRODUCTS, OFFERING_CATEGORIES, PUBLISHED_PRODUCTS } from '@/data/products';
import { PUBLIC_ORIGIN, productPath } from '@/data/publicRoutes';
import { trackBusinessEvent } from '@/lib/analytics';

export default function ProductsPage() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: 'Software Products & Licensing Hub | ALGOTECH Technologies',
        description:
          'Buyer requirements, prerequisites, exclusions, and transparent licensing status for ALGOTECH software packages and live demonstrations.',
        url: `${PUBLIC_ORIGIN}/products`,
      },
      {
        '@type': 'ItemList',
        name: 'ALGOTECH Software Products & Demonstrations',
        url: `${PUBLIC_ORIGIN}/products`,
        itemListElement: PUBLISHED_PRODUCTS.map((product, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: product.name,
          url: `${PUBLIC_ORIGIN}${productPath(product.slug)}`,
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${PUBLIC_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: 'Products', item: `${PUBLIC_ORIGIN}/products` },
        ],
      },
    ],
  };

  return (
    <>
      <SeoHead
        title="Software Products & Licensing Hub | ALGOTECH"
        description="Inspect ALGOTECH software packages, buyer prerequisites, exclusions & licensing status. Direct checkout disabled pending owner license approval."
        path="/products"
        structuredData={structuredData}
      />

      <PublicIntro
        eyebrow="Products & Licensing"
        title="Transparent software availability, requirements, and boundaries."
        description="Our Projects page documents verified engineering evidence and public source repos. This Product Hub focuses on buyer fit: prerequisites, exclusions, development stage, licensing status, and whether direct checkout is enabled."
        next={{ to: '/projects', label: 'Inspect verified engineering evidence' }}
      >
        <p className="mt-6 max-w-3xl rounded-2xl border border-line bg-canvas/80 px-4 py-3 text-xs leading-relaxed text-slate-muted">
          <strong className="font-semibold text-emerald-bright">Checkout status disclosure:</strong>{' '}
          Self-serve checkout is currently <strong className="text-ink">disabled</strong> on this website across all listings while final license terms and payment-gateway verifications remain pending. No fake discounts, countdowns, or unverified sale claims are published here.
        </p>
      </PublicIntro>

      {/* 3 Public Offering Categories (explicitly NOT registered divisions) */}
      <section className="border-b border-line bg-canvas">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:py-16">
          <div className="mb-6">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-bright">
              How Our Offerings Are Organized
            </p>
            <p className="mt-1.5 text-xs text-slate-muted">
              Public service and product categories only — ALGOTECH Technologies operates as one independent founder-led business in Pune, India (not separate registered divisions).
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {OFFERING_CATEGORIES.map((category) => (
              <SurfaceCard key={category.id} className="flex h-full flex-col justify-between p-5">
                <div>
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-bright">
                    {category.tagline}
                  </p>
                  <h2 className="mt-1.5 font-display text-xl font-semibold text-ink">{category.name}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-muted">{category.description}</p>
                </div>
                <div className="mt-5 pt-3">
                  <Link
                    to={category.to}
                    className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-emerald-bright hover:underline"
                  >
                    {category.ctaLabel}
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </SurfaceCard>
            ))}
          </div>
        </div>
      </section>

      {/* Published Products */}
      <section className="border-b border-line bg-obsidian">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:py-20">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-bright">
                Evaluated Packages &amp; Demos
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                Three documented product entries.
              </h2>
            </div>
            <LinkButton to="/partners" variant="outline" size="md" className="self-start sm:self-auto">
              Agency Partnerships
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
          </div>

          <div className="space-y-8">
            {PUBLISHED_PRODUCTS.map((product) => (
              <Reveal key={product.slug}>
                <article className="studio-surface-elevated studio-top-accent rounded-3xl p-6 sm:p-8">
                  <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                    <div className="lg:col-span-7">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald/35 bg-emerald/10 px-3 py-0.5 text-xs font-semibold text-emerald-bright">
                          <Package className="size-3.5" aria-hidden="true" />
                          {product.ownershipType}
                        </span>
                        <span className="rounded-full border border-amber-400/35 bg-amber-500/10 px-3 py-0.5 text-xs font-medium text-amber-200">
                          Checkout disabled — enquiry only
                        </span>
                      </div>

                      <p className="mt-4 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-bright">
                        {product.eyebrow}
                      </p>
                      <h3 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                        {product.name}
                      </h3>
                      <p className="mt-3 text-sm leading-relaxed text-slate-muted sm:text-base">
                        {product.summary}
                      </p>

                      <dl className="mt-5 grid grid-cols-1 gap-3 rounded-2xl border border-line bg-canvas/80 p-4 text-xs sm:grid-cols-2">
                        <div>
                          <dt className="font-mono uppercase tracking-wider text-slate-muted">Development Stage</dt>
                          <dd className="mt-1 font-medium text-ink">{product.developmentStage}</dd>
                        </div>
                        <div>
                          <dt className="font-mono uppercase tracking-wider text-slate-muted">Availability / Pricing</dt>
                          <dd className="mt-1 font-medium text-ink">{product.priceDisplay}</dd>
                        </div>
                      </dl>

                      <div className="mt-6 flex flex-wrap gap-3">
                        <LinkButton to={productPath(product.slug)} variant="primary" size="md">
                          Inspect requirements &amp; scope
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </LinkButton>
                        <LinkButton
                          to={`/quote?service=${encodeURIComponent(product.quoteServiceParam)}&product=${encodeURIComponent(product.slug)}`}
                          variant="secondary"
                          size="md"
                          onClick={() =>
                            trackBusinessEvent(
                              'product_inquiry',
                              { product_slug: product.slug, product_stage: product.stageCode, cta_source: 'products_hub' },
                              '/products',
                            )
                          }
                        >
                          Request product details
                        </LinkButton>
                      </div>
                    </div>

                    <div className="space-y-4 lg:col-span-5">
                      <div className="rounded-2xl border border-line bg-canvas p-5">
                        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-bright">
                          Included Highlights
                        </p>
                        <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-muted">
                          {product.includedItems.slice(0, 3).map((item) => (
                            <li key={item} className="flex items-start gap-2">
                              <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald" aria-hidden="true" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-2xl border border-line bg-canvas p-5">
                        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-300">
                          Key Exclusions
                        </p>
                        <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-muted">
                          {product.excludedItems.slice(0, 3).map((item) => (
                            <li key={item} className="flex items-start gap-2">
                              <XCircle className="mt-0.5 size-3.5 shrink-0 text-amber-400" aria-hidden="true" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Candidate Concepts — transparently held without premature detail URLs */}
      <section className="editorial-band">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:py-20">
          <div className="flex items-start gap-3">
            <FlaskConical className="mt-1 h-5 w-5 shrink-0 text-emerald-bright" aria-hidden="true" />
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-bright">
                Early-Stage Concepts &amp; Separate References
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-semibold text-ink sm:text-3xl">
                Candidate products not open for commercial sale
              </h2>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-muted">
                These entries are listed strictly for roadmap transparency. No unapproved prices, public source archives, third-party unlicensed assets, or sale-readiness claims apply.
              </p>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {CANDIDATE_PRODUCTS.map((item) => (
              <SurfaceCard key={item.name} className="flex h-full flex-col justify-between p-5">
                <div>
                  <span className="inline-flex rounded-full border border-line bg-canvas px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-muted">
                    {item.category}
                  </span>
                  <h3 className="mt-3 font-display text-lg font-semibold text-ink">{item.name}</h3>
                  <p className="mt-1 text-xs font-medium text-emerald-bright">{item.status}</p>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-muted">{item.summary}</p>
                </div>
                <div className="mt-4 space-y-1.5 border-t border-line pt-3 text-xs text-slate-muted">
                  <p>{item.availabilityNote}</p>
                  <p className="flex items-start gap-1.5">
                    <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-emerald" aria-hidden="true" />
                    <span>{item.rightsNote}</span>
                  </p>
                </div>
              </SurfaceCard>
            ))}
          </div>

          <SurfaceCard className="mt-12 flex flex-col items-start justify-between gap-6 border-line bg-navy/70 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <Compass className="mt-0.5 h-5 w-5 shrink-0 text-emerald-bright" aria-hidden="true" />
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">
                  Need buyer safety, licensing, or data-handling boundaries?
                </h2>
                <p className="mt-1 text-sm text-slate-muted">
                  Review our transparent trust boundaries before submitting an enquiry or requesting source-code terms.
                </p>
              </div>
            </div>
            <LinkButton to="/support#trust-boundaries" variant="outline" size="md" className="shrink-0">
              Buyer Trust Boundaries
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
          </SurfaceCard>
        </div>
      </section>
    </>
  );
}
