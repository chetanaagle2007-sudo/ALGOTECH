import { Link } from 'react-router-dom';
import { SeoHead } from '@/components/SeoHead';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SITE_CONFIG } from '@/data/site';

export default function TermsPage() {
  return (
    <>
      <SeoHead
        title="Terms & Conditions"
        description="Read ALGOTECH's website terms and conditions, working brand name notice, and project engagement disclaimers."
        path="/terms"
      />

      <section className="bg-[#090B10]">
        <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <SectionHeading
            as="h1"
            eyebrow="Legal"
            title="Terms &amp; Conditions"
            description="Terms governing the use of the ALGOTECH website and online enquiry services."
          />

          <div className="mt-10 grid items-start gap-8 lg:grid-cols-[12rem_minmax(0,1fr)]">
            <nav aria-label="Terms and conditions contents" className="border-y border-[#29384c] py-3 text-sm text-slate-muted lg:sticky lg:top-24">
              <p className="font-semibold text-ink">On this page</p>
              <ul className="mt-2">
                <li><a href="#section-1" className="inline-flex min-h-11 items-center underline-offset-4 hover:text-emerald-bright hover:underline">Brand Name Notice</a></li>
                <li><a href="#section-2" className="inline-flex min-h-11 items-center underline-offset-4 hover:text-emerald-bright hover:underline">Website Information &amp; Estimates</a></li>
                <li><a href="#section-3" className="inline-flex min-h-11 items-center underline-offset-4 hover:text-emerald-bright hover:underline">Portfolio &amp; Demonstration Projects</a></li>
                <li><a href="#section-4" className="inline-flex min-h-11 items-center underline-offset-4 hover:text-emerald-bright hover:underline">Acceptable Use</a></li>
                <li><a href="#section-5" className="inline-flex min-h-11 items-center underline-offset-4 hover:text-emerald-bright hover:underline">Questions</a></li>
              </ul>
            </nav>
            <article className="min-w-0 space-y-6 text-base leading-relaxed text-slate-muted">
            <div>
              <h2 id="section-1" className="scroll-mt-24 border-t border-[#29384c] pt-6 font-display text-xl font-semibold text-ink">1. Brand Name Notice</h2>
              <p className="mt-2">
                {SITE_CONFIG.brandNotice} Nothing on this website constitutes a claim that the name &ldquo;ALGOTECH&rdquo; is legally registered, trademark-cleared, or globally exclusive across all jurisdictions.
              </p>
            </div>

            <div>
              <h2 id="section-2" className="scroll-mt-24 border-t border-[#29384c] pt-6 font-display text-xl font-semibold text-ink">2. Website Information &amp; Estimates</h2>
              <p className="mt-2">
                Descriptions of services, technologies, and project work are provided for informational purposes. Submitting a contact message or quote request does not create a binding contract until a formal written agreement or statement of work is executed by both parties.
              </p>
            </div>

            <div>
              <h2 id="section-3" className="scroll-mt-24 border-t border-[#29384c] pt-6 font-display text-xl font-semibold text-ink">3. Portfolio &amp; Demonstration Projects</h2>
              <p className="mt-2">
                Projects marked as independent, R&amp;D, or demonstration builds represent technical work created to demonstrate engineering capability and are not presented as commercial client endorsements unless explicitly verified.
              </p>
            </div>

            <div>
              <h2 id="section-4" className="scroll-mt-24 border-t border-[#29384c] pt-6 font-display text-xl font-semibold text-ink">4. Acceptable Use</h2>
              <p className="mt-2">
                You agree not to misuse this website, submit automated spam, attempt unauthorized access, or disrupt service availability.
              </p>
            </div>

            <div>
              <h2 id="section-5" className="scroll-mt-24 border-t border-[#29384c] pt-6 font-display text-xl font-semibold text-ink">5. Questions</h2>
              <p className="mt-2">
                If you have questions regarding these terms, please contact us via the{' '}
                <Link to="/contact" className="text-[#34D399] underline hover:text-[#F8FAFC]">
                  Contact Page
                </Link>
                .
              </p>
            </div>
          </article>
          </div>
        </div>
      </section>
    </>
  );
}
