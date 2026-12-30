export interface IndustryFaq {
  question: string;
  answer: string;
}

export interface IndustrySolution {
  slug: string;
  name: string;
  shortTitle: string;
  eyebrow: string;
  metaDescription: string;
  summary: string;
  deliveryStatusLabel: string;
  problems: string[];
  proposedSolutions: string[];
  modules: string[];
  automationOpportunities: string[];
  securityConsiderations: string[];
  integrations: string[];
  expectedBenefits: string[];
  relatedServiceSlugs: string[];
  quoteServiceParam: string;
  relatedProjectIds: string[];
  faqs: IndustryFaq[];
}

export interface RoadmapIndustry {
  name: string;
  focus: string;
  reason: string;
}

/**
 * Published industry solutions are strictly substantive, differentiated,
 * and clearly distinguish proposed architecture patterns from verified
 * independent engineering builds.
 */
export const PUBLISHED_INDUSTRIES: IndustrySolution[] = [
  {
    slug: 'education-and-training',
    name: 'Education & Training Software',
    shortTitle: 'Education & Training',
    eyebrow: 'Institutes, Academies & Learning Teams',
    metaDescription:
      'Custom student portals, notes hubs, batch management & AI-assisted study tools for coaching institutes and training academies.',
    summary:
      'Replace scattered PDF groups, manual enquiry registers, and spreadsheet fee tracking with structured learning portals, searchable resource libraries, and human-reviewed academic workflows.',
    deliveryStatusLabel: 'Independent build reference: Notsopedia · Proposed institute modules clearly labeled',
    problems: [
      'Study notes, assignments, and batch updates scattered across messaging apps and shared drives',
      'Repetitive front-desk enquiries, admission follow-ups, and batch scheduling managed in spreadsheets',
      'Limited mobile usability for students revising notes and tracking material on smartphones',
      'Manual fee reminders and attendance reconciliation across multiple batches or centres',
    ],
    proposedSolutions: [
      'Searchable multi-subject notes and resource hubs with subject/tag filtering (demonstrated in Notsopedia)',
      'Proposed admission enquiry & student CRM tracking leads from first message through batch enrolment',
      'Proposed role-isolated portals for administrators, instructors, and students with structured access control',
      'Proposed AI-assisted Q&A or revision tools grounded strictly in approved curriculum documents',
    ],
    modules: [
      'Subject-indexed notes & material library',
      'Enquiry, demo-class & admission pipeline',
      'Batch, schedule & attendance tracking',
      'Fee status & invoice record management',
      'Instructor/admin moderation dashboard',
      'Optional AI study assistant with access controls',
    ],
    automationOpportunities: [
      'Structured enquiry intake with instant acknowledgement templates (owner-approved dispatch)',
      'Automated classification of syllabus questions for instructor review before replying',
      'Document-to-deck or structured summary exports to cut faculty prep overhead',
      'Scheduled fee-due and batch-change notifications with clear audit logs',
    ],
    securityConsiderations: [
      'Strict separation between public marketing/guest previews and private student/admin records',
      'Row-level isolation ensuring students only see material authorized for their batch or account',
      'Validated document uploads and private object storage instead of public shared drive links',
      'No exposure of model API keys or privileged credentials in browser bundles',
    ],
    integrations: [
      'Email / transactional SMTP notifications (e.g., Brevo)',
      'Payment gateways (e.g., Razorpay with signed webhooks after test verification)',
      'Document storage & PDF/PowerPoint export pipelines',
      'Google OAuth or email/password authentication via Supabase Auth',
    ],
    expectedBenefits: [
      'Faster resource discovery for students across desktop and mobile devices',
      'Cleaner handoffs between counselling staff, faculty, and administration',
      'Reduced spreadsheet duplication and clearer visibility into pending follow-ups',
      'Full ownership of schema, workflow rules, and future feature roadmap',
    ],
    relatedServiceSlugs: ['web-application-development', 'ai-automation', 'website-development'],
    quoteServiceParam: 'Web Application',
    relatedProjectIds: ['notsopedia'],
    faqs: [
      {
        question: 'Do you already have a live education build we can inspect?',
        answer:
          'Yes. Notsopedia is a live independent engineering project showing a searchable multi-subject study hub, mobile layout, and AI Workspace architecture. Institute-specific ERP/CRM modules are custom-scoped.',
      },
      {
        question: 'Can smaller coaching institutes start with just a notes hub or enquiry portal?',
        answer:
          'Yes. Start with the single workflow causing the most friction—such as admissions tracking or a student notes portal—and expand incrementally once adopted.',
      },
      {
        question: 'Will AI features expose student data publicly?',
        answer:
          'No. Any AI-assisted workflow is scoped with backend API isolation, approved data boundaries, and human review gates before consequential updates.',
      },
    ],
  },
  {
    slug: 'engineering-and-manufacturing',
    name: 'Engineering & Manufacturing Software',
    shortTitle: 'Engineering & Manufacturing',
    eyebrow: 'MIDC Units, Precision Engineering & Technical SMEs',
    metaDescription:
      'Custom workflow software, vendor/RFQ portals, inspection triage tools & automation for engineering and manufacturing SMEs.',
    summary:
      'Purpose-built internal software for precision engineering workshops, fabrication units, and technical teams—replacing fragmented Excel sheets, manual RFQ tracking, and paper inspection checklists.',
    deliveryStatusLabel: 'Proposed architecture patterns · Static file-triage build reference: PDF Malware Analysis Toolkit',
    problems: [
      'Customer RFQs, drawings, revisions, and quotation versions buried in email threads',
      'Manual job-card status tracking between sales, shop floor, quality inspection, and dispatch',
      'Untrusted or malformed technical attachments reaching staff without structured pre-screening',
      'Delayed visibility into pending deliveries, rework counts, and vendor follow-ups',
    ],
    proposedSolutions: [
      'Proposed RFQ-to-quote tracking systems preserving revision history, tolerances, and approval dates',
      'Proposed lightweight production & inspection dashboards built around actual workshop stages',
      'Defensive static document intake and triage pipelines (approach demonstrated in PDF Malware Analysis Toolkit)',
      'Proposed supplier & PO communication portals isolating each vendor to their assigned items',
    ],
    modules: [
      'RFQ intake, versioning & quotation tracker',
      'Job-card & stage progress dashboard',
      'Quality inspection & defect log forms',
      'Safe document attachment & revision vault',
      'Vendor/customer status portal',
      'Structured CSV/JSON/PDF reporting exports',
    ],
    automationOpportunities: [
      'Structured parsing and indicator extraction from incoming specification sheets or PDFs',
      'Exception alerts when approvals, inspection sign-offs, or dispatch milestones stall',
      'Automated generation of clean quotation summaries and handover packets',
      'Scheduled operational rollups exported securely for management review',
    ],
    securityConsiderations: [
      'Private object storage with authorization checks on every drawing/file download',
      'Static inspection of untrusted attachments without executing embedded content',
      'Role-based access separating sales, engineers, QA inspectors, and external suppliers',
      'Immutable audit records for drawing approvals, revisions, and dispatch sign-offs',
    ],
    integrations: [
      'Existing accounting exports and CSV/Excel import pipelines',
      'Email alerts & structured webhook triggers',
      'REST APIs connecting shop-floor reporting tools or ERP software',
      'Python data processing and PDF/report generation services',
    ],
    expectedBenefits: [
      'Clearer visibility into open RFQs, revision approvals, and production bottlenecks',
      'Lower risk of teams working off outdated drawing versions or lost email threads',
      'Practical software tailored to shop-floor reality rather than bloated enterprise licensing',
      'Structured operational history that supports quality reviews and repeat orders',
    ],
    relatedServiceSlugs: ['custom-software-development', 'cloud-database-solutions', 'ai-automation'],
    quoteServiceParam: 'Custom Software',
    relatedProjectIds: ['pdf-malware-analysis'],
    faqs: [
      {
        question: 'Can this integrate with spreadsheets or accounting tools we already use?',
        answer:
          'Yes. We commonly begin with structured CSV/Excel imports and exports so teams can transition smoothly without disrupting daily dispatch or billing.',
      },
      {
        question: 'Is this limited to Pune MIDC manufacturers?',
        answer:
          'No. ALGOTECH is based in Pune, Maharashtra, India—ideal for local industrial belts like Bhosari, Chakan, and Pimpri-Chinchwad—and delivers remotely across India and internationally.',
      },
      {
        question: 'Are the manufacturing modules already deployed at a named factory?',
        answer:
          'No. These are proposed custom-architecture patterns based on verified engineering capabilities (relational schema design, private document vaults, Python static analysis, and role-isolated portals).',
      },
    ],
  },
  {
    slug: 'retail-and-ecommerce',
    name: 'Retail & E-Commerce Solutions',
    shortTitle: 'Retail & E-Commerce',
    eyebrow: 'Storefronts, Multi-Branch Retail & B2B Ordering',
    metaDescription:
      'Fast custom storefronts, inventory/order workflows, catalog management & verified payment integration for retail and D2C brands.',
    summary:
      'Build fast, mobile-first storefronts and B2B ordering portals with server-verified pricing, clean catalog search, inventory coordination, and auditable payment reconciliation.',
    deliveryStatusLabel: 'Proposed architecture patterns · Payment reconciliation architecture engineered & unit-tested',
    problems: [
      'Slow, template-heavy storefronts that frustrate mobile shoppers and underperform in search',
      'Inventory, pricing, or order updates disconnected between physical counters and online channels',
      'Payment webhooks handled loosely without idempotency or minor-unit ledger accuracy',
      'Manual wholesale/repeat-order coordination handled via phone calls and scattered chats',
    ],
    proposedSolutions: [
      'Proposed SEO-ready custom storefront frontends engineered for speed and mobile conversion',
      'Proposed B2B wholesale ordering portals with account-specific pricing and approval flows',
      'Proposed server-verified checkout & webhook reconciliation pipelines (Razorpay HMAC patterns)',
      'Proposed unified order, invoice, refund, and dispatch status dashboards',
    ],
    modules: [
      'Fast searchable catalog & category filters',
      'Server-validated cart, tax & coupon engine',
      'Order lifecycle & dispatch status tracking',
      'Signed payment & refund reconciliation ledger',
      'Customer account order history & receipts',
      'Inventory adjustment & low-stock alerts',
    ],
    automationOpportunities: [
      'Automated order confirmation, dispatch, and invoice email outboxes',
      'Low-stock alerts routed to procurement staff before fast-moving SKUs run out',
      'Catalog attribute tagging and search enrichment reviewed by merchandising staff',
      'Automated reconciliation checks flagging mismatched gateway callbacks',
    ],
    securityConsiderations: [
      'Zero trust in browser-supplied prices, discounts, or payment-success flags',
      'Constant-time HMAC signature checks and replay-safe webhook deduplication',
      'Strict CSP and iframe isolation for third-party checkout scripts',
      'Separation between test-mode and live-mode payment credentials',
    ],
    integrations: [
      'Razorpay Checkout & signed webhooks (enabled only after merchant & test-mode verification)',
      'Transactional email providers (e.g., Brevo)',
      'CSV/spreadsheet catalog and stock sync pipelines',
      'Consent-based GA4 product & funnel analytics (zero PII)',
    ],
    expectedBenefits: [
      'Faster browsing and cleaner checkout experience on mobile networks',
      'Reduced reconciliation mismatches between orders, invoices, and settlements',
      'Clearer repeat-ordering experience for B2B buyers and wholesale distributors',
      'Flexible codebase free from restrictive per-plugin fee sprawl',
    ],
    relatedServiceSlugs: ['ecommerce-development', 'website-development', 'ui-ux-design'],
    quoteServiceParam: 'E-commerce',
    relatedProjectIds: [],
    faqs: [
      {
        question: 'Do you store customers’ card details on the website?',
        answer:
          'No. Sensitive card and UPI entry stays inside the payment gateway’s hosted checkout (such as Razorpay). Your application stores only verified payment references and order statuses.',
      },
      {
        question: 'Can we start with an online catalog and enquiry flow before live checkout?',
        answer:
          'Yes. Many retail and B2B businesses launch with a fast searchable catalog and quote request workflow first, enabling online checkout once merchant verification and test-mode reconciliation are complete.',
      },
    ],
  },
  {
    slug: 'professional-services',
    name: 'Professional Services & Consultancies',
    shortTitle: 'Professional Services',
    eyebrow: 'CA Firms, Legal, Architects, Agencies & Advisors',
    metaDescription:
      'Client portals, private document vaults, proposal approvals, intake automation & custom CRM software for service firms.',
    summary:
      'Give clients one clean, role-isolated workspace for onboarding, document requests, versioned proposals, milestone updates, and billing records—instead of endless email chains.',
    deliveryStatusLabel: 'Proposed client-specific architecture patterns · Core portal engineering patterns built & tested',
    problems: [
      'Client documents, drafts, and approvals scattered across email threads and messaging apps',
      'High administrative overhead chasing onboarding checklists and missing client records',
      'No clear single view of proposal versions, accepted scopes, deliverables, and balances',
      'Risk of accidentally sharing one client’s confidential files with another team or engagement',
    ],
    proposedSolutions: [
      'Proposed tenant-isolated client portals with verified email or OAuth sign-in',
      'Proposed private document workspaces with strict download authorization checks',
      'Proposed versioned proposal review, approval, rejection, and change-request workflows',
      'Proposed structured intake and CRM pipelines tracking enquiries to signed engagements',
    ],
    modules: [
      'Lead intake & consultation scheduling brief',
      'Client-isolated document upload & revision vault',
      'Versioned proposals & PDF export',
      'Deliverable milestones & threaded messaging',
      'Invoice ledger, payment status & receipts',
      'Audit trail of key client/admin actions',
    ],
    automationOpportunities: [
      'Intake form classification drafting recommended scope summaries for partner review',
      'Structured checklist reminders for missing onboarding documents',
      'One-click export of clean PDF proposals and engagement summaries',
      'Automated internal notifications when clients approve proposals or upload revisions',
    ],
    securityConsiderations: [
      'Forced row-level security preventing cross-client record visibility',
      'Private object storage with binary integrity checks and server-authorized downloads',
      'Server-authoritative role checks independent of browser metadata',
      'Privacy-conscious analytics excluded from all authenticated portal routes',
    ],
    integrations: [
      'Supabase Auth (email/password, password recovery, Google OAuth)',
      'Brevo transactional email with explicit pause/outbox safeguards',
      'Payment gateway checkout when legally and operationally enabled',
      'Structured CSV exports hardened against formula injection',
    ],
    expectedBenefits: [
      'More organized, trustworthy onboarding experience for high-value clients',
      'Less partner time spent hunting through old email attachments and chat logs',
      'Clearer audit trail of what was proposed, approved, delivered, and billed',
      'Stronger confidentiality posture across concurrent client accounts',
    ],
    relatedServiceSlugs: ['web-application-development', 'custom-software-development', 'ui-ux-design'],
    quoteServiceParam: 'Web Application',
    relatedProjectIds: [],
    faqs: [
      {
        question: 'Can different clients share the same portal safely?',
        answer:
          'Yes—when engineered with tenant isolation and forced PostgreSQL row-level security (RLS) so every query is scoped strictly to the authenticated client’s authorized records.',
      },
      {
        question: 'Do we need to replace our accounting software?',
        answer:
          'Not necessarily. The portal can manage client communication, documents, proposals, and operational invoices while exporting clean summaries for your accountant or existing ledger.',
      },
    ],
  },
  {
    slug: 'business-operations',
    name: 'Corporate & Business Operations Software',
    shortTitle: 'Business Operations',
    eyebrow: 'CRM, ERP, Internal Tools & Workflow Automation',
    metaDescription:
      'Custom CRM, ERP, internal dashboards, approval workflows & human-reviewed AI automation replacing manual spreadsheets.',
    summary:
      'Consolidate brittle spreadsheets, disconnected SaaS tools, and manual approvals into dependable internal software designed around how your team actually operates.',
    deliveryStatusLabel: 'Proposed architecture patterns tailored to your operational workflows',
    problems: [
      'Core operational data duplicated across spreadsheets with conflicting versions of truth',
      'Manual handoffs between sales, operations, finance, and management slowing turnaround',
      'Rigid off-the-shelf SaaS subscriptions forcing expensive workarounds or unused seats',
      'Lack of auditability on who approved requests, changed records, or resolved exceptions',
    ],
    proposedSolutions: [
      'Proposed custom CRM and lead-to-delivery pipelines matched to real internal stages',
      'Proposed modular ERP / operations dashboards covering approvals, tasks, and reporting',
      'Proposed API integration layers connecting existing tools with retry and exception queues',
      'Proposed AI-assisted classification and drafting gated behind named human approvals',
    ],
    modules: [
      'Custom CRM & enquiry pipeline stages',
      'Multi-step approval & exception queues',
      'Staff assignment & task/milestone boards',
      'Cross-tool API & webhook sync workers',
      'Operational reporting & hardened CSV exports',
      'Role permissions & immutable audit logs',
    ],
    automationOpportunities: [
      'Automatic normalization and routing of inbound enquiries from web forms and email',
      'Document field extraction into review queues instead of manual re-typing',
      'Exception digests highlighting stalled approvals, failed syncs, or overdue actions',
      'Server-side LLM-assisted summaries with strict token budgets and fallback paths',
    ],
    securityConsiderations: [
      'Least-privilege RBAC and row-level database policies per department or role',
      'Backend-only secret storage for API integrations and model providers',
      'Input validation, rate limiting, and explicit approval gates for consequential actions',
      'Versioned SQL migrations, encrypted backups, and tested recovery procedures',
    ],
    integrations: [
      'REST APIs, signed webhooks, and scheduled sync jobs',
      'PostgreSQL / Supabase relational databases',
      'Email / notification services with explicit retry/outbox controls',
      'Analytics dashboards and clean spreadsheet import/export',
    ],
    expectedBenefits: [
      'One reliable operational source of truth replacing fragile manual spreadsheets',
      'Faster, traceable internal approvals and fewer dropped customer follow-ups',
      'Predictable software ownership without locking core processes into rigid SaaS tiers',
      'Clear foundation for gradual AI adoption once data workflows are structured',
    ],
    relatedServiceSlugs: ['custom-software-development', 'ai-automation', 'cloud-database-solutions'],
    quoteServiceParam: 'Custom Software',
    relatedProjectIds: [],
    faqs: [
      {
        question: 'Should we build custom software or keep using off-the-shelf SaaS?',
        answer:
          'When standard SaaS covers 80%+ of your workflow affordably, keep it and integrate via APIs. Build custom when workarounds, rigid data models, or manual handoffs create recurring operational drag.',
      },
      {
        question: 'How do you prevent AI automation from making costly errors?',
        answer:
          'Every high-impact action stays behind human review gates, deterministic validation, and clear audit logs—never blindly letting an unverified model overwrite core business records.',
      },
    ],
  },
];

