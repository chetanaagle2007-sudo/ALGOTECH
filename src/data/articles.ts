export interface ArticleSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface ArticleItem {
  slug: string;
  title: string;
  shortTitle: string;
  metaDescription: string;
  category: 'AI & Automation' | 'Custom Software' | 'Architecture & Security';
  publishedAt: string;
  readingTime: string;
  author: string;
  summary: string;
  keyTakeaways: string[];
  sections: ArticleSection[];
  relatedServiceSlug: string;
  relatedServiceName: string;
  relatedIndustrySlug?: string;
  relatedIndustryName?: string;
  relatedProjectId?: string;
}

export interface EditorialBacklogItem {
  number: number;
  title: string;
  category: 'AI & Automation' | 'Custom Software' | 'Architecture & Security';
  angle: string;
}

/**
 * Initial published technical articles — original, practical, and free from
 * fabricated statistics or filler content. Remaining topics sit transparently
 * in the editorial backlog rather than emitting thin pages.
 */
export const PUBLISHED_ARTICLES: ArticleItem[] = [
  {
    slug: 'ai-automate-business-operations',
    title: 'How AI Can Automate Business Operations (Without Removing Human Control)',
    shortTitle: 'How AI Automates Business Operations',
    metaDescription:
      'A practical blueprint for applying AI workflow automation, intake classification & document extraction behind human approval gates.',
    category: 'AI & Automation',
    publishedAt: '2026-12-30',
    readingTime: '6 min read',
    author: 'Chetan Aagle',
    summary:
      'Practical AI automation rarely starts with autonomous agents replacing teams. It starts by removing repetitive triage, extraction, and formatting work while keeping consequential business decisions behind named human approvals.',
    keyTakeaways: [
      'Automate one concrete, high-friction workflow at a time rather than pitching vague “AI transformation.”',
      'Separate deterministic backend rules (validation, routing, permissions) from probabilistic model tasks (drafting, classification).',
      'Keep human review gates in front of external emails, pricing, financial updates, or irreversible record changes.',
      'Measure success using real operational time saved and exception rates—never model hype.',
    ],
    sections: [
      {
        heading: 'Where AI Actually Helps Small and Growing Businesses',
        paragraphs: [
          'Most operational bottlenecks are not complex strategic decisions. They are repetitive movement and restructuring of information: reading incoming enquiry emails, sorting attachments, copying fields from PDFs into spreadsheets, summarizing long notes, and drafting standard responses.',
          'Large language models and structured extraction pipelines excel at these intermediate steps when paired with ordinary software guardrails—schema validation, rate limits, fallback queues, and role-based dashboards.',
        ],
        bullets: [
          'Inbound enquiry classification: tag service category, urgency, and missing context before a founder reviews the brief.',
          'Document intake & field extraction: turn invoices, RFQs, or forms into structured draft records inside a review queue.',
          'Knowledge-base assistance: help staff or learners search verified internal documents instead of hunting through chat logs.',
          'Status & exception summaries: roll up stalled approvals or failed API syncs into one clean daily digest.',
        ],
      },
      {
        heading: 'The Safe Architecture: Human-in-the-Loop Pipelines',
        paragraphs: [
          'Unconstrained AI automation fails in production when a model hallucinates a number, sends an unapproved client reply, or leaks privileged context across tenants. Reliable engineering wraps every model call inside deterministic application boundaries.',
        ],
        bullets: [
          'Server-side credentials only: never place LLM API keys or database service keys inside browser code.',
          'Strict JSON schema validation: reject or flag malformed model outputs before they touch relational tables.',
          'Named human approval gates: consequential updates stay in a pending review state until an authorized operator clicks approve.',
          'Audit trails & budget caps: log inputs/outcomes safely and cap token usage so runaway loops cannot drain budgets.',
        ],
      },
      {
        heading: 'How to Start Without Over-Investing',
        paragraphs: [
          'Before buying subscriptions or commissioning a large platform, pick one repeating weekly workflow where staff spend measurable hours re-typing or sorting data. Map the exact inputs, permitted data sources, failure fallback, and the human who signs off.',
          'A lean pilot proving reliability on that single process creates far more real business value than an ambitious roadmap that never reaches daily staff adoption.',
        ],
      },
    ],
    relatedServiceSlug: 'ai-automation',
    relatedServiceName: 'AI & Automation',
    relatedIndustrySlug: 'business-operations',
    relatedIndustryName: 'Business Operations',
  },
  {
    slug: 'custom-crm-vs-ready-made-crm',
    title: 'Custom CRM vs Ready-Made CRM Software: How to Decide',
    shortTitle: 'Custom CRM vs Ready-Made CRM',
    metaDescription:
      'Compare off-the-shelf CRMs against custom-built CRM systems across workflow fit, integrations, ownership, security & total cost.',
    category: 'Custom Software',
    publishedAt: '2026-12-30',
    readingTime: '6 min read',
    author: 'Chetan Aagle',
    summary:
      'Choosing between a ready-made SaaS CRM and a custom CRM comes down to workflow fit, seat growth, integration friction, and whether your sales-to-delivery process is standard or uniquely yours.',
    keyTakeaways: [
      'Start with a ready-made CRM when your pipeline is standard and a small team just needs basic contact tracking.',
      'Consider a custom CRM when quoting, approvals, delivery milestones, or client portals are tightly coupled to your internal rules.',
      'Factor in hidden workarounds—exported spreadsheets, manual double-entry, and rising per-seat add-ons—not just base subscription pricing.',
      'Hybrid setups work well too: keep standard tools where they shine and build lightweight integration or portal layers around them.',
    ],
    sections: [
      {
        heading: 'When a Ready-Made CRM Is the Right Call',
        paragraphs: [
          'Off-the-shelf CRMs are hard to beat when your team needs email sync, standard deal stages, call logging, and off-the-shelf dashboards quickly without owning software infrastructure.',
          'If 80% or more of your daily workflow matches a standard B2B sales funnel—and staff actually use the tool without exporting data back into Excel—staying on a ready-made product saves engineering effort.',
        ],
      },
      {
        heading: 'Signs You Have Outgrown Template CRMs',
        paragraphs: [
          'Businesses typically hit friction when a “lead” turns into complex multi-stage operations: custom specification sheets, versioned quotations, workshop job cards, batch admissions, or client-specific document vaults.',
        ],
        bullets: [
          'Staff export CRM data into spreadsheets daily just to finish quoting, approvals, or billing.',
          'External clients or vendors need restricted views into proposals, milestones, or uploaded files.',
          'Strict data isolation or audit history is required across concurrent client accounts.',
          'Per-seat tiers and integration add-ons multiply quickly as occasional operators need access.',
        ],
      },
      {
        heading: 'Decision Framework Before You Commit',
        paragraphs: [
          'Document your actual enquiry-to-delivery workflow on one page before buying or building. List every stage, every role that touches it, and every external system that must stay synced. Where standard SaaS forces repeated manual workarounds, a focused custom CRM or internal portal built on PostgreSQL and TypeScript gives you exact data modeling, zero seat-tax surprises, and full roadmap control.',
          'Whichever path you choose, prioritize data ownership, clean CSV exportability, role permissions, and simple daily ergonomics so the team actually keeps records up to date.',
        ],
      },
    ],
    relatedServiceSlug: 'custom-software-development',
    relatedServiceName: 'Custom Software Development',
    relatedIndustrySlug: 'professional-services',
    relatedIndustryName: 'Professional Services',
  },
  {
    slug: 'when-a-business-needs-custom-software',
    title: 'When Does a Business Need Custom Software Instead of Off-the-Shelf Tools?',
    shortTitle: 'When a Business Needs Custom Software',
    metaDescription:
      'Five concrete operational signals that justify custom business software over spreadsheets and disconnected SaaS subscriptions.',
    category: 'Architecture & Security',
    publishedAt: '2026-12-30',
    readingTime: '5 min read',
    author: 'Chetan Aagle',
    summary:
      'Custom software is rarely necessary on day one—but as soon as critical operations run on fragile spreadsheets, duplicate data entry, and manual email handoffs, tailored systems stop being a luxury and start removing real operational drag.',
    keyTakeaways: [
      'Do not build custom commodity tools (like email or basic accounting) when mature products already do the job well.',
      'Invest in custom software where your core workflow, pricing logic, or client experience differs from off-the-shelf templates.',
      'Start with the highest-friction single module, prove staff adoption, and phase additional modules based on evidence.',
      'Insist on clean schema design, automated tests, security headers, and documented handover so you own the result cleanly.',
    ],
    sections: [
      {
        heading: 'Five Practical Signals It Is Time to Build',
        paragraphs: [
          'Growing teams often hesitate to commission custom software because they worry about scope creep or maintenance. Those are fair concerns—which is why building should be tied to specific, observable operational symptoms.',
        ],
        bullets: [
          'Spreadsheet sprawl: critical pricing, stock, or project status lives in copies named “final_v4_updated.xlsx.”',
          'Repeated manual re-entry: staff type the exact same enquiry, order, or invoice details into two or three tools.',
          'Broken handoffs: tasks fall through the cracks because approvals live only in chat messages or email threads.',
          'Permission & privacy risk: sensitive client documents are shared via broad links instead of role-isolated access.',
          'Customer-facing friction: clients expect a fast, branded mobile portal rather than email attachments.',
        ],
      },
      {
        heading: 'What Good Custom Software Looks Like',
        paragraphs: [
          'Custom software does not have to mean a massive enterprise rewrite. A well-scoped modern system combines a focused database schema, clean API validation, responsive UI across phones and desktops, and automated checks before deployment.',
          'Good engineering also knows what to leave out: skip unnecessary features in release one, integrate existing email or payment providers via official APIs, and keep architecture notes readable for future maintainers.',
        ],
      },
      {
        heading: 'Preparing a Clear First Brief',
        paragraphs: [
          'If you think custom software fits your workflow, avoid starting with a wish-list of technologies. Start with three honest paragraphs: who uses the system each day, what slows them down or causes errors today, and what a noticeably better workflow looks like in 60–90 days. That gives an engineer everything needed to recommend whether to configure, integrate, or build.',
        ],
      },
    ],
    relatedServiceSlug: 'custom-software-development',
    relatedServiceName: 'Custom Software Development',
    relatedIndustrySlug: 'business-operations',
    relatedIndustryName: 'Business Operations',
  },
];

