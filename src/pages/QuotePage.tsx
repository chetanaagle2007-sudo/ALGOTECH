import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { SeoHead } from '@/components/SeoHead';
import { PublicIntro } from '@/components/layout/PublicIntro';
import { FormField } from '@/components/forms/FormField';
import { getInputBorderClass, inputBaseClasses } from '@/components/forms/formStyles';
import { SubmissionFeedback } from '@/components/forms/SubmissionFeedback';
import { Button } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { ProgressBar } from '@/components/ui/WorkspacePrimitives';
import { PUBLIC_ORIGIN } from '@/data/publicRoutes';
import { PUBLISHED_INDUSTRIES } from '@/data/industries';
import { PUBLISHED_PRODUCTS } from '@/data/products';
import { submitQuoteEnquiry, type SubmissionResult } from '@/lib/submissions';
import { validateQuoteForm, type QuoteFormErrors, type QuoteFormValues } from '@/lib/validation';
import { trackBusinessEvent } from '@/lib/analytics';
import { cn } from '@/lib/utils';

const SERVICE_OPTIONS = [
  'Website Development',
  'Web Application',
  'Mobile Application',
  'Custom Software',
  'AI & Automation',
  'E-commerce',
  'UI/UX Design',
  'Cloud Solutions',
  'Other',
] as const;

const BUDGET_RANGES: Record<QuoteFormValues['currency'], string[]> = {
  INR: [
    'Under ₹50,000',
    '₹50,000 – ₹1,50,000',
    '₹1,50,000 – ₹5,00,000',
    '₹5,00,000 – ₹15,00,000',
    '₹15,00,000+',
    'Not sure yet / Need estimate',
  ],
  USD: [
    'Under $1,500',
    '$1,500 – $5,000',
    '$5,000 – $15,000',
    '$15,000 – $40,000',
    '$40,000+',
    'Not sure yet / Need estimate',
  ],
  EUR: [
    'Under €1,500',
    '€1,500 – €5,000',
    '€5,000 – €15,000',
    '€15,000 – €35,000',
    '€35,000+',
    'Not sure yet / Need estimate',
  ],
  GBP: [
    'Under £1,200',
    '£1,200 – £4,000',
    '£4,000 – £12,000',
    '£12,000 – £30,000',
    '£30,000+',
    'Not sure yet / Need estimate',
  ],
};

const TIMELINE_OPTIONS = [
  'ASAP (2–4 weeks)',
  '1–2 months',
  '3–4 months',
  '4+ months',
  'Flexible / Discovery first',
];

const PLATFORM_OPTIONS = [
  'Web',
  'Mobile (iOS / Android)',
  'Desktop',
  'Cloud / API',
  'AI / Automation',
  'Data / Analytics',
] as const;

const ALLOWED_QUOTE_PRODUCTS: Readonly<Record<string, { label: string; defaultService: string }>> = {
  ...Object.fromEntries(
    PUBLISHED_PRODUCTS.map((product) => [
      product.slug,
      { label: product.name, defaultService: product.quoteServiceParam },
    ]),
  ),
  'agency-partnership': {
    label: 'Agency / Subcontractor Technical Delivery',
    defaultService: 'Custom Software',
  },
};

