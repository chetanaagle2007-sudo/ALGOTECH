import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, Clock, Loader2, Lock, Mail, MessageSquare } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SeoHead } from '@/components/SeoHead';
import { PublicIntro } from '@/components/layout/PublicIntro';
import { FormField } from '@/components/forms/FormField';
import { getInputBorderClass, inputBaseClasses } from '@/components/forms/formStyles';
import { SubmissionFeedback } from '@/components/forms/SubmissionFeedback';
import { Button, LinkButton } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { PUBLIC_ORIGIN } from '@/data/publicRoutes';
import { SITE_CONFIG } from '@/data/site';
import { submitContactEnquiry, type SubmissionResult } from '@/lib/submissions';
import { validateContactForm, type ContactFormErrors, type ContactFormValues } from '@/lib/validation';
import { trackBusinessEvent } from '@/lib/analytics';
import { cn } from '@/lib/utils';

const initialValues: ContactFormValues = {
  fullName: '',
  email: '',
  companyName: '',
  subject: '',
  message: '',
  websiteHp: '',
};

export default function ContactPage() {
  const [values, setValues] = useState<ContactFormValues>(initialValues);
  const [errors, setErrors] = useState<ContactFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<SubmissionResult | null>(null);
  const loadedAtRef = useRef<number | null>(null);
  const hasStartedContactRef = useRef(false);

  useEffect(() => {
    loadedAtRef.current = Date.now();
  }, []);

  const handleChange = (field: keyof ContactFormValues, nextValue: string) => {
    if (field !== 'websiteHp' && !hasStartedContactRef.current) {
      hasStartedContactRef.current = true;
      trackBusinessEvent('contact_start', { form_type: 'contact' }, '/contact');
    }
    setValues((prev) => ({ ...prev, [field]: nextValue }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (result) {
      setResult(null);
    }
  };

  const formattedSummary = [
    'ALGOTECH — Contact Enquiry',
    `Full Name: ${values.fullName}`,
    `Email: ${values.email}`,
    values.companyName ? `Company: ${values.companyName}` : null,
    `Subject: ${values.subject}`,
    '',
    values.message,
  ]
    .filter(Boolean)
    .join('\n');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const validationErrors = validateContactForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    setResult(null);

    const elapsedMs = loadedAtRef.current ? Date.now() - loadedAtRef.current : 3000;
    const submissionResult = await submitContactEnquiry(values, elapsedMs);

    setIsSubmitting(false);
    setResult(submissionResult);

    if (submissionResult.ok) {
      trackBusinessEvent('generate_lead', {
        form_type: 'contact',
        service_category: 'general_enquiry',
      }, '/contact');
      hasStartedContactRef.current = false;
      setValues(initialValues);
      setErrors({});
      loadedAtRef.current = Date.now();
    }
  };

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: 'Contact ALGOTECH | Software & AI Project Enquiries',
    description: 'Contact ALGOTECH Technologies in Pune, India for custom software, web, mobile, and AI automation enquiries.',
    url: `${PUBLIC_ORIGIN}/contact`,
    mainEntity: {
      '@type': 'Organization',
      name: SITE_CONFIG.businessName,
      email: SITE_CONFIG.publicEmail || undefined,
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Pune',
        addressRegion: 'Maharashtra',
        addressCountry: 'IN',
      },
    },
  };

  return (
    <>
      <SeoHead
        title="Contact ALGOTECH | Software & AI Project Enquiries"
        description="Reach ALGOTECH Technologies in Pune, India for custom software, web & mobile apps, AI automation, or international project enquiries."
        path="/contact"
        structuredData={structuredData}
      />

      <PublicIntro eyebrow="Contact"
        title="Start a conversation."
        description="Ask about a capability, timeline or potential collaboration. If you already know your scope, send a project brief."
        next={{ to: "/quote", label: "Send a project brief" }} />

      <section className="bg-obsidian">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <SurfaceCard className="border-t-2 border-t-emerald-bright p-5 sm:p-8">
                <h2 className="mb-5 border-b border-line pb-4 font-display text-2xl font-semibold text-ink">Send us a message</h2>
                <form onSubmit={handleSubmit} noValidate className="space-y-6">
                  {/* Honeypot field for spam protection */}
                  <div className="hidden" aria-hidden="true">
                    <label htmlFor="contact-website-hp">Leave this field blank</label>
                    <input
                      id="contact-website-hp"
                      name="websiteHp"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={values.websiteHp}
                      onChange={(e) => handleChange('websiteHp', e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <FormField id="contact-fullName" label="Full Name" required error={errors.fullName}>
                      <input
                        id="contact-fullName"
                        name="fullName"
                        type="text"
                        autoComplete="name"
                        required
                        aria-invalid={Boolean(errors.fullName)}
                        aria-describedby={errors.fullName ? 'contact-fullName-error' : undefined}
                        placeholder="Your full name"
                        value={values.fullName}
                        onChange={(e) => handleChange('fullName', e.target.value)}
                        className={cn(inputBaseClasses, getInputBorderClass(Boolean(errors.fullName)))}
                      />
                    </FormField>

                    <FormField id="contact-email" label="Email Address" required error={errors.email}>
                      <input
                        id="contact-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={errors.email ? 'contact-email-error' : undefined}
                        placeholder="you@company.com"
                        value={values.email}
                        onChange={(e) => handleChange('email', e.target.value)}
                        className={cn(inputBaseClasses, getInputBorderClass(Boolean(errors.email)))}
                      />
                    </FormField>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <FormField id="contact-companyName" label="Company Name" optional>
                      <input
                        id="contact-companyName"
                        name="companyName"
                        type="text"
                        autoComplete="organization"
                        placeholder="Your organization (optional)"
                        value={values.companyName}
                        onChange={(e) => handleChange('companyName', e.target.value)}
                        className={cn(inputBaseClasses, getInputBorderClass(false))}
                      />
                    </FormField>

                    <FormField id="contact-subject" label="Subject" required error={errors.subject}>
                      <input
                        id="contact-subject"
                        name="subject"
                        type="text"
                        required
                        aria-invalid={Boolean(errors.subject)}
                        aria-describedby={errors.subject ? 'contact-subject-error' : undefined}
                        placeholder="How can we help?"
                        value={values.subject}
                        onChange={(e) => handleChange('subject', e.target.value)}
                        className={cn(inputBaseClasses, getInputBorderClass(Boolean(errors.subject)))}
                      />
                    </FormField>
                  </div>

                  <FormField id="contact-message" label="Message" required error={errors.message}>
                    <textarea
                      id="contact-message"
                      name="message"
                      rows={5}
                      required
                      aria-invalid={Boolean(errors.message)}
                      aria-describedby={errors.message ? 'contact-message-error' : undefined}
                      placeholder="Share your goals, questions, or technical context..."
                      value={values.message}
                      onChange={(e) => handleChange('message', e.target.value)}
                      className={cn(inputBaseClasses, 'resize-y', getInputBorderClass(Boolean(errors.message)))}
                    />
                  </FormField>

                  <SubmissionFeedback result={result} formattedSummary={formattedSummary} />

                  <div className="flex flex-col items-start justify-between gap-4 border-t border-line pt-5 sm:flex-row sm:items-center">
                    <p className="text-xs text-slate-muted">
                      Fields marked with <span className="text-emerald-bright">*</span> are required.
                    </p>
                    <Button type="submit" size="lg" variant="primary" disabled={isSubmitting} className="w-full sm:w-auto">
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          Sending Message...
                        </>
                      ) : (
                        <>
                          Send Message
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </SurfaceCard>
            </div>
            <aside aria-label="Other ways to get in touch" className="space-y-4 lg:col-span-4">
              <SurfaceCard>
                <div className="flex items-center gap-3 text-emerald-bright">
                  <MessageSquare className="h-5 w-5" aria-hidden="true" />
                  <h2 className="font-display text-lg font-semibold text-ink">General Enquiries</h2>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-muted">
                  Use this form for general questions, partnership discussions, or technical consultations without needing an account.
                </p>
                {SITE_CONFIG.publicEmail && (
                  <a
                    href={`mailto:${SITE_CONFIG.publicEmail}`}
                    onClick={() => trackBusinessEvent('email_contact_click', { contact_location: 'contact_page' }, '/contact')}
                    className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-emerald-bright hover:text-ink"
                  >
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    {SITE_CONFIG.publicEmail}
                  </a>
                )}
              </SurfaceCard>

              <SurfaceCard>
                <div className="flex items-center gap-3 text-emerald-bright">
                  <Clock className="h-5 w-5" aria-hidden="true" />
                  <h2 className="font-display text-lg font-semibold text-ink">Need a Detailed Project Scope?</h2>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-muted">
                  If you already have a project title, target budget, and expected timeline, our structured quote form helps us review your requirements faster.
                </p>
                <div className="mt-4">
                  <LinkButton to="/quote" variant="secondary" size="sm" className="w-full">
                    Go to Request a Quote
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </LinkButton>
                </div>
              </SurfaceCard>

              <SurfaceCard className="border-line bg-obsidian">
                <div className="flex items-start gap-2.5 text-xs text-slate-muted">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
                  <p className="leading-relaxed">
                    Your details are validated before submission and handled strictly in line with our{' '}
                    <Link to="/privacy-policy" className="text-emerald-bright underline hover:text-ink">
                      Privacy Policy
                    </Link>
                    .
                  </p>
                </div>
              </SurfaceCard>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
