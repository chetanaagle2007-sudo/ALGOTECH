export interface ServiceItem {
  id: string;
  slug: string;
  name: string;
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
}

export const SERVICES: ServiceItem[] = [
  {
    id: 'website-development',
    slug: 'website-development',
    name: 'Website Development',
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
  },
  {
    id: 'web-application-development',
    slug: 'web-application-development',
    name: 'Web Application Development',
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
  },
  {
    id: 'mobile-application-development',
    slug: 'mobile-application-development',
    name: 'Mobile Application Development',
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
  },
  {
    id: 'custom-software-development',
    slug: 'custom-software-development',
    name: 'Custom Software Development',
    quoteOptionValue: 'Custom Software',
    iconName: 'Code2',
    shortSummary:
      'Tailored business software, internal tools, and workflow systems designed around your exact processes.',
    description:
      'When off-the-shelf tools force awkward workarounds, we architect bespoke software that aligns with your business rules, approvals, reporting, and security requirements.',
    offerings: [
      'Business software',
      'Internal management systems',
      'Workflow applications',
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
      'Replacing brittle legacy scripts with structured web or desktop services',
    ],
  },
  {
    id: 'ai-automation',
    slug: 'ai-automation',
    name: 'AI & Automation',
    quoteOptionValue: 'AI & Automation',
    iconName: 'Bot',
    shortSummary:
      'Practical AI-powered features, intelligent assistants, and API-driven workflow automation with reliable fallbacks.',
    description:
      'We integrate large language models, structured data pipelines, and automated triggers directly into real business applications—with clear guardrails, cost controls, and deterministic fallbacks.',
    offerings: [
      'AI-powered applications',
      'Intelligent assistants',
      'Workflow automation',
      'API integrations',
    ],
    benefits: [
      'Automates repetitive triage, summarization, and data routing tasks',
      'Server-side API key protection and predictable fallback behavior',
      'Practical integration with existing databases and business APIs',
    ],
    useCases: [
      'Interactive study, knowledge-base, or customer support assistants',
      'Automated document parsing, classification, and reporting pipelines',
      'Connecting CRM, form, notification, and backend services via APIs',
    ],
  },
  {
    id: 'ecommerce-development',
    slug: 'ecommerce-development',
    name: 'E-commerce Development',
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
  },
  {
    id: 'ui-ux-design',
    slug: 'ui-ux-design',
    name: 'UI/UX Design',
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
  },
  {
    id: 'cloud-database-solutions',
    slug: 'cloud-database-solutions',
    name: 'Cloud & Database Solutions',
    quoteOptionValue: 'Cloud Solutions',
    iconName: 'Database',
    shortSummary:
      'Resilient database schemas, backend APIs, cloud deployment setups, and structured data management.',
    description:
      'We design relational and document data models, RESTful backend services, and containerized cloud environments focused on security, predictable performance, and clean backups.',
    offerings: ['Database architecture', 'Cloud integration', 'Backend systems', 'Data management'],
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
  },
  {
    id: 'software-maintenance-support',
    slug: 'software-maintenance-support',
    name: 'Software Maintenance & Support',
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
  },
];
