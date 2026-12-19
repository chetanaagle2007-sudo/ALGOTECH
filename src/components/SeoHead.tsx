import { useContext, useEffect } from 'react';
import { getSeoTags, SeoCollector, type SeoMetadata } from './seoMetadata';

function upsertMeta(selector: string, attrName: 'name' | 'property', attrValue: string, content: string) {
  let tag = document.head.querySelector<HTMLMetaElement>(selector);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attrName, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

export function SeoHead(metadata: SeoMetadata) {
  const collect = useContext(SeoCollector);
  if (collect) collect(metadata);
  const { title, description, path, noIndex, structuredData } = metadata;

  useEffect(() => {
    const { title: fullTitle, canonical: canonicalUrl, tags } = getSeoTags({ title, description, path, noIndex, structuredData });
    document.title = fullTitle;
    for (const { attr, key, value } of tags) upsertMeta(`meta[${attr}="${key}"]`, attr, key, value);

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
