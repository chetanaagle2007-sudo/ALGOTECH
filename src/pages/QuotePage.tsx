import { SeoHead } from '@/components/SeoHead';
import { PublicIntro } from '@/components/layout/PublicIntro';
import { SITE_CONFIG } from '@/data/site';

export default function QuotePage() {
  return (
    <>
      <SeoHead title="Request a Quote" description="Email a project brief to ALGOTECH Technologies." path="/quote" />
      <PublicIntro eyebrow="Project enquiries" title="Request a quote" description="Send a brief by email so we can discuss scope, timing and next steps." />
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
        <div className="max-w-xl rounded-lg border border-line bg-panel p-6">
          <h2 className="font-display text-xl font-semibold text-ink">What to include</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-slate-muted">
            <li>The problem or opportunity you want to address</li>
            <li>The services or deliverables you have in mind</li>
            <li>Your preferred timeline and budget range, if known</li>
          </ul>
          <p className="mt-4 text-slate-muted">Keep credentials, personal records and confidential attachments out of the first email.</p>
          <a href={`mailto:${SITE_CONFIG.publicEmail}?subject=ALGOTECH%20project%20enquiry`} className="mt-4 inline-flex min-h-11 max-w-full items-center break-all text-emerald-bright underline">
            {SITE_CONFIG.publicEmail}
          </a>
        </div>
      </section>
    </>
  );
}
