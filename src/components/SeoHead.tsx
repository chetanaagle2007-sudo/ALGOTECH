import { useEffect } from 'react';
import { SITE_CONFIG } from '@/data/site';

interface SeoHeadProps {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
  structuredData?: Record<string, unknown>;
}

function upsertMeta(selector: string, attrName: 'name' | 'property', attrValue: string, content: string) {
  let tag = document.head.querySelector<HTMLMetaElement>(selector);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attrName, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

/**
 * Synchronizes route-specific metadata, canonical links, Open Graph tags, and JSON-LD schema.
 */
export function SeoHead({ title, description, path, noIndex = false, structuredData }: SeoHeadProps) {
  useEffect(() => {
    const fullTitle = title.includes(SITE_CONFIG.brandName) ? title : `${title} | ${SITE_CONFIG.brandName}`;
    const canonicalPath = path.startsWith('/') ? path : `/${path}`;
    const canonicalUrl = new URL(canonicalPath, SITE_CONFIG.siteUrl).href;

    document.title = fullTitle;

    upsertMeta('meta[name="description"]', 'name', 'description', description);
    upsertMeta('meta[name="robots"]', 'name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');

    upsertMeta('meta[property="og:title"]', 'property', 'og:title', fullTitle);
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', description);
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    const preview = new URL('/social-preview.png', SITE_CONFIG.siteUrl).href;
    upsertMeta('meta[property="og:image"]', 'property', 'og:image', preview);
    upsertMeta('meta[property="og:image:alt"]', 'property', 'og:image:alt', 'ALGOTECH software engineering');
    upsertMeta('meta[name="twitter:image"]', 'name', 'twitter:image', preview);

    upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', fullTitle);
    upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description);

    let canonicalLink = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalUrl);

    const scriptId = 'algotech-route-jsonld';
    const existingScript = document.getElementById(scriptId);
    if (structuredData) {
      const script = existingScript ?? document.createElement('script');
      script.id = scriptId;
      script.setAttribute('type', 'application/ld+json');
      script.textContent = JSON.stringify(structuredData);
      if (!existingScript) {
        document.head.appendChild(script);
      }
    } else if (existingScript) {
      existingScript.remove();
    }
  }, [title, description, path, noIndex, structuredData]);

  return null;
}
