export interface ServiceItem {
  id: string;
  slug: string;
  name: string;
  group: 'Build' | 'Automate' | 'Design & Scale';
  quoteOptionValue: string;
  iconName:
    | 'Globe'
    | 'LayoutDashboard'
    | 'Smartphone'
    | 'Code2'
    | 'Bot'
    | 'ShoppingBag'
    | 'PenTool'
    | 'Database'
    | 'Wrench';
  shortSummary: string;
  description: string;
  offerings: string[];
  benefits: string[];
  useCases: string[];
  deliveryStages: string[];
  scopeBoundaries: string[];
  supportAssumptions: string;
  relatedProjectIds?: string[];
}

export const SERVICE_GROUPS = ['All', 'Build', 'Automate', 'Design & Scale'] as const;
export type ServiceGroupFilter = (typeof SERVICE_GROUPS)[number];

export const SERVICES: ServiceItem[] = [
  {
    id: 'website-development',
    slug: 'website-development',
    name: 'Website Development',
    group: 'Build',
    quoteOptionValue: 'Website Development',
    iconName: 'Globe',
    shortSummary:
      'High-speed, responsive, SEO-ready business and corporate websites engineered for clarity and conversion.',
    description:
      'We build custom websites from the ground up with clean semantic architecture, fast page loads, mobile-first layouts, and clear conversion paths tailored to your brand.',
    offerings: ['Business websites', 'Corporate websites', 'Landing pages', 'Portfolio websites'],
    benefits: [
      'Fast loading speeds and clean Core Web Vitals architecture',
      'Consistent experience across mobile, tablet, and desktop screens',
      'Structured SEO metadata, semantic HTML, and accessible navigation',
    ],
    useCases: [
      'Companies establishing a credible global digital presence',
      'Product launches requiring focused, high-clarity landing pages',
      'Service businesses replacing slow or outdated templates',
    ],
    deliveryStages: ['Content & route discovery', 'Responsive UI & component build', 'SEO, prerender & QA checks', 'Deployment & handover'],
    scopeBoundaries: [
      'Third-party copywriting, photography licensing, and paid domain/hosting fees are scoped separately.',
      'Custom CMS or portal backends are quoted as Web Application work.',
    ],
    supportAssumptions: 'Includes post-handover defect window and deployment notes agreed in the proposal; ongoing updates use a separate support scope.',
  },
  {
    id: 'web-application-development',
    slug: 'web-application-development',
    name: 'Web Application Development',
    group: 'Build',
    quoteOptionValue: 'Web Application',
    iconName: 'LayoutDashboard',
    shortSummary:
      'Interactive SaaS platforms, operational dashboards, and role-based management systems built to scale.',
    description:
      'We design and engineer browser-based software systems with clean state management, secure authentication, real-time data workflows, and maintainable TypeScript codebases.',
    offerings: ['SaaS platforms', 'Business dashboards', 'Management systems', 'Custom web applications'],
    benefits: [
      'Modular frontend and API architecture that grows with user demand',
      'Role-based access control and validated data flows',
      'Intuitive data visualization and workflow ergonomics for daily teams',
    ],
    useCases: [
      'Startups launching multi-tenant SaaS products',
      'Operations teams centralizing spreadsheets into live dashboards',
      'Education, healthcare, or logistics portals requiring structured workflows',
    ],
    deliveryStages: ['Data model & role matrix', 'Iterative API & portal milestones', 'Security & cross-tenant QA', 'Staged launch & handover'],
    scopeBoundaries: [
      'External SaaS subscriptions, SMS/email quotas, and cloud overages remain billed to the client account.',
      'Native iOS/Android binaries are scoped separately under Mobile Application Development.',
    ],
    supportAssumptions: 'Delivered with source repository, schema migrations, and environment setup guide. Ongoing feature work follows agreed change control.',
    relatedProjectIds: ['notsopedia'],
  },
  {
    id: 'mobile-application-development',
    slug: 'mobile-application-development',
    name: 'Mobile Application Development',
    group: 'Build',
    quoteOptionValue: 'Mobile Application',
    iconName: 'Smartphone',
    shortSummary:
      'Responsive Android, iOS, and cross-platform mobile applications engineered for smooth everyday use.',
    description:
      'Using React Native and Flutter, we deliver mobile experiences that integrate cleanly with your backend APIs, offline storage, and notification workflows.',
    offerings: ['Android applications', 'iOS applications', 'Cross-platform applications'],
    benefits: [
      'Shared cross-platform foundations that reduce duplicated engineering effort',
      'Touch-first interfaces tested across varied screen sizes',
      'Reliable API synchronization and secure local state handling',
    ],
    useCases: [
      'Customer-facing companion apps for web platforms',
      'Field-service, delivery, and internal workforce mobility tools',
      'Cross-platform MVPs validating mobile user adoption',
    ],
    deliveryStages: ['Platform & API contract plan', 'Interactive UI & offline flows', 'Device testing & store prep', 'Release handover'],
    scopeBoundaries: [
      'Apple Developer and Google Play publisher accounts, review timelines, and hardware-only features are client-owned and scoped explicitly.',
      'New backend APIs required by the app are itemized in the proposal.',
    ],
    supportAssumptions: 'OS upgrades, store policy renewals, and ongoing crash triage are handled via an agreed maintenance plan.',
  },
  {
    id: 'custom-software-development',
    slug: 'custom-software-development',
    name: 'Custom Software Development',
    group: 'Automate',
    quoteOptionValue: 'Custom Software',
    iconName: 'Code2',
    shortSummary:
      'Tailored business software, internal tools, and workflow systems designed around your exact processes.',
    description:
      'When off-the-shelf tools force awkward workarounds, we architect bespoke software—including CRM, ERP, desktop, and internal operations systems—that aligns with your business rules, approvals, reporting, and security requirements.',
    offerings: [
      'Desktop & business software',
      'CRM, ERP & internal management systems',
      'API & workflow applications',
      'Enterprise solutions',
    ],
    benefits: [
      'Eliminates manual handoffs and fragmented spreadsheet processes',
      'Full ownership of architecture, data schema, and feature roadmap',
      'Designed for maintainability, auditability, and long-term evolution',
    ],
    useCases: [
      'Custom inventory, billing, or approval management platforms',
      'Internal operations portals connecting multiple departments',
      'Replacing brittle legacy scripts with structured web or CLI services',
    ],
    deliveryStages: ['Process & entity discovery', 'Architecture & security review', 'Core build & exception handling', 'Pilot, docs & handover'],
    scopeBoundaries: [
      'Legal compliance certification, data migration cleansing, and third-party vendor licenses require separate sign-off.',
      'Consequential automated actions can enforce named human approval before committing changes.',
    ],
    supportAssumptions: 'Handover covers architecture notes, test scripts, and operational recovery procedures agreed during proposal acceptance.',
    relatedProjectIds: ['pdf-malware-analysis'],
  },
  {
    id: 'ai-automation',
    slug: 'ai-automation',
    name: 'AI & Automation',
    group: 'Automate',
    quoteOptionValue: 'AI & Automation',
    iconName: 'Bot',
    shortSummary:
      'Practical AI-assisted features, workflow automation, and API integrations with human review controls.',
    description:
      'We scope and build custom AI-assisted software and backend process automation around one concrete workflow at a time—defining permitted data, API integrations, exception reporting, and human approval before consequential actions.',
    offerings: [
      'AI-assisted request classification',
      'Document field extraction',
      'Workflow & API automation',
      'Human-approval review gates',
    ],
    benefits: [
      'Reduces repetitive manual movement of information between CRM, DB, and ops tools',
      'Server-side credential protection, rate controls, and deterministic fallback paths',
      'Operational visibility across completed work, exceptions, and items awaiting approval',
    ],
    useCases: [
      'Classifying incoming requests and drafting next actions for human approval',
      'Extracting structured fields from operational documents with review queues',
      'Interactive study, knowledge-base, or support assistants tied to approved data',
    ],
    deliveryStages: ['Workflow & approver discovery', 'Sandbox API integration', 'Pilot & exception testing', 'Operational handover'],
    scopeBoundaries: [
      'Model API usage, token budgets, data-retention approvals, and third-party access permissions are defined before implementation.',
      'We do not guarantee zero model error; consequential record updates stay behind explicit human review where scoped.',
    ],
    supportAssumptions: 'Includes runbook for pausing jobs, inspecting exceptions, and rotating keys. Prompt/model tuning post-launch is scoped separately.',
    relatedProjectIds: ['notsopedia'],
  },
  {
    id: 'ecommerce-development',
    slug: 'ecommerce-development',
    name: 'E-commerce Development',
    group: 'Build',
    quoteOptionValue: 'E-commerce',
    iconName: 'ShoppingBag',
    shortSummary:
      'Clean online storefronts, catalog management, checkout flows, and secure payment gateway integrations.',
    description:
      'We engineer fast, trustworthy online shopping experiences with structured product catalogs, cart and order state reliability, and clean administrative controls.',
    offerings: ['Online stores', 'Product management', 'Shopping experiences', 'Payment integration'],
    benefits: [
      'Mobile-optimized browsing and frictionless checkout flows',
      'Clear product filtering, inventory tracking, and order management',
      'Secure payment provider integration without storing sensitive card data',
    ],
    useCases: [
      'Direct-to-consumer brands needing custom storefront performance',
      'B2B wholesale ordering portals with structured catalog rules',
      'Digital product and subscription checkout implementations',
    ],
    deliveryStages: ['Catalog & tax rules review', 'Storefront & cart build', 'Test-mode payment verification', 'Launch & reconciliation guide'],
    scopeBoundaries: [
      'Merchant KYC, settlement accounts, GST/tax advisory, and payment gateway transaction fees are owned by the business.',
      'Live checkout is enabled only after test-mode webhook, capture, and refund reconciliation pass.',
    ],
    supportAssumptions: 'Delivered with webhook verification docs and reconciliation runbook; seasonal campaigns and catalog uploads are client-managed or separately scoped.',
  },
  {
    id: 'ui-ux-design',
    slug: 'ui-ux-design',
    name: 'UI/UX Design',
    group: 'Design & Scale',
    quoteOptionValue: 'UI/UX Design',
    iconName: 'PenTool',
    shortSummary:
      'Research-informed user flows, wireframes, interactive prototypes, and accessible interface systems.',
    description:
      'Good software starts with clear thinking. We map user journeys, structure information hierarchy, and craft reusable component systems that balance visual polish with accessibility.',
    offerings: ['User research', 'Wireframes', 'Prototypes', 'Interface design'],
    benefits: [
      'Validates product structure before heavy engineering investment',
      'Consistent design tokens, typography scales, and reusable UI components',
      'WCAG-conscious contrast, readable spacing, and keyboard-friendly layouts',
    ],
    useCases: [
      'Early-stage product teams turning raw ideas into clickable prototypes',
      'Existing applications needing clearer navigation and usability upgrades',
      'Teams establishing a unified component design system',
    ],
    deliveryStages: ['Journey & constraint audit', 'Information architecture & wireframes', 'Design system & tokens', 'Developer-ready specs'],
    scopeBoundaries: [
      'Trademark registration, custom illustration sets, and paid font licenses are excluded unless explicitly quoted.',
      'Production frontend coding is delivered under Website or Web Application scopes.',
    ],
    supportAssumptions: 'Includes token definitions and component states (default, hover, focus, empty, error) ready for direct implementation.',
  },
  {
    id: 'cloud-database-solutions',
    slug: 'cloud-database-solutions',
    name: 'Cloud & Database Solutions',
    group: 'Design & Scale',
    quoteOptionValue: 'Cloud Solutions',
    iconName: 'Database',
    shortSummary:
      'Resilient database schemas, backend APIs, cloud deployment setups, and structured data management.',
    description:
      'We design relational and document data models, RESTful backend services, and containerized cloud environments focused on security, predictable performance, and clean backups.',
    offerings: ['Database architecture', 'Cloud & API integration', 'Analytics dashboards', 'Security-conscious backends'],
    benefits: [
      'Normalized schemas, proper indexing, and row-level access discipline',
      'Environment-isolated deployments with CI/CD pipelines',
      'Clean API contracts connecting web, mobile, and third-party tools',
    ],
    useCases: [
      'Applications migrating from flat files to PostgreSQL or Supabase',
      'Multi-service backends requiring Dockerized deployment consistency',
      'Data-heavy dashboards needing optimized queries and caching',
    ],
    deliveryStages: ['Schema & RLS design', 'Migration & backup scripts', 'Environment isolation & CI', 'Load check & runbook'],
    scopeBoundaries: [
      'Cloud hosting bills, reserved capacity, and 24/7 on-call SLA coverage require dedicated commercial agreement.',
      'Hosted schema mutations always follow reviewed backups and explicit approval.',
    ],
    supportAssumptions: 'Includes reproducible migration files, least-privilege grant review, and backup/rollback checklist.',
  },
  {
    id: 'software-maintenance-support',
    slug: 'software-maintenance-support',
    name: 'Software Maintenance & Support',
    group: 'Design & Scale',
    quoteOptionValue: 'Other',
    iconName: 'Wrench',
    shortSummary:
      'Ongoing bug resolution, performance tuning, dependency updates, and dependable technical support.',
    description:
      'Software stays valuable when it is actively maintained. We audit existing codebases, resolve bottlenecks, apply security updates, and keep production systems dependable.',
    offerings: ['Bug fixing', 'Performance optimization', 'Updates', 'Technical support'],
    benefits: [
      'Reduces downtime and technical debt through systematic fixes',
      'Keeps frameworks, packages, and security headers up to date',
      'Improves load times, responsiveness, and overall reliability',
    ],
    useCases: [
      'Growing applications experiencing slow queries or frontend regressions',
      'Teams needing reliable engineering support after an initial launch',
      'Codebase stabilization, TypeScript hardening, and QA coverage',
    ],
    deliveryStages: ['Baseline audit & backlog', 'Targeted fixes & tests', 'Regression verification', 'Release notes & review'],
    scopeBoundaries: [
      'Major architectural rewrites and new product modules are quoted separately from maintenance retainers.',
      'Support response windows are agreed explicitly in the proposal—no unstated 24/7 guarantee.',
    ],
    supportAssumptions: 'Tracked against reproducible issue records, automated test coverage, and staged preview verification before production release.',
  },
];
