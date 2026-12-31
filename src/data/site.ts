export interface NavItem {
  label: string;
  to: string;
}

export const SITE_CONFIG = {
  brandName: 'ALGOTECH',
  businessName: 'ALGOTECH Technologies',
  tagline: 'Engineering Intelligent Software for Real-World Business Challenges.',
  positioning:
    'ALGOTECH Technologies is an independent, founder-led software engineering business in Pune, Maharashtra, India, building custom software, AI automation, web, mobile, desktop, cloud, and business management systems around real operational requirements.',
  mission:
    'To transform ideas into reliable digital products through thoughtful engineering and innovative technology.',
  vision:
    'To become a trusted technology partner for businesses building the future.',
  siteUrl: (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/+$/, '') || 'https://algotech-website.pages.dev',
  publicEmail: import.meta.env.VITE_PUBLIC_CONTACT_EMAIL_APPROVED === 'true'
    ? (import.meta.env.VITE_PUBLIC_CONTACT_EMAIL as string | undefined)?.trim() || ''
    : import.meta.env.VITE_PUBLIC_CONTACT_EMAIL_APPROVED === 'false'
      ? ''
      : 'chetanaagle2007@gmail.com',
  socialLinks: [
    {
      label: 'GitHub',
      url: (import.meta.env.VITE_SOCIAL_GITHUB as string | undefined)?.trim() || '',
    },
    {
      label: 'LinkedIn',
      url: (import.meta.env.VITE_SOCIAL_LINKEDIN as string | undefined)?.trim() || '',
    },
    {
      label: 'X / Twitter',
      url: (import.meta.env.VITE_SOCIAL_X as string | undefined)?.trim() || '',
    },
  ].filter((item) => item.url.startsWith('https://') || item.url.startsWith('http://')),
  brandNotice:
    'ALGOTECH Technologies is an independent software development business founded and owned by Chetan Aagle in Pune, Maharashtra, India.',
  navItems: [
    { label: 'Home', to: '/' },
    { label: 'About', to: '/about' },
    { label: 'Services', to: '/services' },
    { label: 'Solutions', to: '/solutions' },
    { label: 'Products', to: '/products' },
    { label: 'Projects', to: '/projects' },
    { label: 'Technology', to: '/technology' },
    { label: 'Contact', to: '/contact' },
  ] satisfies NavItem[],
  legalItems: [
    { label: 'Privacy Policy', to: '/privacy-policy' },
    { label: 'Terms & Conditions', to: '/terms' },
    { label: 'Cancellation & Refunds', to: '/refund-policy' },
    { label: 'Digital Delivery', to: '/delivery-policy' },
  ] satisfies NavItem[],
} as const;
