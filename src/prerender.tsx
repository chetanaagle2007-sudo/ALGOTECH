/* eslint-disable react-refresh/only-export-components -- Build-only renderer executed by Node. */
import { Suspense } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { getSeoTags, SeoCollector, type SeoMetadata } from '@/components/seoMetadata';
import { AuthProvider } from '@/contexts/AuthContext';
import { AnalyticsConsentProvider } from '@/contexts/AnalyticsConsentContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { publicPages, portalPaths, PUBLIC_ORIGIN } from '@/data/publicRoutes';
import NotFoundPage from '@/pages/NotFoundPage';

export const paths = Object.keys(publicPages);
export { portalPaths, PUBLIC_ORIGIN };

export async function renderPublicPage(path: string) {
  const Page = path === '/404' ? NotFoundPage : (await publicPages[path]()).default;
  let metadata: SeoMetadata | undefined;
  const markup = renderToString(
    <StaticRouter location={path}>
      <ThemeProvider>
        <AnalyticsConsentProvider>
          <AuthProvider>
            <Suspense fallback={null}>
              <SeoCollector.Provider value={(value) => { metadata = value; }}>
                <Layout><Page /></Layout>
              </SeoCollector.Provider>
            </Suspense>
          </AuthProvider>
        </AnalyticsConsentProvider>
      </ThemeProvider>
    </StaticRouter>,
  );
  if (!metadata || metadata.path !== path) throw new Error(`Missing or mismatched SEO metadata at ${path}`);
  return { markup, seo: getSeoTags(metadata) };
}
