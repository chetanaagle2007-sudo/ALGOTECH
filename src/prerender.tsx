/* eslint-disable react-refresh/only-export-components -- Build-only renderer executed by Node. */
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Layout } from '@/components/layout/Layout';
import { getSeoTags, SeoCollector, type SeoMetadata } from '@/components/seoMetadata';
import { publicPages, PUBLIC_ORIGIN } from '@/data/publicRoutes';
import NotFoundPage from '@/pages/NotFoundPage';

export const paths = Object.keys(publicPages);
export { PUBLIC_ORIGIN };

export async function renderPublicPage(path: string) {
  const Page = path === '/404' ? NotFoundPage : (await publicPages[path]()).default;
  let metadata: SeoMetadata | undefined;
  const markup = renderToStaticMarkup(
    <StaticRouter location={path}>
      <MotionConfig reducedMotion="always">
          <SeoCollector.Provider value={(value) => { metadata = value; }}>
            <Layout><Page /></Layout>
          </SeoCollector.Provider>
      </MotionConfig>
    </StaticRouter>,
  );
  if (!metadata || metadata.path !== path) throw new Error(`Missing or mismatched SEO metadata at ${path}`);
  return { markup, seo: getSeoTags(metadata) };
}
