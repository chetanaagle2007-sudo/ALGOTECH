/**
 * Lightweight route slug metadata kept separate from full content modules so
 * route registration, analytics allowlists, and shared layout never pull full
 * marketing datasets into the initial bundle. Verified by tests/routeSlugs.test.ts.
 */
export const SERVICE_SLUGS = [
  'website-development',
  'web-application-development',
  'mobile-application-development',
  'custom-software-development',
  'ai-automation',
  'ecommerce-development',
  'ui-ux-design',
  'cloud-database-solutions',
  'software-maintenance-support',
] as const;

export const PRODUCT_SLUGS = [
  'ai-business-management-software',
  'notsopedia',
  'pdf-malware-analysis-toolkit',
] as const;

export const INDUSTRY_SLUGS = [
  'education-and-training',
  'engineering-and-manufacturing',
  'retail-and-ecommerce',
  'professional-services',
  'business-operations',
] as const;

export const ARTICLE_SLUGS = [
  'ai-automate-business-operations',
  'custom-crm-vs-ready-made-crm',
  'when-a-business-needs-custom-software',
] as const;

export const FOOTER_CAPABILITY_LINKS = [
  { id: 'website-development', slug: 'website-development', name: 'Website Development' },
  { id: 'web-application-development', slug: 'web-application-development', name: 'Web Application Development' },
  { id: 'mobile-application-development', slug: 'mobile-application-development', name: 'Mobile Application Development' },
  { id: 'custom-software-development', slug: 'custom-software-development', name: 'Custom Software Development' },
  { id: 'ai-automation', slug: 'ai-automation', name: 'AI & Automation' },
  { id: 'ecommerce-development', slug: 'ecommerce-development', name: 'E-commerce Development' },
] as const;
