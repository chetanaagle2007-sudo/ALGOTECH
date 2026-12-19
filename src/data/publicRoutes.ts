import { lazy } from 'react';
import { SERVICES } from './services.ts';

export const PUBLIC_ORIGIN = 'https://algotech-website.pages.dev';

export const servicePath = (slug: string) => `/services/${slug}`;
const loadService = () => import('@/pages/ServiceDetailPage');

export const publicPages: Record<string, () => Promise<{ default: React.ComponentType }>> = {
  '/': () => import('@/pages/HomePage'),
  '/about': () => import('@/pages/AboutPage'),
  '/services': () => import('@/pages/ServicesPage'),
  '/projects': () => import('@/pages/ProjectsPage'),
  '/technology': () => import('@/pages/TechnologyPage'),
  '/contact': () => import('@/pages/ContactPage'),
  '/quote': () => import('@/pages/QuotePage'),
  '/privacy-policy': () => import('@/pages/PrivacyPolicyPage'),
  '/terms': () => import('@/pages/TermsPage'),
  '/refund-policy': () => import('@/pages/RefundPolicyPage'),
  '/delivery-policy': () => import('@/pages/DeliveryPolicyPage'),
  ...Object.fromEntries(SERVICES.map(({ slug }) => [servicePath(slug), loadService])),
};

export const publicRoutes = Object.entries(publicPages).map(([path, loadPage]) => ({ path, Page: lazy(loadPage) }));
