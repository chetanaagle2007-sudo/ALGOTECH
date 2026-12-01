import { ArrowLeft, Compass } from 'lucide-react';
import { SeoHead } from '@/components/SeoHead';
import { LinkButton } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';

export default function NotFoundPage() {
  return (
    <>
      <SeoHead
        title="404 — Page Not Found"
        description="The page you requested could not be found on ALGOTECH."
        path="/404"
        noIndex
      />

      <section className="flex min-h-[68vh] items-center bg-[#090B10]">
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
          <SurfaceCard className="p-8 text-center sm:p-12">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#10B981]/35 bg-[#10B981]/10 text-[#34D399]">
              <Compass className="h-7 w-7" aria-hidden="true" />
            </div>
            <p className="mt-6 font-mono text-sm font-semibold tracking-widest text-[#34D399]">
              ERROR 404
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold text-[#F8FAFC] sm:text-4xl">
              Page not found
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-[#94A3B8] sm:text-base">
              The route you navigated to does not exist or may have been moved. Use the links below to explore ALGOTECH.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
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
          </SurfaceCard>
        </div>
      </section>
    </>
  );
}