/**
 * Planned industries kept intentionally on the roadmap until substantive,
 * differentiated content and real discovery evidence warrant dedicated pages.
 */
export const ROADMAP_INDUSTRIES: RoadmapIndustry[] = [
  {
    name: 'Startups & SaaS Businesses',
    focus: 'MVP-to-production multi-tenant web platforms, onboarding, billing & CI/CD',
    reason: 'Covered today via /solutions (SaaS blueprint) and /services/web-application-development; dedicated industry page planned after initial commercial case studies.',
  },
  {
    name: 'Logistics & Operations',
    focus: 'Shipment tracking portals, dispatch coordination & exception workflows',
    reason: 'Roadmap — awaiting domain discovery or pilot scope before publishing a dedicated page.',
  },
  {
    name: 'Finance & Accounting Workflows',
    focus: 'Reconciliation dashboards, audit-safe ledgers & approval workflows',
    reason: 'Core ledger patterns covered under /solutions; dedicated page deferred pending compliance-specific scope.',
  },
  {
    name: 'Real Estate',
    focus: 'Lead pipelines, property catalogs, booking workflows & document tracking',
    reason: 'Roadmap — awaiting verified real-estate workflow requirements.',
  },
  {
    name: 'Hospitality',
    focus: 'Booking enquiry portals, guest communication & operations scheduling',
    reason: 'Roadmap — planned after priority B2B & SME verticals.',
  },
  {
    name: 'Research Organizations',
    focus: 'Structured dataset libraries, review queues & reproducible analysis tooling',
    reason: 'Related patterns visible in Notsopedia and PDF Malware Analysis Toolkit; dedicated vertical page planned.',
  },
  {
    name: 'Healthcare Administration',
    focus: 'Non-clinical appointment scheduling, intake forms & admin workflows',
    reason: 'Deferred carefully — clinical/regulated health data demands specialized compliance review and legal sign-off.',
  },
];
