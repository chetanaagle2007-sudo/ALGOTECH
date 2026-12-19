export interface NavItem {
  label: string;
  to: string;
}

export const SITE_CONFIG = {
  brandName: 'ALGOTECH',
  businessName: 'ALGOTECH Technologies',
  tagline: 'Turning Ideas Into Intelligent Software.',
  positioning:
    'ALGOTECH is an independent software development agency based in Pune, Maharashtra, India.',
  mission:
    'To transform ideas into reliable digital products through thoughtful engineering and innovative technology.',
  vision:
    'To become a trusted technology partner for businesses building the future.',
  siteUrl: 'https://algotech-website.pages.dev',
  publicEmail: 'chetanaagle2007@gmail.com',
  socialLinks: [] as { label: string; url: string }[],
  brandNotice:
    'ALGOTECH Technologies is an independent software development business founded and owned by Chetan Aagle in Pune, Maharashtra, India.',
  navItems: [
    { label: 'Home', to: '/' },
    { label: 'About Us', to: '/about' },
    { label: 'Services', to: '/services' },
    { label: 'Projects', to: '/projects' },
    { label: 'Our Technology', to: '/technology' },
    { label: 'Contact', to: '/contact' },
  ] satisfies NavItem[],
  legalItems: [
    { label: 'Privacy Policy', to: '/privacy-policy' },
    { label: 'Terms & Conditions', to: '/terms' },
    { label: 'Cancellation & Refunds', to: '/refund-policy' },
    { label: 'Digital Delivery', to: '/delivery-policy' },
  ] satisfies NavItem[],
} as const;