/**
 * Planned editorial backlog — displayed transparently as upcoming topics
 * rather than publishing thin placeholder URLs.
 */
export const EDITORIAL_BACKLOG: EditorialBacklogItem[] = [
  { number: 4, title: 'How ERP Systems Improve Business Workflows', category: 'Custom Software', angle: 'Connecting sales, inventory, approvals, and reporting without bloated enterprise suites.' },
  { number: 5, title: 'AI Solutions for Education and Training Institutes', category: 'AI & Automation', angle: 'Curriculum-grounded study tools, enquiry triage, and faculty review controls.' },
  { number: 6, title: 'Engineering Software and Workflow Automation', category: 'Custom Software', angle: 'RFQ revision control, inspection logs, and defensive attachment handling for SMEs.' },
  { number: 7, title: 'Building Secure Business Applications', category: 'Architecture & Security', angle: 'Practical RLS, auth role separation, CSP headers, and webhook signature verification.' },
  { number: 8, title: 'How to Plan a Software Development Project', category: 'Custom Software', angle: 'Scoping milestones, defining acceptance criteria, and avoiding vague requirements.' },
  { number: 9, title: 'Factors That Affect Software Development Costs', category: 'Custom Software', angle: 'What drives real engineering effort: integrations, roles, data migration, and QA.' },
  { number: 10, title: 'Integrating AI Into Existing Business Systems', category: 'AI & Automation', angle: 'Wrapping LLM APIs safely around existing databases, CRMs, and support queues.' },
  { number: 11, title: 'How Small Businesses Can Adopt AI', category: 'AI & Automation', angle: 'Low-risk starting points, token budgets, privacy checks, and human oversight.' },
  { number: 12, title: 'Cloud vs Desktop Business Software', category: 'Architecture & Security', angle: 'Trade-offs across offline access, multi-device teams, backups, and deployment speed.' },
];
