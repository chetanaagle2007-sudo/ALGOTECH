import { Link } from 'react-router-dom';
import { SeoHead } from '@/components/SeoHead';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SITE_CONFIG } from '@/data/site';

export default function PrivacyPolicyPage() {
  return (
    <>
      <SeoHead
        title="Privacy Policy"
        description="Read ALGOTECH's privacy policy explaining how enquiry information is collected, processed, and protected."
        path="/privacy-policy"
      />

      <section className="bg-[#090B10]">
        <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <SectionHeading
            as="h1"
            eyebrow="Legal"
            title="Privacy Policy"
            description="How ALGOTECH handles information submitted through our website."
          />

          <div className="mt-10 grid items-start gap-8 lg:grid-cols-[12rem_minmax(0,1fr)]">
            <nav aria-label="Privacy policy contents" className="border-y border-[#29384c] py-3 text-sm text-slate-muted lg:sticky lg:top-24">
              <p className="font-semibold text-ink">On this page</p>
              <ul className="mt-2">
                <li><a href="#section-1" className="inline-flex min-h-11 items-center underline-offset-4 hover:text-emerald-bright hover:underline">Information We Collect</a></li>
                <li><a href="#section-2" className="inline-flex min-h-11 items-center underline-offset-4 hover:text-emerald-bright hover:underline">How We Use Submitted Information</a></li>
                <li><a href="#section-3" className="inline-flex min-h-11 items-center underline-offset-4 hover:text-emerald-bright hover:underline">Data Minimization &amp; Security</a></li>
                <li><a href="#section-4" className="inline-flex min-h-11 items-center underline-offset-4 hover:text-emerald-bright hover:underline">Third-Party Delivery Services</a></li>
                <li><a href="#section-5" className="inline-flex min-h-11 items-center underline-offset-4 hover:text-emerald-bright hover:underline">Your Rights &amp; Contact</a></li>
              </ul>
            </nav>
            <article className="min-w-0 space-y-6 text-base leading-relaxed text-slate-muted">
            <div>
              <h2 id="section-1" className="scroll-mt-24 border-t border-[#29384c] pt-6 font-display text-xl font-semibold text-ink">1. Information We Collect</h2>
              <p className="mt-2">
                When you submit our Contact Us or Request a Quote form, we collect only the details you choose to provide—such as your full name, email address, company name (if provided), country, and project description. We do not require account registration to browse this website or submit an enquiry.
              </p>
            </div>

            <div>
              <h2 id="section-2" className="scroll-mt-24 border-t border-[#29384c] pt-6 font-display text-xl font-semibold text-ink">2. How We Use Submitted Information</h2>
              <p className="mt-2">
                Enquiry data is used solely to review your request, communicate with you regarding potential software development services, and prepare project scopes or proposals. We do not sell, rent, or distribute your personal information to third-party advertisers.
              </p>
            </div>

            <div>
              <h2 id="section-3" className="scroll-mt-24 border-t border-[#29384c] pt-6 font-display text-xl font-semibold text-ink">3. Data Minimization &amp; Security</h2>
              <p className="mt-2">
                We apply client-side and server-side validation, spam filtering, and HTTPS transport security. Please avoid submitting passwords, payment card details, or confidential credentials through public enquiry forms.
              </p>
            </div>

            <div>
              <h2 id="section-4" className="scroll-mt-24 border-t border-[#29384c] pt-6 font-display text-xl font-semibold text-ink">4. Third-Party Delivery Services</h2>
              <p className="mt-2">
                When form delivery integrations are active, submitted enquiries are transmitted securely to our configured email or workflow provider solely for responding to your request.
              </p>
            </div>

            <div>
              <h2 id="section-5" className="scroll-mt-24 border-t border-[#29384c] pt-6 font-display text-xl font-semibold text-ink">5. Your Rights &amp; Contact</h2>
              <p className="mt-2">
                You may request access to, correction of, or deletion of enquiry information you have submitted by reaching out via our{' '}
                <Link to="/contact" className="text-[#34D399] underline hover:text-[#F8FAFC]">
                  Contact Page
                </Link>
                .
              </p>
              <p className="mt-4 text-xs text-[#94A3B8]">{SITE_CONFIG.brandNotice}</p>
            </div>
          </article>
          </div>
        </div>
      </section>
    </>
  );
}
