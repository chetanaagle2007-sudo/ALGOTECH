import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Layers,
  MessageSquare,
  Rocket,
  Shield,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { SeoHead } from '@/components/SeoHead';
import { LinkButton } from '@/components/ui/Button';
import { Reveal } from '@/components/ui/Reveal';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ServiceIcon } from '@/components/ui/ServiceIcon';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { HeroNetworkVisual } from '@/components/visuals/HeroNetworkVisual';
import { ProjectPreviewGraphic } from '@/components/projects/ProjectPreviewGraphic';
import { ProjectModal } from '@/components/projects/ProjectModal';
import { PROJECTS, type ProjectItem } from '@/data/projects';
import { SERVICES } from '@/data/services';
import { SITE_CONFIG } from '@/data/site';
import { TECHNOLOGY_CATEGORIES } from '@/data/technology';

const PRINCIPLES = [
  {
    title: 'Business-focused development',
    description:
      'Every architecture and interface choice is aligned with your operational goals, customer experience, and practical return on effort.',
    icon: Compass,
  },
  {
    title: 'Modern technology',
    description:
      'We build with proven, actively maintained ecosystems including React, TypeScript, Node.js, Python, and cloud-ready databases.',
    icon: Sparkles,
  },
  {
    title: 'Responsive solutions',
    description:
      'Interfaces are intentionally designed for phones, tablets, laptops, and large monitors—never merely shrunk down for mobile.',
    icon: Layers,
  },
  {
    title: 'Scalable architecture',
    description:
      'Clean module boundaries, normalized data schemas, and stateless APIs allow your software to evolve without costly rewrites.',
    icon: Rocket,
  },
  {
    title: 'Clear communication',
    description:
      'Direct technical dialogue, transparent milestones, and realistic timelines without vague jargon or hidden assumptions.',
    icon: MessageSquare,
  },
  {
    title: 'Quality-focused delivery',
    description:
      'Type checking, input validation, accessibility standards, and thorough QA sit inside our everyday engineering workflow.',
    icon: Shield,
  },
];

const PROCESS_STEPS = [
  { step: '01', title: 'Discover', description: 'Understand business objectives, user needs, constraints, and existing systems.' },
  { step: '02', title: 'Plan', description: 'Define scope, technical architecture, data models, milestones, and delivery priorities.' },
  { step: '03', title: 'Design', description: 'Craft wireframes, component systems, and accessible responsive interfaces.' },
  { step: '04', title: 'Develop', description: 'Engineer modular frontend, backend, database, and API integrations cleanly.' },
  { step: '05', title: 'Test', description: 'Verify functionality, responsiveness, input validation, security, and accessibility.' },
  { step: '06', title: 'Launch', description: 'Deploy cleanly to production with environment separation, SEO, and caching.' },
  { step: '07', title: 'Maintain', description: 'Monitor health, refine performance, ship updates, and support ongoing growth.' },
];

