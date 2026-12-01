import { Link } from 'react-router-dom';
import { SeoHead } from '@/components/SeoHead';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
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

          <SurfaceCard className="mt-10 space-y-6 p-6 text-sm leading-relaxed text-[#94A3B8] sm:p-8">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">1. Information We Collect</h2>
              <p className="mt-2">
                When you submit our Contact Us or Request a Quote form, we collect only the details you choose to provide—such as your full name, email address, company name (if provided), country, and project description. We do not require account registration to browse this website or submit an enquiry.
              </p>
            </div>

            <div>
              <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">2. How We Use Submitted Information</h2>
              <p className="mt-2">
                Enquiry data is used solely to review your request, communicate with you regarding potential software development services, and prepare project scopes or proposals. We do not sell, rent, or distribute your personal information to third-party advertisers.
              </p>
            </div>

            <div>
              <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">3. Data Minimization &amp; Security</h2>
              <p className="mt-2">
                We apply client-side and server-side validation, spam filtering, and HTTPS transport security. Please avoid submitting passwords, payment card details, or confidential credentials through public enquiry forms.
              </p>
            </div>

            <div>
              <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">4. Third-Party Delivery Services</h2>
              <p className="mt-2">
                When form delivery integrations are active, submitted enquiries are transmitted securely to our configured email or workflow provider solely for responding to your request.
              </p>
            </div>

            <div>
              <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">5. Your Rights &amp; Contact</h2>
              <p className="mt-2">
                You may request access to, correction of, or deletion of enquiry information you have submitted by reaching out via our{' '}
                <Link to="/contact" className="text-[#34D399] underline hover:text-[#F8FAFC]">
                  Contact Page
                </Link>
                .
              </p>
              <p className="mt-4 text-xs text-[#94A3B8]">{SITE_CONFIG.brandNotice}</p>
            </div>
          </SurfaceCard>
        </div>
      </section>
    </>
  );
}
