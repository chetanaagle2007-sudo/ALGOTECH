import { ArrowRight, CheckCircle2, Compass, Eye, HeartHandshake, Layers, Target } from 'lucide-react';
import { SeoHead } from '@/components/SeoHead';
import { LinkButton } from '@/components/ui/Button';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { SITE_CONFIG } from '@/data/site';

const VALUES = [
  {
    title: 'Engineering Integrity',
    description:
      'We recommend architectures that fit your actual problem—never over-engineering for complexity or cutting corners on security.',
  },
  {
    title: 'Honest Communication',
    description:
      'Clear status updates, realistic timelines, and direct discussion of trade-offs keep every stakeholder aligned.',
  },
  {
    title: 'User-Centered Craft',
    description:
      'Software succeeds when real people can use it effortlessly on any screen size, connection speed, or assistive device.',
  },
  {
    title: 'Long-Term Maintainability',
    description:
      'Type-safe code, documented conventions, and clean separation of concerns make future updates fast and predictable.',
  },
];

const HOW_WE_WORK = [
  {
    title: '1. Alignment Before Code',
    description:
      'We begin by clarifying business goals, user workflows, and technical constraints so engineering effort stays focused on what matters.',
  },
  {
    title: '2. Iterative Milestones',
    description:
      'Projects progress through inspectable milestones—architecture, interactive prototypes, core build, QA verification, and launch.',
  },
  {
    title: '3. Security & Performance Built In',
    description:
      'Input validation, secret isolation, accessibility checks, and responsive testing happen continuously rather than as an afterthought.',
  },
  {
    title: '4. Clean Handover & Support',
    description:
      'You receive clean source repositories, environment documentation, and optional ongoing maintenance for post-launch evolution.',
  },
];

export default function AboutPage() {
  return (
    <>
      <SeoHead
        title="About Us"
        description="Learn about ALGOTECH's mission, vision, engineering approach, values, and collaborative software development process."
        path="/about"
      />

      <section className="border-b border-[#1E293B]/70 bg-[#090B10]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <SectionHeading
            as="h1"
            eyebrow="About ALGOTECH"
            title="Focused software engineering for businesses building what comes next."
            description="ALGOTECH is a dedicated software development and technology solutions practice partnering with businesses in India and internationally to turn ideas into dependable digital products."
          />
          <p className="mt-4 max-w-3xl text-xs text-[#94A3B8]">{SITE_CONFIG.brandNotice}</p>
        </div>
      </section>

      {/* Who We Are */}
      <section className="border-b border-[#1E293B]/70 bg-[#101827]/35">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 className="font-display text-2xl font-bold text-[#F8FAFC] sm:text-3xl">Who We Are</h2>
              <p className="mt-3 text-sm font-medium text-[#34D399]">
                Technology clarity paired with practical business thinking.
              </p>
            </div>
            <div className="space-y-4 text-base leading-relaxed text-[#94A3B8] lg:col-span-7">
              <p>
                ALGOTECH was formed around a straightforward belief: businesses deserve software partners who listen carefully, architect cleanly, and ship real working systems rather than generic templates.
              </p>
              <p>
                As a focused, agile engineering team, we work directly with founders, product leaders, and growing organizations—combining modern frontend craft, resilient backend APIs, cloud database design, and practical AI automation.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="border-b border-[#1E293B]/70 bg-[#090B10]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <SurfaceCard className="border-[#10B981]/30">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#10B981]/15 text-[#34D399]">
                <Target className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-5 font-display text-2xl font-bold text-[#F8FAFC]">Our Mission</h2>
              <p className="mt-3 text-base leading-relaxed text-[#94A3B8]">
                {SITE_CONFIG.mission}
              </p>
            </SurfaceCard>

            <SurfaceCard className="border-[#1E293B]">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#10B981]/15 text-[#34D399]">
                <Eye className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-5 font-display text-2xl font-bold text-[#F8FAFC]">Our Vision</h2>
              <p className="mt-3 text-base leading-relaxed text-[#94A3B8]">
                {SITE_CONFIG.vision}
              </p>
            </SurfaceCard>
          </div>
        </div>
      </section>

      {/* Our Approach & Values */}
      <section className="border-b border-[#1E293B]/70 bg-[#101827]/35">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#34D399]">
                <Compass className="h-4 w-4" aria-hidden="true" />
                Our Approach
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold text-[#F8FAFC] sm:text-3xl">
                Pragmatic engineering from discovery to support.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#94A3B8]">
                Instead of forcing every client into the same rigid stack, we evaluate performance requirements, integration surfaces, security posture, and future team maintainability before writing production code.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-[#94A3B8]">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
                  <span>Direct collaboration with the engineers building your product</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
                  <span>Clean documentation and transparent scope boundaries</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
                  <span>Verified functionality tested across mobile and desktop viewports</span>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#34D399]">
                <HeartHandshake className="h-4 w-4" aria-hidden="true" />
                Our Values
              </div>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {VALUES.map((val) => (
                  <SurfaceCard key={val.title}>
                    <h3 className="font-display text-lg font-semibold text-[#F8FAFC]">{val.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{val.description}</p>
                  </SurfaceCard>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How We Work */}
      <section className="bg-[#090B10]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <SectionHeading
            eyebrow="Collaboration Model"
            title="How We Work"
            description="A transparent, milestone-driven partnership designed to reduce risk and keep delivery predictable."
          />

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2">
            {HOW_WE_WORK.map((step) => (
              <SurfaceCard key={step.title}>
                <div className="flex items-center gap-2.5 text-[#34D399]">
                  <Layers className="h-4 w-4" aria-hidden="true" />
                  <h3 className="font-display text-lg font-semibold text-[#F8FAFC]">{step.title}</h3>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">{step.description}</p>
              </SurfaceCard>
            ))}
          </div>

          <div className="mt-12 flex flex-wrap items-center gap-4">
            <LinkButton to="/quote" size="lg" variant="primary">
              Start a Conversation
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
            <LinkButton to="/services" size="lg" variant="secondary">
              Explore Services
            </LinkButton>
          </div>
        </div>
      </section>
    </>
  );
}