export default function HomePage() {
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_CONFIG.brandName,
    description: SITE_CONFIG.positioning,
    url: SITE_CONFIG.siteUrl,
  };

  return (
    <>
      <SeoHead
        title="ALGOTECH | Turning Ideas Into Intelligent Software"
        description="ALGOTECH is a software development company building modern websites, web applications, mobile apps, custom software, and AI automation solutions for businesses in India and globally."
        path="/"
        structuredData={structuredData}
      />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#1E293B]/70 bg-[#090B10]">
        <div className="bg-radial-glow pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="bg-tech-grid pointer-events-none absolute inset-0 opacity-35" aria-hidden="true" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#10B981]/35 bg-[#10B981]/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#34D399]">
                <span className="h-2 w-2 rounded-full bg-[#34D399]" aria-hidden="true" />
                Software Engineering &amp; Technology Solutions
              </div>

              <h1 className="mt-6 font-display text-4xl font-bold leading-[1.08] text-[#F8FAFC] sm:text-5xl lg:text-[3.5rem]">
                Turning Ideas Into{' '}
                <span className="bg-gradient-to-r from-[#10B981] to-[#34D399] bg-clip-text text-transparent">
                  Intelligent Software.
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-[#94A3B8] sm:text-lg">
                We design and develop modern digital solutions that help businesses innovate, operate smarter and grow with confidence.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <LinkButton to="/quote" size="lg" variant="primary" className="w-full sm:w-auto">
                  Start Your Project
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </LinkButton>
                <LinkButton to="/services" size="lg" variant="secondary" className="w-full sm:w-auto">
                  Explore Our Services
                </LinkButton>
                <LinkButton to="/client/login" size="lg" variant="outline" className="w-full sm:w-auto">
                  Client Portal
                </LinkButton>
              </div>

              <div className="mt-10 grid grid-cols-1 gap-3 border-t border-[#1E293B] pt-6 text-xs text-[#94A3B8] sm:grid-cols-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
                  <span>Full-Stack Web &amp; Mobile</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
                  <span>Practical AI &amp; Automation</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
                  <span>India &amp; Global Delivery</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <HeroNetworkVisual />
            </div>
          </div>
        </div>
      </section>

      {/* Trust & Introduction */}
      <section className="border-b border-[#1E293B]/70 bg-[#101827]/35">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <Reveal>
            <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <SectionHeading
                  eyebrow="Who We Are"
                  title="Built on engineering discipline and business clarity."
                />
              </div>
              <div className="space-y-4 text-base leading-relaxed text-[#94A3B8] lg:col-span-7">
                <p>
                  {SITE_CONFIG.positioning} Whether you are launching a focused web presence, building an internal operational platform, or automating workflows with modern APIs, we approach every build with structured architecture and transparent collaboration.
                </p>
                <p>
                  We understand technology. We understand business. Rather than relying on bloated templates or inflated promises, we focus on clean code, responsive usability, security fundamentals, and software that serves real operational needs.
                </p>
                <div className="pt-2">
                  <Link
                    to="/about"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#34D399] transition-colors hover:text-[#F8FAFC]"
                  >
                    Learn more about ALGOTECH
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Services Preview */}
      <section className="border-b border-[#1E293B]/70 bg-[#090B10]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <SectionHeading
              eyebrow="Services"
              title="End-to-end software capabilities built for real business outcomes."
              description="From fast corporate websites to custom enterprise workflows and AI-enabled systems, explore what ALGOTECH delivers."
            />
            <LinkButton to="/services" variant="outline" size="md" className="self-start md:self-auto">
              All 9 Services
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((service, index) => (
              <Reveal key={service.id} delay={index * 0.03}>
                <SurfaceCard interactive className="flex h-full flex-col">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 text-[#34D399]">
                    <ServiceIcon name={service.iconName} className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 font-display text-xl font-semibold text-[#F8FAFC]">{service.name}</h3>
                  <p className="mt-2.5 flex-1 text-sm leading-relaxed text-[#94A3B8]">{service.shortSummary}</p>
                  <div className="mt-5 border-t border-[#1E293B] pt-4">
                    <Link
                      to={`/services#${service.slug}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#34D399] transition-colors hover:text-[#F8FAFC]"
                    >
                      Learn More
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </SurfaceCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose ALGOTECH */}
      <section className="border-b border-[#1E293B]/70 bg-[#101827]/35">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <SectionHeading
            eyebrow="Why Choose ALGOTECH"
            title="Engineering principles you can rely on."
            description="We focus on thoughtful software architecture, transparent collaboration, and maintainable execution at every stage."
          />

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PRINCIPLES.map((item, index) => {
              const Icon = item.icon;
              return (
                <Reveal key={item.title} delay={index * 0.04}>
                  <SurfaceCard className="h-full">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#10B981]/30 bg-[#10B981]/10 text-[#34D399]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <h3 className="font-display text-lg font-semibold text-[#F8FAFC]">{item.title}</h3>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-[#94A3B8]">{item.description}</p>
                  </SurfaceCard>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Projects */}
      <section className="border-b border-[#1E293B]/70 bg-[#090B10]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <SectionHeading
              eyebrow="Featured Work"
              title="Real engineering systems &amp; R&amp;D builds."
              description="Inspect our documented software and security engineering builds, including full architectural context and verified technology stacks."
            />
            <LinkButton to="/projects" variant="outline" size="md" className="self-start md:self-auto">
              Explore Portfolio
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {PROJECTS.filter((p) => p.featured).map((project) => (
              <Reveal key={project.id}>
                <SurfaceCard interactive className="flex h-full flex-col">
                  <ProjectPreviewGraphic project={project} />
                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-0.5 text-xs font-semibold text-[#34D399]">
                      {project.category}
                    </span>
                    <span className="rounded-full border border-[#1E293B] bg-[#090B10] px-3 py-0.5 text-xs text-[#94A3B8]">
                      {project.engagementType}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-2xl font-bold text-[#F8FAFC]">{project.name}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-[#94A3B8]">{project.tagline}</p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {project.technologies.slice(0, 6).map((tech) => (
                      <span
                        key={tech}
                        className="rounded-md border border-[#1E293B] bg-[#090B10] px-2.5 py-1 font-mono text-xs text-[#94A3B8]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#1E293B] pt-4">
                    <button
                      type="button"
                      onClick={() => setSelectedProject(project)}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-[#10B981]/35 bg-[#10B981]/10 px-4 py-2 text-sm font-semibold text-[#34D399] transition-colors hover:bg-[#10B981]/20"
                    >
                      View Technical Details
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </SurfaceCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Technology Overview */}
      <section className="border-b border-[#1E293B]/70 bg-[#101827]/35">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <SectionHeading
              eyebrow="Technology Stack"
              title="Organized capabilities across the modern stack."
              description="Every technology we list represents tools we actively engineer and ship with—selected for stability, maintainability, and performance."
            />
            <LinkButton to="/technology" variant="outline" size="md" className="self-start md:self-auto">
              Full Technology Matrix
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {TECHNOLOGY_CATEGORIES.map((category) => (
              <SurfaceCard key={category.id} className="h-full">
                <h3 className="font-display text-lg font-semibold text-[#F8FAFC]">{category.title}</h3>
                <p className="mt-2 text-sm text-[#94A3B8]">{category.description}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {category.items.map((item) => (
                    <span
                      key={item.name}
                      className="rounded-lg border border-[#1E293B] bg-[#090B10] px-2.5 py-1 font-mono text-xs text-[#F8FAFC]"
                    >
                      {item.name}
                    </span>
                  ))}
                </div>
              </SurfaceCard>
            ))}
          </div>
        </div>
      </section>

      {/* Process Section */}
      <section className="border-b border-[#1E293B]/70 bg-[#090B10]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <SectionHeading
            eyebrow="How We Deliver"
            title="A structured 7-stage engineering workflow."
            description="Predictable software delivery comes from disciplined planning, clean engineering, rigorous QA, and dependable post-launch care."
          />

          <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PROCESS_STEPS.map((item) => (
              <SurfaceCard key={item.step} className="relative flex flex-col justify-between">
                <div>
                  <span className="font-mono text-xs font-bold tracking-widest text-[#34D399]">
                    STEP {item.step}
                  </span>
                  <h3 className="mt-2 font-display text-xl font-semibold text-[#F8FAFC]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{item.description}</p>
                </div>
              </SurfaceCard>
            ))}
            <SurfaceCard className="flex flex-col justify-between border-[#10B981]/35 bg-[#10B981]/8">
              <div>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#34D399]">
                  <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                  READY TO BEGIN
                </span>
                <h3 className="mt-2 font-display text-xl font-semibold text-[#F8FAFC]">Scope Your Roadmap</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                  Share your goals, timeline, and priorities to receive a structured technical proposal.
                </p>
              </div>
              <div className="mt-4">
                <LinkButton to="/quote" size="sm" variant="primary" className="w-full">
                  Request a Quote
                </LinkButton>
              </div>
            </SurfaceCard>
          </div>
        </div>
      </section>

      {/* Client Engagement Workspace */}
      <section className="border-b border-[#1E293B]/70 bg-[#101827]/35">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <SectionHeading
                eyebrow="Client Platform"
                title="One transparent workspace from proposal to final delivery."
                description="Collaborate directly with our engineering team through your dedicated client portal—built for clarity, versioned approvals, and full accountability."
              />
              <div className="mt-6 flex flex-wrap gap-3">
                <LinkButton to="/client/register" variant="primary" size="md">
                  Open Client Portal
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </LinkButton>
                <LinkButton to="/quote" variant="secondary" size="md">
                  Submit Project Enquiry
                </LinkButton>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-6">
              {[
                { title: 'Versioned Proposals & PDF', desc: 'Review itemized scope, milestones, and accept or request changes against exact proposal versions.' },
                { title: 'Two-Way Messaging', desc: 'Communicate directly in project threads with private document attachments and notifications.' },
                { title: 'Milestone Tracking', desc: 'Monitor real milestone completion, deliverables, tasks, feedback, and activity history.' },
                { title: 'Invoices & Receipts', desc: 'Access itemized billing statements, downloadable PDFs, and verified payment records.' },
              ].map((card) => (
                <SurfaceCard key={card.title} className="p-5">
                  <h3 className="font-display text-base font-semibold text-[#F8FAFC]">{card.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">{card.desc}</p>
                </SurfaceCard>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative overflow-hidden bg-[#101827]/50">
        <div className="bg-radial-glow pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto max-w-5xl px-4 py-16 text-center sm:px-6 lg:px-8 lg:py-24">
          <SectionHeading
            align="center"
            eyebrow="Start Building"
            title="Have an Idea? Let's Build It."
            description="Tell us about your product vision, operational challenge, or technical requirements. We respond with clarity and practical next steps."
          />
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <LinkButton to="/quote" size="lg" variant="primary">
              Discuss Your Project
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
            <LinkButton to="/contact" size="lg" variant="secondary">
              Send a General Message
            </LinkButton>
          </div>
        </div>
      </section>

      <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />
    </>
  );
}