export default function QuotePage() {
  const [searchParams] = useSearchParams();
  const initialServiceParam = searchParams.get('service') || '';
  const initialIndustryParam = searchParams.get('industry') || '';
  const initialProductParam = (searchParams.get('product') || '').toLowerCase();
  const matchedIndustry = PUBLISHED_INDUSTRIES.find(
    (industry) => industry.slug.toLowerCase() === initialIndustryParam.toLowerCase(),
  );
  const matchedProduct = ALLOWED_QUOTE_PRODUCTS[initialProductParam];
  const matchedIndustryName = matchedIndustry?.name ?? '';
  const matchedProductLabel = matchedProduct?.label ?? '';
  const matchedService =
    SERVICE_OPTIONS.find((option) => option.toLowerCase() === initialServiceParam.toLowerCase()) ??
    (matchedProduct
      ? SERVICE_OPTIONS.find((option) => option.toLowerCase() === matchedProduct.defaultService.toLowerCase())
      : undefined) ??
    (matchedIndustry
      ? SERVICE_OPTIONS.find((option) => option.toLowerCase() === matchedIndustry.quoteServiceParam.toLowerCase())
      : undefined);

  const [values, setValues] = useState<QuoteFormValues>({
    fullName: '',
    email: '',
    companyName: '',
    country: '',
    serviceRequired: matchedService || '',
    projectTitle: '',
    projectDescription: '',
    currency: 'INR',
    estimatedBudget: '',
    expectedTimeline: '',
    additionalRequirements: '',
    websiteHp: '',
  });
  const [errors, setErrors] = useState<QuoteFormErrors>({});
  const [phoneOrMethod, setPhoneOrMethod] = useState('');
  const [businessProblem, setBusinessProblem] = useState('');
  const [preferredPlatforms, setPreferredPlatforms] = useState<string[]>([]);
  const [consentChecked, setConsentChecked] = useState(false);
  const [consentError, setConsentError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<SubmissionResult | null>(null);
  const loadedAtRef = useRef<number | null>(null);
  const hasStartedQuoteRef = useRef(false);

  const trackQuoteStartOnce = (serviceOverride?: string) => {
    if (hasStartedQuoteRef.current) return;
    hasStartedQuoteRef.current = true;
    trackBusinessEvent('quote_start', {
      form_type: 'quote',
      service_category: serviceOverride || values.serviceRequired || matchedService || 'unspecified',
    }, '/quote');
  };

  const togglePlatform = (platform: string) => {
    trackQuoteStartOnce();
    setPreferredPlatforms((prev) =>
      prev.includes(platform) ? prev.filter((item) => item !== platform) : [...prev, platform],
    );
  };

  const composedAdditionalRequirements = [
    matchedProductLabel ? `Product / Offer Focus: ${matchedProductLabel}` : '',
    matchedIndustryName ? `Industry Focus: ${matchedIndustryName}` : '',
    phoneOrMethod.trim() ? `Preferred Contact / Phone: ${phoneOrMethod.trim()}` : '',
    preferredPlatforms.length > 0 ? `Preferred Platforms: ${preferredPlatforms.join(', ')}` : '',
    businessProblem.trim() ? `Business Problem: ${businessProblem.trim()}` : '',
    values.additionalRequirements.trim() ? `Additional Notes: ${values.additionalRequirements.trim()}` : '',
  ].filter(Boolean).join('\n');

  useEffect(() => {
    loadedAtRef.current = Date.now();
  }, []);

  const budgetOptions = useMemo(() => BUDGET_RANGES[values.currency], [values.currency]);

  const handleChange = <K extends keyof QuoteFormValues>(field: K, nextValue: QuoteFormValues[K]) => {
    if (field !== 'websiteHp') {
      trackQuoteStartOnce(field === 'serviceRequired' ? String(nextValue) : undefined);
    }
    setValues((prev) => {
      const updated = { ...prev, [field]: nextValue };
      if (field === 'currency') {
        updated.estimatedBudget = '';
      }
      return updated;
    });
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (result) {
      setResult(null);
    }
  };

  const formattedSummary = [
    'ALGOTECH — Project Quote Request',
    `Full Name: ${values.fullName}`,
    `Business Email: ${values.email}`,
    values.companyName ? `Company Name: ${values.companyName}` : null,
    `Country: ${values.country}`,
    `Service Required: ${values.serviceRequired}`,
    `Project Title: ${values.projectTitle}`,
    `Estimated Budget (${values.currency}): ${values.estimatedBudget}`,
    `Expected Timeline: ${values.expectedTimeline}`,
    '',
    'Project Description:',
    values.projectDescription,
    composedAdditionalRequirements ? `\nAdditional Context:\n${composedAdditionalRequirements}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const validationErrors = validateQuoteForm(values);
    let hasConsentError = false;
    if (!consentChecked) {
      setConsentError('Please confirm consent to process this project enquiry under our Privacy Policy.');
      hasConsentError = true;
    } else {
      setConsentError(null);
    }
    if (Object.keys(validationErrors).length > 0 || hasConsentError) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    setResult(null);

    const elapsedMs = loadedAtRef.current ? Date.now() - loadedAtRef.current : 3000;
    const submissionResult = await submitQuoteEnquiry(
      { ...values, additionalRequirements: composedAdditionalRequirements },
      elapsedMs,
    );

    setIsSubmitting(false);
    setResult(submissionResult);

    if (submissionResult.ok) {
      trackBusinessEvent('generate_lead', {
        form_type: 'quote',
        service_category: values.serviceRequired || 'unspecified',
        currency: values.currency,
      }, '/quote');
      hasStartedQuoteRef.current = false;
      setValues({
        fullName: '',
        email: '',
        companyName: '',
        country: '',
        serviceRequired: '',
        projectTitle: '',
        projectDescription: '',
        currency: values.currency,
        estimatedBudget: '',
        expectedTimeline: '',
        additionalRequirements: '',
        websiteHp: '',
      });
      setPhoneOrMethod('');
      setBusinessProblem('');
      setPreferredPlatforms([]);
      setConsentChecked(false);
      setConsentError(null);
      setErrors({});
      loadedAtRef.current = Date.now();
    }
  };

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'Request a Software Development Quote | ALGOTECH',
    description: 'Submit software requirements, budget currency (INR, USD, EUR, GBP), and timeline for a structured ALGOTECH estimate.',
    url: `${PUBLIC_ORIGIN}/quote`,
  };

  return (
    <>
      <SeoHead
        title="Request a Software Development Quote | ALGOTECH"
        description="Request a structured estimate in INR, USD, EUR, or GBP for custom software, web/mobile apps, CRM/ERP, cloud, or AI automation projects."
        path="/quote"
        structuredData={structuredData}
      />

      <PublicIntro eyebrow="Project enquiries"
        title="Tell us what you need to build."
        description="Share your goals, budget and delivery window. We use your brief to prepare a focused first discussion. No account is required."
        next={{ to: "/contact", label: "Ask a general question" }} />

      <section className="bg-obsidian">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <SurfaceCard className="border-t-2 border-t-emerald-bright p-5 sm:p-8">
                <form onSubmit={handleSubmit} noValidate className="space-y-8">
                  {/* Honeypot field */}
                  <div className="hidden" aria-hidden="true">
                    <label htmlFor="quote-website-hp">Leave this field blank</label>
                    <input
                      id="quote-website-hp"
                      name="websiteHp"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={values.websiteHp}
                      onChange={(e) => handleChange('websiteHp', e.target.value)}
                    />
                  </div>

                  {matchedProduct && (
                    <div className="rounded-xl border border-emerald/35 bg-emerald/10 px-4 py-3 text-xs leading-relaxed text-ink">
                      <span className="font-mono font-semibold uppercase tracking-wider text-emerald-bright">
                        Product / Offer context prefilled:
                      </span>{' '}
                      {matchedProduct.label}
                    </div>
                  )}

                  {matchedIndustry && (
                    <div className="rounded-xl border border-emerald/35 bg-emerald/10 px-4 py-3 text-xs leading-relaxed text-ink">
                      <span className="font-mono font-semibold uppercase tracking-wider text-emerald-bright">
                        Industry context prefilled:
                      </span>{' '}
                      {matchedIndustry.name}
                    </div>
                  )}

                  {/* Section 1: Personal Information */}
                  <section aria-labelledby="quote-contact-heading">
                    <div className="border-b border-line pb-3">
                      <h2 id="quote-contact-heading" className="font-display text-2xl font-semibold text-ink">
                        Contact details
                      </h2>
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <FormField id="quote-fullName" label="Full Name" required error={errors.fullName}>
                        <input
                          id="quote-fullName"
                          name="fullName"
                          type="text"
                          autoComplete="name"
                          required
                          aria-invalid={Boolean(errors.fullName)}
                          aria-describedby={errors.fullName ? 'quote-fullName-error' : undefined}
                          placeholder="Your full name"
                          value={values.fullName}
                          onChange={(e) => handleChange('fullName', e.target.value)}
                          className={cn(inputBaseClasses, getInputBorderClass(Boolean(errors.fullName)))}
                        />
                      </FormField>

                      <FormField id="quote-email" label="Business Email" required error={errors.email}>
                        <input
                          id="quote-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          required
                          aria-invalid={Boolean(errors.email)}
                          aria-describedby={errors.email ? 'quote-email-error' : undefined}
                          placeholder="name@company.com"
                          value={values.email}
                          onChange={(e) => handleChange('email', e.target.value)}
                          className={cn(inputBaseClasses, getInputBorderClass(Boolean(errors.email)))}
                        />
                      </FormField>

                      <FormField id="quote-companyName" label="Company Name" optional>
                        <input
                          id="quote-companyName"
                          name="companyName"
                          type="text"
                          autoComplete="organization"
                          placeholder="Company or startup name"
                          value={values.companyName}
                          onChange={(e) => handleChange('companyName', e.target.value)}
                          className={cn(inputBaseClasses, getInputBorderClass(false))}
                        />
                      </FormField>

                      <FormField id="quote-country" label="Country" required error={errors.country}>
                        <input
                          id="quote-country"
                          name="country"
                          type="text"
                          autoComplete="country-name"
                          required
                          aria-invalid={Boolean(errors.country)}
                          aria-describedby={errors.country ? 'quote-country-error' : undefined}
                          placeholder="e.g., India, United States, UK"
                          value={values.country}
                          onChange={(e) => handleChange('country', e.target.value)}
                          className={cn(inputBaseClasses, getInputBorderClass(Boolean(errors.country)))}
                        />
                      </FormField>

                      <FormField id="quote-phoneOrMethod" label="Phone / Preferred Contact" optional>
                        <input
                          id="quote-phoneOrMethod"
                          name="phoneOrMethod"
                          type="text"
                          autoComplete="tel"
                          placeholder="e.g., Email, phone, or WhatsApp"
                          value={phoneOrMethod}
                          onChange={(e) => {
                            trackQuoteStartOnce();
                            setPhoneOrMethod(e.target.value);
                          }}
                          className={cn(inputBaseClasses, getInputBorderClass(false))}
                        />
                      </FormField>
                    </div>
                  </section>

                  {/* Section 2: Project Information */}
                  <div>
                    <div className="border-b border-line pb-3">
                      <h2 className="font-display text-2xl font-semibold text-ink">
                        Project requirements
                      </h2>
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <FormField
                        id="quote-serviceRequired"
                        label="Service Required"
                        required
                        error={errors.serviceRequired}
                      >
                        <select
                          id="quote-serviceRequired"
                          name="serviceRequired"
                          required
                          aria-invalid={Boolean(errors.serviceRequired)}
                          aria-describedby={errors.serviceRequired ? 'quote-serviceRequired-error' : undefined}
                          value={values.serviceRequired}
                          onChange={(e) => handleChange('serviceRequired', e.target.value)}
                          className={cn(inputBaseClasses, getInputBorderClass(Boolean(errors.serviceRequired)))}
                        >
                          <option value="">Select a service</option>
                          {SERVICE_OPTIONS.map((service) => (
                            <option key={service} value={service}>
                              {service}
                            </option>
                          ))}
                        </select>
                      </FormField>

                      <FormField id="quote-projectTitle" label="Project Title" required error={errors.projectTitle}>
                        <input
                          id="quote-projectTitle"
                          name="projectTitle"
                          type="text"
                          required
                          aria-invalid={Boolean(errors.projectTitle)}
                          aria-describedby={errors.projectTitle ? 'quote-projectTitle-error' : undefined}
                          placeholder="e.g., Customer Portal Redesign"
                          value={values.projectTitle}
                          onChange={(e) => handleChange('projectTitle', e.target.value)}
                          className={cn(inputBaseClasses, getInputBorderClass(Boolean(errors.projectTitle)))}
                        />
                      </FormField>
                    </div>

                    <div className="mt-5">
                      <p className="mb-2 text-sm font-medium text-ink">
                        Preferred Platforms <span className="font-normal text-slate-muted">(optional)</span>
                      </p>
                      <div role="group" aria-label="Preferred platforms" className="flex flex-wrap gap-2">
                        {PLATFORM_OPTIONS.map((platform) => {
                          const selected = preferredPlatforms.includes(platform);
                          return (
                            <button
                              key={platform}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => togglePlatform(platform)}
                              className={cn(
                                'inline-flex min-h-[44px] cursor-pointer items-center rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors',
                                selected
                                  ? 'border-emerald/70 bg-emerald/15 text-emerald-bright'
                                  : 'border-line bg-canvas text-slate-muted hover:border-line-strong hover:text-ink',
                              )}
                            >
                              {platform}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mt-5">
                      <FormField id="quote-businessProblem" label="Business Problem / Goal" optional>
                        <input
                          id="quote-businessProblem"
                          name="businessProblem"
                          type="text"
                          placeholder="What manual process, bottleneck, or product goal should this solve?"
                          value={businessProblem}
                          onChange={(e) => {
                            trackQuoteStartOnce();
                            setBusinessProblem(e.target.value);
                          }}
                          className={cn(inputBaseClasses, getInputBorderClass(false))}
                        />
                      </FormField>
                    </div>

                    <div className="mt-5">
                      <FormField
                        id="quote-projectDescription"
                        label="Project Description"
                        required
                        error={errors.projectDescription}
                      >
                        <textarea
                          id="quote-projectDescription"
                          name="projectDescription"
                          rows={5}
                          required
                          aria-invalid={Boolean(errors.projectDescription)}
                          aria-describedby={
                            errors.projectDescription ? 'quote-projectDescription-error' : undefined
                          }
                          placeholder="Describe what you want to build, key features, target users, and any integrations required..."
                          value={values.projectDescription}
                          onChange={(e) => handleChange('projectDescription', e.target.value)}
                          className={cn(
                            inputBaseClasses,
                            'resize-y',
                            getInputBorderClass(Boolean(errors.projectDescription)),
                          )}
                        />
                      </FormField>
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
                      <FormField id="quote-currency" label="Budget Currency" required>
                        <select
                          id="quote-currency"
                          name="currency"
                          value={values.currency}
                          onChange={(e) =>
                            handleChange('currency', e.target.value as QuoteFormValues['currency'])
                          }
                          className={cn(inputBaseClasses, getInputBorderClass(false))}
                        >
                          <option value="INR">INR (₹)</option>
                          <option value="USD">USD ($)</option>
                          <option value="EUR">EUR (€)</option>
                          <option value="GBP">GBP (£)</option>
                        </select>
                      </FormField>

                      <FormField
                        id="quote-estimatedBudget"
                        label="Estimated Budget"
                        required
                        error={errors.estimatedBudget}
                      >
                        <select
                          id="quote-estimatedBudget"
                          name="estimatedBudget"
                          required
                          aria-invalid={Boolean(errors.estimatedBudget)}
                          aria-describedby={errors.estimatedBudget ? 'quote-estimatedBudget-error' : undefined}
                          value={values.estimatedBudget}
                          onChange={(e) => handleChange('estimatedBudget', e.target.value)}
                          className={cn(inputBaseClasses, getInputBorderClass(Boolean(errors.estimatedBudget)))}
                        >
                          <option value="">Select budget range</option>
                          {budgetOptions.map((range) => (
                            <option key={range} value={range}>
                              {range}
                            </option>
                          ))}
                        </select>
                      </FormField>

                      <FormField
                        id="quote-expectedTimeline"
                        label="Expected Timeline"
                        required
                        error={errors.expectedTimeline}
                      >
                        <select
                          id="quote-expectedTimeline"
                          name="expectedTimeline"
                          required
                          aria-invalid={Boolean(errors.expectedTimeline)}
                          aria-describedby={errors.expectedTimeline ? 'quote-expectedTimeline-error' : undefined}
                          value={values.expectedTimeline}
                          onChange={(e) => handleChange('expectedTimeline', e.target.value)}
                          className={cn(inputBaseClasses, getInputBorderClass(Boolean(errors.expectedTimeline)))}
                        >
                          <option value="">Select timeline</option>
                          {TIMELINE_OPTIONS.map((timeline) => (
                            <option key={timeline} value={timeline}>
                              {timeline}
                            </option>
                          ))}
                        </select>
                      </FormField>
                    </div>
                    <p className="mt-2 text-xs text-slate-muted">
                      Estimate preference only; billing terms and approved payment channels are confirmed in your written proposal.
                    </p>

                    <div className="mt-5">
                      <FormField id="quote-additionalRequirements" label="Additional Requirements" optional>
                        <textarea
                          id="quote-additionalRequirements"
                          name="additionalRequirements"
                          rows={3}
                          placeholder="Compliance notes, existing repositories, preferred stack, or reference links..."
                          value={values.additionalRequirements}
                          onChange={(e) => handleChange('additionalRequirements', e.target.value)}
                          className={cn(inputBaseClasses, 'resize-y', getInputBorderClass(false))}
                        />
                      </FormField>
                    </div>
                  </div>

                  <SubmissionFeedback result={result} formattedSummary={formattedSummary} />

                  <div className="flex flex-col items-start justify-between gap-4 border-t border-line pt-5 sm:flex-row sm:items-center">
                    <div className="space-y-1.5">
                      <label htmlFor="quote-consent" className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-slate-muted">
                        <input
                          id="quote-consent"
                          type="checkbox"
                          checked={consentChecked}
                          aria-invalid={Boolean(consentError)}
                          aria-describedby={consentError ? 'quote-consent-error' : undefined}
                          onChange={(e) => {
                            setConsentChecked(e.target.checked);
                            if (consentError) setConsentError(null);
                          }}
                          className="mt-0.5 h-4 w-4 shrink-0 rounded border-line bg-canvas accent-emerald"
                        />
                        <span>
                          I consent to ALGOTECH Technologies reviewing this brief under the{' '}
                          <Link to="/privacy-policy" className="text-emerald-bright underline hover:text-ink">
                            Privacy Policy
                          </Link>
                          .
                        </span>
                      </label>
                      {consentError && (
                        <p id="quote-consent-error" role="alert" className="text-xs font-medium text-rose-400">
                          {consentError}
                        </p>
                      )}
                    </div>
                    <Button type="submit" size="lg" variant="primary" disabled={isSubmitting} className="w-full shrink-0 sm:w-auto">
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          Submitting Request...
                        </>
                      ) : (
                        <>
                          Submit Quote Request
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </SurfaceCard>
            </div>

            <aside aria-label="About the quote process" className="space-y-4 lg:sticky lg:top-24 lg:col-span-4 lg:self-start">
              {(() => {
                const checks = [
                  Boolean(values.fullName.trim().length >= 2),
                  Boolean(values.email.trim().includes('@')),
                  Boolean(values.country.trim().length >= 2),
                  Boolean(values.serviceRequired),
                  Boolean(values.projectTitle.trim().length >= 3),
                  Boolean(values.projectDescription.trim().length >= 15),
                ];
                const completed = checks.filter(Boolean).length;
                const percent = Math.round((completed / checks.length) * 100);
                return (
                  <SurfaceCard variant="accent">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-base font-semibold text-ink">Brief readiness</h2>
                      <span className="font-mono text-xs font-semibold text-emerald-bright tabular-nums">{completed} / {checks.length}</span>
                    </div>
                    <ProgressBar value={percent} label="Required quote fields completed" className="mt-3" />
                    <dl className="mt-4 divide-y divide-line border-t border-line text-xs">
                      <div className="flex justify-between gap-3 py-2">
                        <dt className="text-slate-muted">Service</dt>
                        <dd className="truncate font-medium text-ink">{values.serviceRequired || 'Not selected'}</dd>
                      </div>
                      <div className="flex justify-between gap-3 py-2">
                        <dt className="text-slate-muted">Budget</dt>
                        <dd className="truncate font-medium text-ink">{values.estimatedBudget || `${values.currency} · flexible`}</dd>
                      </div>
                      <div className="flex justify-between gap-3 py-2">
                        <dt className="text-slate-muted">Timeline</dt>
                        <dd className="truncate font-medium text-ink">{values.expectedTimeline || 'Not selected'}</dd>
                      </div>
                    </dl>
                  </SurfaceCard>
                );
              })()}

              <SurfaceCard className="studio-left-accent">
                <h2 className="pl-1 font-display text-lg font-semibold text-ink">What Happens Next</h2>
                <ul className="mt-4 space-y-3 pl-1 text-sm text-slate-muted">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" />
                    <span>We review your requirements, constraints, and technical goals.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" />
                    <span>We prepare clarifying questions or a recommended technical architecture.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" />
                    <span>You receive a transparent breakdown of scope, milestones, and estimated effort.</span>
                  </li>
                </ul>
              </SurfaceCard>

              <SurfaceCard>
                <div className="flex items-center gap-2.5 text-emerald-bright">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                  <h2 className="font-display text-base font-semibold text-ink">Confidentiality &amp; Security</h2>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-muted">
                  Do not include sensitive passwords, private API tokens, or confidential production datasets in your initial enquiry. Only share high-level project context.
                </p>
              </SurfaceCard>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
