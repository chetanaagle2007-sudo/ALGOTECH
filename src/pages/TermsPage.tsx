import { Link } from 'react-router-dom';
import { SeoHead } from '@/components/SeoHead';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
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

          <SurfaceCard className="mt-10 space-y-6 p-6 text-sm leading-relaxed text-[#94A3B8] sm:p-8">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">1. Brand Name Notice</h2>
              <p className="mt-2">
                {SITE_CONFIG.brandNotice} Nothing on this website constitutes a claim that the name &ldquo;ALGOTECH&rdquo; is legally registered, trademark-cleared, or globally exclusive across all jurisdictions.
              </p>
            </div>

            <div>
              <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">2. Website Information &amp; Estimates</h2>
              <p className="mt-2">
                Descriptions of services, technologies, and project work are provided for informational purposes. Submitting a contact message or quote request does not create a binding contract until a formal written agreement or statement of work is executed by both parties.
              </p>
            </div>

            <div>
              <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">3. Portfolio &amp; Demonstration Projects</h2>
              <p className="mt-2">
                Projects marked as independent, R&amp;D, or demonstration builds represent technical work created to demonstrate engineering capability and are not presented as commercial client endorsements unless explicitly verified.
              </p>
            </div>

            <div>
              <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">4. Acceptable Use</h2>
              <p className="mt-2">
                You agree not to misuse this website, submit automated spam, attempt unauthorized access, or disrupt service availability.
              </p>
            </div>

            <div>
              <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">5. Questions</h2>
              <p className="mt-2">
                If you have questions regarding these terms, please contact us via the{' '}
                <Link to="/contact" className="text-[#34D399] underline hover:text-[#F8FAFC]">
                  Contact Page
                </Link>
                .
              </p>
            </div>
          </SurfaceCard>
        </div>
      </section>
    </>
  );
}
