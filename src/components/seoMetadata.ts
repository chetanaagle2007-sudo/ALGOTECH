import { createContext } from 'react';
import { PUBLIC_ORIGIN } from '@/data/publicRoutes';

export interface SeoMetadata {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
  structuredData?: Record<string, unknown>;
}

export const SeoCollector = createContext<((metadata: SeoMetadata) => void) | null>(null);

export function getSeoTags({ title, description, path, noIndex, structuredData }: SeoMetadata) {
  const fullTitle = title.includes('ALGOTECH') ? title : `${title} | ALGOTECH`;
  const canonical = new URL(path.startsWith('/') && !path.startsWith('//') ? path : '/', PUBLIC_ORIGIN).href;
  const preview = `${PUBLIC_ORIGIN}/social-preview.png`;
  return {
    title: fullTitle, canonical, structuredData,
    tags: [
      { attr: 'name', key: 'description', value: description },
      { attr: 'name', key: 'robots', value: noIndex ? 'noindex, nofollow' : 'index, follow' },
      { attr: 'property', key: 'og:title', value: fullTitle },
      { attr: 'property', key: 'og:description', value: description },
      { attr: 'property', key: 'og:url', value: canonical },
      { attr: 'property', key: 'og:image', value: preview },
      { attr: 'property', key: 'og:image:alt', value: 'ALGOTECH software engineering' },
      { attr: 'name', key: 'twitter:title', value: fullTitle },
      { attr: 'name', key: 'twitter:description', value: description },
      { attr: 'name', key: 'twitter:image', value: preview },
    ] as const,
  };
}
