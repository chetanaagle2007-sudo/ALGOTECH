import { ArrowLeft, Compass } from 'lucide-react';
import { SeoHead } from '@/components/SeoHead';
import { LinkButton } from '@/components/ui/Button';

export default function NotFoundPage() {
  return (
    <>
      <SeoHead
        title="404 — Page Not Found"
        description="The page you requested could not be found on ALGOTECH."
        path="/404"
        noIndex
      />

      <section className="intro-frame flex min-h-[65vh] items-center">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-8 px-5 py-16 sm:px-8 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div>
            <div className="flex h-14 w-14 items-center justify-center border-b border-emerald text-emerald-bright">
              <Compass className="h-7 w-7" aria-hidden="true" />
            </div>
            <p className="mt-6 font-mono text-sm font-semibold tracking-widest text-emerald-bright md:sr-only">
              ERROR 404
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold text-ink sm:text-6xl">
              Page not found
            </h1>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-slate-muted">
              This page may have moved. Use the links below to find what you need.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton to="/" variant="primary" size="md">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to Home
              </LinkButton>
              <LinkButton to="/services" variant="secondary" size="md">
                Explore Services
              </LinkButton>
              <LinkButton to="/contact" variant="outline" size="md">
                Contact Us
              </LinkButton>
            </div>
          </div>
          <div className="architecture-grid hidden rounded-lg border border-line p-8 text-center font-display text-[clamp(5rem,13vw,12rem)] leading-none text-emerald-bright md:block" aria-hidden="true">
            404
          </div>
        </div>
      </section>
    </>
  );
}
