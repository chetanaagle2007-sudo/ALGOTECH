export const SOLUTION_CATEGORIES = [
  'All',
  'Business Systems',
  'AI & Automation',
  'Cloud & Security',
  'Product & Web',
] as const;

export type SolutionCategory = (typeof SOLUTION_CATEGORIES)[number];

export interface SolutionBlueprint {
  id: string;
  category: Exclude<SolutionCategory, 'All'>;
  title: string;
  eyebrow: string;
  problem: string;
  architecturePattern: string;
  capabilities: string[];
  securityNotes: string[];
  relatedServiceSlug: string;
  relatedServiceName: string;
  quoteServiceParam: string;
  iconName:
    | 'Layers'
    | 'Bot'
    | 'Building2'
    | 'Receipt'
    | 'ShoppingBag'
    | 'ShieldAlert'
    | 'GraduationCap'
    | 'CloudCog';
}

/**
 * Capability blueprints describing custom software systems ALGOTECH Technologies
 * can scope and engineer to client requirements. These are architecture patterns,
 * not claims of third-party client deployments.
 */
export const SOLUTION_BLUEPRINTS: SolutionBlueprint[] = [
  {
    id: 'saas-portals',
    category: 'Product & Web',
    title: 'SaaS & Multi-Tenant Client Portals',
    eyebrow: 'Role-isolated product platforms',
    problem:
      'Teams sharing spreadsheets, email threads, and manual file links lose visibility into approvals, deliverables, and tenant boundaries.',
    architecturePattern:
      'Typed React/TypeScript web client backed by authenticated API endpoints, PostgreSQL row-level isolation, and private object storage.',
    capabilities: [
      'Self-service client onboarding with verified email & OAuth',
      'Tenant-scoped workspaces, milestones, and threaded messages',
      'Versioned proposal approval flows and downloadable PDFs',
      'Administrative dashboards with audit-safe operational metrics',
    ],
    securityNotes: [
      'Server-authoritative role checks independent of browser metadata',
      'Forced row-level security preventing cross-tenant record reads',
    ],
    relatedServiceSlug: 'web-application-development',
    relatedServiceName: 'Web Application Development',
    quoteServiceParam: 'Web Application',
    iconName: 'Layers',
  },
  {
    id: 'ai-automation',
    category: 'AI & Automation',
    title: 'AI-Assisted Workflows & Business Automation',
    eyebrow: 'Human-reviewed intelligent pipelines',
    problem:
      'Repetitive triage, document extraction, classification, and cross-tool data entry consume founder and operations hours while introducing errors.',
    architecturePattern:
      'Signed webhook ingestion, server-side model API orchestration, structured JSON validation, human approval queues, and idempotent outbox sync.',
    capabilities: [
      'Intake classification and structured brief extraction',
      'Automated cross-app synchronization via REST & webhooks',
      'Exception queues with retry limits and audit history',
      'Budget-capped AI API usage with explicit fallback handling',
    ],
    securityNotes: [
      'Provider API keys kept strictly server-side with rate limits',
      'Consequential external actions gated behind human review',
    ],
    relatedServiceSlug: 'ai-automation',
    relatedServiceName: 'AI & Automation',
    quoteServiceParam: 'AI & Automation',
    iconName: 'Bot',
  },
  {
    id: 'enterprise-ops',
    category: 'Business Systems',
    title: 'Custom Enterprise & Operations Systems',
    eyebrow: 'Industry-specific internal software',
    problem:
      'Off-the-shelf tools rarely match specialized operational approvals, inventory constraints, reporting hierarchies, or multi-stage delivery workflows.',
    architecturePattern:
      'Domain-modeled relational schema, transactional RPC boundaries, role-based admin/operator interfaces, and export-safe reporting pipelines.',
    capabilities: [
      'CRM, lead intake, and multi-stage pipeline management',
      'Staff assignment, task dependencies, and milestone tracking',
      'CSV/PDF operational exports hardened against formula injection',
      'Immutable activity logs for regulated or high-trust workflows',
    ],
    securityNotes: [
      'Least-privilege permission matrices enforced in database policies',
      'Input length, MIME, and schema validation on every mutation',
    ],
    relatedServiceSlug: 'custom-software-development',
    relatedServiceName: 'Custom Software Development',
    quoteServiceParam: 'Custom Software',
    iconName: 'Building2',
  },
  {
    id: 'billing-reconciliation',
    category: 'Business Systems',
    title: 'Invoicing, Payment & Reconciliation Systems',
    eyebrow: 'Audit-safe financial workflows',
    problem:
      'Accepting online payments without server-verified signatures, idempotent webhooks, or minor-unit arithmetic causes ledger drift and duplicate charges.',
    architecturePattern:
      'Minor-unit PostgreSQL ledger, atomic order reservations, constant-time HMAC webhook verification, replay deduplication, and immutable event logs.',
    capabilities: [
      'Server-calculated totals, taxes, and invoice balances',
      'Razorpay Checkout and signed webhook reconciliation',
      'Partial/full refund state tracking and receipt PDF generation',
      'Strict isolation between test-mode and live-mode credentials',
    ],
    securityNotes: [
      'Zero trust in browser-supplied prices or payment-success flags',
      'Replay-safe SHA-256 event keys and fail-closed reconciliation RPCs',
    ],
    relatedServiceSlug: 'custom-software-development',
    relatedServiceName: 'Custom Software Development',
    quoteServiceParam: 'Custom Software',
    iconName: 'Receipt',
  },
  {
    id: 'ecommerce-systems',
    category: 'Product & Web',
    title: 'E-Commerce, Catalog & Order Platforms',
    eyebrow: 'Conversion-focused digital commerce',
    problem:
      'Slow storefronts, rigid checkout templates, and disconnected order tracking erode customer trust and inflate maintenance effort.',
    architecturePattern:
      'Prerendered SEO-ready catalog frontend paired with typed cart/order APIs, verified payment capture, and transactional email outboxes.',
    capabilities: [
      'Fast mobile-first product discovery and search UX',
      'Server-validated inventory, pricing, and coupon calculation',
      'Payment capture, order lifecycle tracking, and invoices',
      'Customer account order history and notification preferences',
    ],
    securityNotes: [
      'Strict CSP and payment-frame isolation for checkout scripts',
      'HMAC rate-limited forms preventing automated checkout abuse',
    ],
    relatedServiceSlug: 'ecommerce-development',
    relatedServiceName: 'E-Commerce Development',
    quoteServiceParam: 'E-Commerce',
    iconName: 'ShoppingBag',
  },
  {
    id: 'security-analysis',
    category: 'Cloud & Security',
    title: 'Security Tooling & Static Analysis Pipelines',
    eyebrow: 'Deterministic defensive engineering',
    problem:
      'Teams processing untrusted documents, uploads, or third-party payloads need structured inspection before files reach downstream staff or storage.',
    architecturePattern:
      'Bounded file-intake gates, deterministic Python/Node parsers, policy evaluation rules, and sanitized structured JSON/PDF report output.',
    capabilities: [
      'Strict size, MIME, and binary digest integrity verification',
      'Private bucket isolation with authorization re-check on download',
      'Static structural parsing and suspicious-indicator triage',
      'Traceable rule findings without unsafe code execution',
    ],
    securityNotes: [
      'Zero eval/dynamic execution of untrusted document contents',
      'Consistent XSS escaping and CR/LF header sanitization',
    ],
    relatedServiceSlug: 'custom-software-development',
    relatedServiceName: 'Custom Software Development',
    quoteServiceParam: 'Custom Software',
    iconName: 'ShieldAlert',
  },
  {
    id: 'education-knowledge',
    category: 'Product & Web',
    title: 'Education, Research & Knowledge Platforms',
    eyebrow: 'Structured content & learning systems',
    problem:
      'Learners and research teams struggle to organize multi-format resources, track progress, and retrieve verified material quickly on mobile devices.',
    architecturePattern:
      'Accessible responsive frontend with indexed full-text discovery, moderated contribution flows, and bandwidth-conscious static delivery.',
    capabilities: [
      'Structured resource libraries with tagging and fast search',
      'Role-scoped contributor, moderator, and learner views',
      'Mobile-first reading layouts with dark/light theme support',
      'SEO-ready prerendered landing and resource index pages',
    ],
    securityNotes: [
      'Authenticated upload checks and moderated publication states',
      'Privacy-conscious data collection and clear policy disclosures',
    ],
    relatedServiceSlug: 'web-application-development',
    relatedServiceName: 'Web Application Development',
    quoteServiceParam: 'Web Application',
    iconName: 'GraduationCap',
  },
  {
    id: 'cloud-api-modernization',
    category: 'Cloud & Security',
    title: 'Cloud Architecture, APIs & Modernization',
    eyebrow: 'Resilient deployment & DR foundations',
    problem:
      'Legacy apps with brittle manual deployments, missing security headers, and untested backups create downtime and scaling bottlenecks.',
    architecturePattern:
      'Environment-isolated CI/CD pipelines, edge security headers, versioned SQL migrations, encrypted off-device backups, and documented rollback anchors.',
    capabilities: [
      'REST/webhook API integration across existing business tools',
      'PostgreSQL schema normalization, indexing, and RLS hardening',
      'CSP, HSTS, rate limiting, and Preview/Production isolation',
      'Encrypted database backup scripts and isolated restore drills',
    ],
    securityNotes: [
      'No privileged secrets committed to Git or browser bundles',
      'Fail-closed behavior on missing credentials or upstream outages',
    ],
    relatedServiceSlug: 'cloud-database-solutions',
    relatedServiceName: 'Cloud & Database Solutions',
    quoteServiceParam: 'Cloud Solutions',
    iconName: 'CloudCog',
  },
];
