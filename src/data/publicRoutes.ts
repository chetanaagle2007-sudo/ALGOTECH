import { SERVICES } from './services.ts';
import { PUBLISHED_INDUSTRIES } from './industries.ts';
import { PUBLISHED_ARTICLES } from './articles.ts';
import { PUBLISHED_PRODUCTS } from './products.ts';

export const PUBLIC_ORIGIN = 'https://algotech-website.pages.dev';

export const servicePath = (slug: string) => `/services/${slug}`;
export const industryPath = (slug: string) => `/industries/${slug}`;
export const insightPath = (slug: string) => `/insights/${slug}`;
export const productPath = (slug: string) => `/products/${slug}`;

const loadService = () => import('@/pages/ServiceDetailPage');
const loadIndustry = () => import('@/pages/IndustryDetailPage');
const loadArticle = () => import('@/pages/ArticleDetailPage');
const loadProduct = () => import('@/pages/ProductDetailPage');

export const publicPages: Record<string, () => Promise<{ default: React.ComponentType }>> = {
  '/': () => import('@/pages/HomePage'),
  '/about': () => import('@/pages/AboutPage'),
  '/services': () => import('@/pages/ServicesPage'),
  '/solutions': () => import('@/pages/SolutionsPage'),
  '/products': () => import('@/pages/ProductsPage'),
  '/partners': () => import('@/pages/PartnersPage'),
  '/industries': () => import('@/pages/IndustriesPage'),
  '/insights': () => import('@/pages/InsightsPage'),
  '/projects': () => import('@/pages/ProjectsPage'),
  '/technology': () => import('@/pages/TechnologyPage'),
  '/support': () => import('@/pages/SupportPage'),
  '/contact': () => import('@/pages/ContactPage'),
  '/quote': () => import('@/pages/QuotePage'),
  '/privacy-policy': () => import('@/pages/PrivacyPolicyPage'),
  '/terms': () => import('@/pages/TermsPage'),
  '/refund-policy': () => import('@/pages/RefundPolicyPage'),
  '/delivery-policy': () => import('@/pages/DeliveryPolicyPage'),
  ...Object.fromEntries(SERVICES.map(({ slug }) => [servicePath(slug), loadService])),
  ...Object.fromEntries(PUBLISHED_PRODUCTS.map(({ slug }) => [productPath(slug), loadProduct])),
  ...Object.fromEntries(PUBLISHED_INDUSTRIES.map(({ slug }) => [industryPath(slug), loadIndustry])),
  ...Object.fromEntries(PUBLISHED_ARTICLES.map(({ slug }) => [insightPath(slug), loadArticle])),
};

export const portalPaths = [
  '/workspace', '/client/login', '/client/register', '/client/forgot-password', '/client/reset-password',
  '/client/dashboard', '/client/profile', '/client/messages', '/client/proposals', '/client/projects',
  '/client/invoices', '/client/notifications', '/client/trust',
  '/admin', '/admin/login', '/admin/dashboard', '/admin/clients', '/admin/enquiries', '/admin/messages',
  '/admin/proposals', '/admin/projects', '/admin/invoices', '/admin/payments', '/admin/settings', '/admin/notifications',
] as const;
