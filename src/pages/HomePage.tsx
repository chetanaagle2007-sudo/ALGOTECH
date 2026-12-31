import { lazy, Suspense, useState } from 'react';
import {
  ArrowRight,
  Compass,
  Layers,
  Lock,
  MessageSquare,
  Rocket,
  Shield,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { SeoHead } from '@/components/SeoHead';
import { LinkButton } from '@/components/ui/Button';
import { Reveal } from '@/components/ui/Reveal';
import { ServiceIcon } from '@/components/ui/ServiceIcon';
import { ArchitectureShowcase } from '@/components/visuals/ArchitectureShowcase';
import { ProjectLinks } from '@/components/projects/ProjectLinks';
import { ProjectPreviewGraphic } from '@/components/projects/ProjectPreviewGraphic';
const ProjectModal = lazy(() =>
  import('@/components/projects/ProjectModal').then((m) => ({ default: m.ProjectModal })),
);
import { PROJECTS, type ProjectItem } from '@/data/projects';
import { PUBLIC_ORIGIN, servicePath } from '@/data/publicRoutes';
import { SERVICES } from '@/data/services';
import { SITE_CONFIG } from '@/data/site';
import { TECHNOLOGY_CATEGORIES } from '@/data/technology';

const DISCIPLINES = [
  'Web Apps',
  'Mobile',
  'Desktop Software',
  'AI & ML Workflows',
  'Intelligent Automation',
  'Cloud & APIs',
  'Data & Analytics',
  'Security-Conscious Builds',
] as const;

const PRINCIPLES = [
  {
    code: '01',
    title: 'Architecture before code',
    description: 'Every engagement begins with data boundaries, access roles, and realistic delivery scope—never ad-hoc templates.',
    icon: Compass,
  },
  {
    code: '02',
    title: 'Modern typed stacks',
    description: 'React, TypeScript, Node.js, Python, and PostgreSQL selected for stability, maintainability, and predictable growth.',
    icon: Sparkles,
  },
  {
    code: '03',
    title: 'Native-feeling responsiveness',
    description: 'Interfaces crafted deliberately from 320px phones to 1920px workstations with WCAG-conscious contrast.',
    icon: Layers,
  },
  {
    code: '04',
    title: 'Security built in',
    description: 'Server-authoritative roles, row-level isolation, signed webhooks, and zero exposed privileged secrets.',
    icon: Lock,
  },
  {
    code: '05',
    title: 'Direct founder accountability',
    description: 'Work directly with Chetan Aagle—clear milestones, honest trade-offs, and documented handovers.',
    icon: MessageSquare,
  },
  {
    code: '06',
    title: 'Verified release gates',
    description: 'Type checking, linting, automated tests, browser QA, and rollback anchors before production cutover.',
    icon: Shield,
  },
];

const PROCESS_STEPS = [
  { step: '01', title: 'Discover', desc: 'Goals, users & constraints' },
  { step: '02', title: 'Plan', desc: 'Schema, scope & milestones' },
  { step: '03', title: 'Design', desc: 'Systems, flows & a11y' },
  { step: '04', title: 'Develop', desc: 'APIs, UI & automation' },
  { step: '05', title: 'Test', desc: 'Unit, security & browser QA' },
  { step: '06', title: 'Launch', desc: 'Isolated prod & headers' },
  { step: '07', title: 'Maintain', desc: 'Monitoring & support' },
];

const HOME_FAQS = [
  [
    'Can we start with a small scope?',
    'Yes. Start with the workflow or release you most need to improve. The enquiry defines scope, dependencies, and delivery milestones clearly.',
  ],
  [
    'Can you integrate with existing software, CRMs, or APIs?',
    'Share the tools and APIs you already use. That helps identify what to keep, connect, automate, or modernize without unnecessary rewrites.',
  ],
  [
    'Do you work with clients outside Pune or India?',
    'Yes. ALGOTECH Technologies is based in Pune, Maharashtra, India and supports remote engagements across India and internationally, quoting in INR, USD, EUR, or GBP.',
  ],
  [
    'How are security and confidentiality handled?',
    'Enquiries are validated server-side, privileged credentials stay isolated on the backend, and client engagements use role-isolated access and documented handover notes. Never include passwords or live secrets in an initial brief.',
  ],
  [
    'How are pricing and timelines estimated?',
    'Scope, effort, and delivery milestones are quoted per project after reviewing your requirements—no fabricated fixed packages or unverified SLA guarantees.',
  ],
  [
    'What should I include in my brief?',
    'Describe the users, the operational problem today, preferred platforms, and your target outcome or timeline. Never include passwords, secrets, or confidential customer datasets.',
  ],
] as const;

export default function HomePage() {
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['Organization', 'ProfessionalService'],
        '@id': `${PUBLIC_ORIGIN}/#organization`,
        name: SITE_CONFIG.businessName,
        alternateName: SITE_CONFIG.brandName,
        url: PUBLIC_ORIGIN,
        logo: `${PUBLIC_ORIGIN}/favicon.svg`,
        description: SITE_CONFIG.positioning,
        email: SITE_CONFIG.publicEmail || undefined,
        founder: {
          '@type': 'Person',
          name: 'Chetan Aagle',
        },
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Pune',
          addressRegion: 'Maharashtra',
          addressCountry: 'IN',
        },
        areaServed: ['Pune', 'India', 'Worldwide'],
        knowsAbout: [
          'Custom Software Development',
          'Web Application Development',
          'Mobile Application Development',
          'Desktop Software Development',
          'CRM and ERP Systems',
          'AI & Business Automation',
          'Cloud & Database Engineering',
          'Security-Conscious Software Development',
        ],
      },
      {
        '@type': 'WebSite',
        '@id': `${PUBLIC_ORIGIN}/#website`,
        url: PUBLIC_ORIGIN,
        name: SITE_CONFIG.businessName,
        publisher: { '@id': `${PUBLIC_ORIGIN}/#organization` },
      },
      {
        '@type': 'FAQPage',
        mainEntity: HOME_FAQS.map(([question, answer]) => ({
          '@type': 'Question',
          name: question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: answer,
          },
        })),
      },
    ],
  };

  return (
    <>
      <SeoHead
        title="ALGOTECH | Custom Software & AI Automation Studio"
        description="Custom software, web, mobile, desktop, CRM/ERP, cloud & AI automation engineered in Pune, India for Indian and global businesses."
        path="/"
        structuredData={structuredData}
      />

      {/* 1. MONUMENTAL FULL-WIDTH EDITORIAL HERO */}
      <section className="monument-hero -mt-[4.25rem] border-b border-line pt-[5.5rem] pb-12 sm:-mt-[4.75rem] sm:pt-[6.25rem] sm:pb-16 lg:pb-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2.5 rounded-full border border-emerald/30 bg-emerald/10 px-3.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.15em] text-emerald-bright">
              <span className="size-1.5 rounded-full bg-emerald-bright" aria-hidden="true" />
              ALGOTECH Technologies · Pune, India
            </span>
            <span className="font-mono text-[11px] uppercase tracking-[0.15em] text-slate-muted">
              Independent Software Engineering
            </span>
          </div>

          <h1 className="mt-5 max-w-[15ch] text-balance font-display text-[clamp(2.65rem,5.4vw,4.9rem)] font-semibold leading-[1.01] tracking-[-0.048em] text-ink">
            Systems engineered to run <span className="text-emerald-bright">critical work</span> cleanly.
          </h1>

          <div className="mt-6 grid grid-cols-1 items-end gap-6 border-t border-line pt-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]">
            <div>
              <p className="max-w-2xl text-[15px] leading-relaxed text-slate-muted sm:text-[17px]">
                We architect and build tailored software across web, mobile, desktop, AI-assisted workflows, intelligent automation, APIs, cloud databases, and analytics—grounded in strict security and transparent delivery.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-[11px] tracking-wide text-slate-muted">
                {DISCIPLINES.map((tag, idx) => (
                  <span key={tag} className="inline-flex items-center gap-3">
                    {idx > 0 && <span className="size-1 rounded-full bg-emerald/60" aria-hidden="true" />}
                    <span>{tag}</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
              <LinkButton to="/quote" size="lg" className="w-full sm:w-auto">
                Request a Quote
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </LinkButton>
              <LinkButton to="/projects" size="lg" variant="outline" className="w-full sm:w-auto">
                Explore Our Work
              </LinkButton>
            </div>
          </div>

          {/* Full-width interactive SVG Architecture Topology centerpiece */}
          <div className="mt-8 sm:mt-10">
            <ArchitectureShowcase />
          </div>
        </div>
      </section>

      {/* 2. ASYMMETRIC STICKY-LEFT CAPABILITIES INDEX (NO REPETITIVE 3x3 GRID) */}
      <section className="editorial-band">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-4">
              <div className="lg:sticky lg:top-28">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-bright">
                  Capabilities Index
                </p>
                <h2 className="mt-3 font-display text-3xl font-semibold leading-[1.08] tracking-[-0.03em] text-ink sm:text-4xl">
                  Nine structured engineering lines.
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-slate-muted sm:text-base">
                  From high-speed corporate websites and SaaS platforms to custom desktop tools, cloud backends, and approval-gated AI workflows—scoped strictly against feasible deliverables.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <LinkButton to="/services" variant="secondary" size="md">
                    Full Services Directory
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </LinkButton>
                </div>
              </div>
            </div>

            <ol className="studio-surface-elevated divide-y divide-line overflow-hidden rounded-3xl lg:col-span-8">
              {SERVICES.map((service, idx) => (
                <li key={service.id}>
                  <Link
                    to={servicePath(service.slug)}
                    className="group grid grid-cols-1 gap-3 px-5 py-5 transition-colors duration-150 hover:bg-navy/75 sm:grid-cols-[3rem_minmax(0,1fr)_auto] sm:items-center sm:gap-5 sm:px-7 sm:py-6"
                  >
                    <div className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-1">
                      <span className="font-mono text-xs font-semibold text-emerald-bright tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="inline-flex size-9 items-center justify-center rounded-xl border border-line bg-canvas text-emerald-bright transition-colors group-hover:border-emerald/55">
                        <ServiceIcon name={service.iconName} className="size-4" />
                      </span>
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="font-display text-lg font-semibold text-ink transition-colors group-hover:text-emerald-bright sm:text-xl">
                          {service.name}
                        </h3>
                        <span className="rounded-full border border-line bg-canvas px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-muted">
                          {service.group}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-muted">
                        {service.shortSummary}
                      </p>
                    </div>

                    <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-line bg-canvas text-slate-muted transition-all group-hover:translate-x-0.5 group-hover:border-emerald/60 group-hover:text-emerald-bright">
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* 3. ALTERNATING 60/40 EDITORIAL CASE-STUDY SHOWCASES */}
      <section className="border-b border-line bg-obsidian">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
          <div className="flex flex-col justify-between gap-6 border-b border-line pb-8 md:flex-row md:items-end">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-bright">
                Verified Portfolio
              </p>
              <h2 className="mt-3 max-w-[18ch] font-display text-3xl font-semibold leading-[1.08] tracking-[-0.03em] text-ink sm:text-4xl lg:text-5xl">
                Real builds, documented openly.
              </h2>
            </div>
            <LinkButton to="/projects" variant="outline" size="md" className="self-start md:self-auto">
              All Case Studies
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
          </div>

          <div className="mt-12 space-y-12 lg:space-y-16">
            {PROJECTS.filter((p) => p.featured).map((project, index) => {
              const reversed = index % 2 === 1;
              return (
                <Reveal key={project.id}>
                  <article className="studio-surface-elevated group overflow-hidden rounded-3xl transition-all duration-200 hover:border-emerald/45 hover:shadow-[0_32px_68px_-32px_rgba(16,185,129,0.18)]">
                    <div className="grid grid-cols-1 lg:grid-cols-12">
                      <div
                        className={`bg-canvas p-5 sm:p-7 lg:col-span-7 ${reversed ? 'lg:order-2 lg:border-l' : 'lg:border-r'} border-b border-line lg:border-b-0`}
                      >
                        <ProjectPreviewGraphic project={project} />
                      </div>
                      <div className={`flex flex-col justify-between p-6 sm:p-8 lg:col-span-5 ${reversed ? 'lg:order-1' : ''}`}>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-emerald-bright tabular-nums">
                              0{index + 1}
                            </span>
                            <span className="rounded-full border border-emerald/35 bg-emerald/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-bright">
                              {project.category}
                            </span>
                            <span className="rounded-full border border-line bg-canvas px-2.5 py-0.5 text-xs text-slate-muted">
                              {project.engagementType}
                            </span>
                          </div>
                          <h3 className="mt-4 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                            {project.name}
                          </h3>
                          <p className="mt-3 text-sm leading-relaxed text-slate-muted sm:text-base">
                            {project.tagline}
                          </p>
                          <div className="mt-5 flex flex-wrap gap-1.5">
                            {project.technologies.slice(0, 6).map((tech) => (
                              <span
                                key={tech}
                                className="rounded-md border border-line bg-canvas px-2.5 py-1 font-mono text-[11px] text-slate-muted"
                              >
                                {tech}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-line pt-5">
                          <button
                            type="button"
                            onClick={() => setSelectedProject(project)}
                            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-emerald/45 bg-emerald/10 px-4 py-2 text-sm font-semibold text-emerald-bright transition-colors hover:bg-emerald hover:text-[#04140E]"
                          >
                            Case Study Details
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <ProjectLinks project={project} />
                        </div>
                      </div>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. HORIZONTAL 7-STAGE ENGINEERING RAIL */}
      <section className="editorial-band">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-bright">
              Delivery Lifecycle
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl">
              From raw idea to verified release in seven gated stages.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
            {PROCESS_STEPS.map((item) => (
              <div
                key={item.step}
                className="studio-surface studio-top-accent flex flex-col justify-between rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald/45"
              >
                <span className="font-mono text-xs font-semibold text-emerald-bright tabular-nums">
                  {item.step}
                </span>
                <div className="mt-5">
                  <h3 className="font-display text-base font-semibold text-ink">{item.title}</h3>
                  <p className="mt-1 text-xs leading-snug text-slate-muted">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. ENGINEERING PRINCIPLES & TECHNOLOGY SNAPSHOT */}
      <section className="border-b border-line bg-obsidian">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-bright">
                Engineering Standards
              </p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl">
                Built like serious commercial infrastructure.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-muted sm:text-base">
                {SITE_CONFIG.brandNotice} Approved clients are onboarded to one dedicated portal for versioned proposals, project milestones, private files, messages, and auditable billing.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <LinkButton to="/products" variant="primary" size="md">
                  Product Hub
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </LinkButton>
                <LinkButton to="/solutions" variant="secondary" size="md">
                  Solutions
                </LinkButton>
                <LinkButton to="/partners" variant="outline" size="md">
                  Partnerships
                </LinkButton>
                <LinkButton to="/industries" variant="outline" size="md">
                  Industries
                </LinkButton>
                <LinkButton to="/insights" variant="outline" size="md">
                  Insights
                </LinkButton>
              </div>
              <div className="mt-8 grid grid-cols-2 gap-2">
                {TECHNOLOGY_CATEGORIES.slice(0, 4).map((cat) => (
                  <div key={cat.id} className="rounded-xl border border-line bg-panel p-3.5">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-bright">
                      {cat.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-muted">
                      {cat.items.slice(0, 3).map((i) => i.name).join(' · ')}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
              {PRINCIPLES.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.code} className="studio-surface rounded-2xl p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex size-10 items-center justify-center rounded-xl border border-emerald/35 bg-emerald/10 text-emerald-bright">
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-slate-muted tabular-nums">
                        {item.code}
                      </span>
                    </div>
                    <h3 className="mt-4 font-display text-lg font-semibold text-ink">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-muted">{item.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 6. CLIENT PLATFORM & FAQ */}
      <section className="editorial-band">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
            <div className="studio-surface-elevated rounded-3xl p-6 sm:p-8 lg:col-span-6">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-bright">
                <Rocket className="size-3.5" aria-hidden="true" />
                Client &amp; Admin Workspace
              </div>
              <h2 className="mt-3 font-display text-2xl font-semibold text-ink sm:text-3xl">
                Transparent delivery from enquiry to final invoice.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-muted">
                Approved clients are onboarded to a private, role-isolated workspace for versioned proposal decisions, milestone tracking, document sharing, messaging, and verified payment records.
              </p>
              <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {['Versioned proposals & PDFs', 'Milestone & task tracking', 'Private encrypted documents', 'Minor-unit invoices & receipts'].map((feat) => (
                  <div key={feat} className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-xs font-medium text-ink">
                    {feat}
                  </div>
                ))}
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <LinkButton to="/client/login" variant="primary" size="md">
                  Client Login
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </LinkButton>
                <LinkButton to="/client/register" variant="secondary" size="md">
                  Create Account
                </LinkButton>
              </div>
            </div>

            <div className="lg:col-span-6">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-bright">
                Common Questions
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold text-ink sm:text-3xl">
                Before you start a project
              </h2>
              <div className="mt-5 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-panel">
                {HOME_FAQS.map(([q, a]) => (
                  <details key={q} className="px-5 py-2">
                    <summary className="min-h-11 cursor-pointer content-center py-2 text-sm font-semibold text-ink sm:text-base">
                      {q}
                    </summary>
                    <p className="pb-4 text-sm leading-relaxed text-slate-muted">{a}</p>
                  </details>
                ))}
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <LinkButton to="/quote" variant="primary" size="md">
                  Request a Project Quote
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </LinkButton>
                <LinkButton to="/contact" variant="outline" size="md">
                  Ask a Question
                </LinkButton>
              </div>
            </div>
          </div>
        </div>
      </section>

      {selectedProject && (
        <Suspense fallback={null}>
          <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />
        </Suspense>
      )}
    </>
  );
}
