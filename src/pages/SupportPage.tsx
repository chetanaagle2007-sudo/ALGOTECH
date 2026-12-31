import {
  ArrowRight,
  FileText,
  LifeBuoy,
  Lock,
  Mail,
  MessageSquare,
  Receipt,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { SeoHead } from '@/components/SeoHead';
import { PublicIntro } from '@/components/layout/PublicIntro';
import { LinkButton } from '@/components/ui/Button';
import { PUBLIC_ORIGIN } from '@/data/publicRoutes';
import { SITE_CONFIG } from '@/data/site';
import { trackBusinessEvent } from '@/lib/analytics';

const SUPPORT_CHANNELS = [
  {
    title: 'Client Portal Messages',
    eyebrow: 'Active Projects',
    description:
      'Existing clients should use the authenticated portal to post project questions, attach reference files, track milestones, and keep an auditable history.',
    ctaLabel: 'Open Client Portal',
    ctaTo: '/client/login',
    icon: MessageSquare,
  },
  {
    title: 'Project Consultation & Quote',
    eyebrow: 'New Engagements',
    description:
      'Share your business goal, platforms, timeline, and constraints through our structured brief so scope and feasibility can be reviewed clearly.',
    ctaLabel: 'Request a Quote',
    ctaTo: '/quote',
    icon: FileText,
  },
  {
    title: 'General & Support Enquiry',
    eyebrow: 'Questions & Follow-ups',
    description:
      'Reach out for pre-project questions, billing clarifications, refund/cancellation requests, or policy enquiries directly through our verified contact form.',
    ctaLabel: 'Contact ALGOTECH',
    ctaTo: '/contact',
    icon: LifeBuoy,
  },
];

const POLICY_LINKS = [
  {
    label: 'Cancellation & Refunds',
    to: '/refund-policy',
    desc: 'Eligibility, request process, and billing clarification guidance.',
  },
  {
    label: 'Digital Delivery Policy',
    to: '/delivery-policy',
    desc: 'Milestone handovers, repository transfers, and acceptance notes.',
  },
  {
    label: 'Privacy Policy',
    to: '/privacy-policy',
    desc: 'How enquiries, portal accounts, documents, and payment references are handled.',
  },
  {
    label: 'Terms & Conditions',
    to: '/terms',
    desc: 'General service engagement terms, responsibilities, and limitations.',
  },
];

export default function SupportPage() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: 'Support Hub | ALGOTECH Technologies',
    description:
      'Client portal support, billing and policy guidance, direct founder contact, and responsible security disclosure for ALGOTECH Technologies.',
    url: `${PUBLIC_ORIGIN}/support`,
  };

  return (
    <>
      <SeoHead
        title="Support Hub | ALGOTECH"
        description="Direct founder support for active projects, billing, invoices, refunds, consultations & security disclosures at ALGOTECH Technologies."
        path="/support"
        structuredData={structuredData}
      />

      <PublicIntro
        eyebrow="Support Hub"
        title="Direct engineering support, without call-center friction."
        description="ALGOTECH Technologies is founded and operated directly by Chetan Aagle in Pune, Maharashtra, India. Active clients receive private portal communication; prospective clients can start with a structured enquiry or quote brief."
        next={SITE_CONFIG.publicEmail ? { to: '/contact', label: 'Send a direct enquiry' } : undefined}
      >
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-canvas/80 px-5 py-3.5 text-xs">
          {SITE_CONFIG.publicEmail ? (
            <a
              href={`mailto:${SITE_CONFIG.publicEmail}`}
              onClick={() => trackBusinessEvent('email_contact_click', { contact_location: 'support_page' }, '/support')}
              className="inline-flex min-h-[36px] items-center gap-2 font-medium text-ink transition-colors hover:text-emerald-bright"
            >
              <Mail className="h-4 w-4 text-emerald-bright" aria-hidden="true" />
              <span className="break-all">{SITE_CONFIG.publicEmail}</span>
            </a>
          ) : (
            <span className="text-slate-muted">
              Use the authenticated Client Portal or online Contact form for all verified requests.
            </span>
          )}
          <span className="max-w-xl leading-relaxed text-slate-muted">
            Specific response windows and maintenance obligations are agreed per project proposal — no inflated 24/7 SLA claims.
          </span>
        </div>
      </PublicIntro>

      <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {SUPPORT_CHANNELS.map((channel) => {
            const Icon = channel.icon;
            return (
              <article
                key={channel.title}
                className="studio-surface-elevated flex h-full flex-col justify-between rounded-3xl p-6 sm:p-7"
              >
                <div>
                  <span className="inline-flex size-11 items-center justify-center rounded-2xl border border-emerald/35 bg-emerald/10 text-emerald-bright">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="mt-5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-bright">
                    {channel.eyebrow}
                  </p>
                  <h2 className="mt-1.5 font-display text-xl font-semibold text-ink">
                    {channel.title}
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-muted">
                    {channel.description}
                  </p>
                </div>
                <div className="mt-6 pt-4">
                  <LinkButton to={channel.ctaTo} size="sm" variant="secondary" className="w-full justify-between">
                    <span>{channel.ctaLabel}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </LinkButton>
                </div>
              </article>
            );
          })}
        </div>

        {/* Account & Billing quick actions */}
        <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="studio-surface rounded-3xl p-6 sm:p-8 lg:col-span-6">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-bright">
              <UserCheck className="h-4 w-4" aria-hidden="true" />
              Account &amp; Access Help
            </div>
            <h2 className="mt-2.5 font-display text-2xl font-semibold text-ink">
              Signing in or recovering your workspace
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-muted">
              Lost access to your Client Portal account? Request a secure single-use password reset link or sign in with your verified Google account.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <LinkButton to="/client/forgot-password" size="sm" variant="primary">
                Reset Password
              </LinkButton>
              <LinkButton to="/client/login" size="sm" variant="outline">
                Client Sign In
              </LinkButton>
              <LinkButton to="/admin/login" size="sm" variant="outline">
                Admin Login
              </LinkButton>
            </div>
            <p className="mt-4 flex items-start gap-2 rounded-2xl border border-line bg-canvas/80 p-3.5 text-xs leading-relaxed text-slate-muted">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-bright" aria-hidden="true" />
              <span>
                Never send passwords, OTPs, API secrets, or payment card numbers in any enquiry form, email, or support message.
              </span>
            </p>
          </div>

          <div className="studio-surface rounded-3xl p-6 sm:p-8 lg:col-span-6">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-bright">
              <Receipt className="h-4 w-4" aria-hidden="true" />
              Billing &amp; Policies
            </div>
            <h2 className="mt-2.5 font-display text-2xl font-semibold text-ink">
              Invoices, receipts &amp; policy references
            </h2>
            <ul className="mt-4 divide-y divide-line">
              {POLICY_LINKS.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="group flex min-h-[52px] items-center justify-between gap-4 py-2.5 text-sm transition-colors hover:text-emerald-bright"
                  >
                    <div>
                      <p className="font-semibold text-ink group-hover:text-emerald-bright">{item.label}</p>
                      <p className="text-xs text-slate-muted">{item.desc}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-muted group-hover:text-emerald-bright" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Buyer Trust, Privacy & Delivery Boundaries */}
        <section id="trust-boundaries" aria-labelledby="trust-boundaries-heading" className="studio-surface mt-10 scroll-mt-24 rounded-3xl p-6 sm:p-8">
          <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-bright">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Buyer Trust &amp; Boundaries
          </p>
          <h2 id="trust-boundaries-heading" className="mt-2 font-display text-2xl font-semibold text-ink">
            Privacy, buyer safety, and delivery boundaries
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-muted">
            Clear operational boundaries protect both clients and prospective buyers. ALGOTECH Technologies does not display ISO, SOC 2, or unverified security certification badges.
          </p>
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-line bg-canvas/80 p-5">
              <h3 className="font-display text-base font-semibold text-ink">Privacy &amp; Data Handling</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-muted">
                Zero private client data appears in public demos or source repositories. Public analytics (GA4 G-Y5QQELNQ26) runs strictly after explicit consent on canonical production pages only. Never send passwords, OTPs, payment cards, or confidential datasets in enquiry forms.
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-canvas/80 p-5">
              <h3 className="font-display text-base font-semibold text-ink">Licensing &amp; Checkout Honesty</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-muted">
                Direct self-serve software checkout remains disabled on this website until final owner-approved license terms and gateway compatibility are verified. Written scope, prerequisites, and exclusions are shared before any payment is requested.
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-canvas/80 p-5">
              <h3 className="font-display text-base font-semibold text-ink">Deployment &amp; Support Scope</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-muted">
                Source-code packages require buyer-managed PostgreSQL, hosting, and AI provider credentials unless deployment is separately contracted. Post-handover support windows are agreed per written proposal—no inflated 24/7 SLA promises.
              </p>
            </div>
          </div>
        </section>

        {/* Responsible Security Disclosure */}
        <div className="studio-surface-elevated mt-10 rounded-3xl p-6 sm:p-8">
          <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
            <div className="max-w-3xl">
              <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-bright">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Responsible Security Disclosure
              </p>
              <h2 className="mt-2 font-display text-xl font-semibold text-ink sm:text-2xl">
                Found a security issue on our website or portal?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-muted">
                Please share reproduction steps privately before public disclosure so the issue can be investigated and resolved safely. Do not access, modify, or download other users&apos; data while testing.
              </p>
            </div>
            <LinkButton to="/contact" size="md" variant="secondary" className="shrink-0">
              Report Privately
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
          </div>
        </div>
      </section>
    </>
  );
}
