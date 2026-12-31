import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ARTICLE_SLUGS,
  FOOTER_CAPABILITY_LINKS,
  INDUSTRY_SLUGS,
  PRODUCT_SLUGS,
  SERVICE_SLUGS,
} from '../src/data/routeSlugs.ts';
import { SERVICES } from '../src/data/services.ts';
import { PUBLISHED_PRODUCTS } from '../src/data/products.ts';
import { PUBLISHED_INDUSTRIES } from '../src/data/industries.ts';
import { PUBLISHED_ARTICLES } from '../src/data/articles.ts';

test('routeSlugs stays strictly synchronized with full content registries', () => {
  assert.deepEqual([...SERVICE_SLUGS], SERVICES.map((s) => s.slug));
  assert.deepEqual([...PRODUCT_SLUGS], PUBLISHED_PRODUCTS.map((p) => p.slug));
  assert.deepEqual([...INDUSTRY_SLUGS], PUBLISHED_INDUSTRIES.map((i) => i.slug));
  assert.deepEqual([...ARTICLE_SLUGS], PUBLISHED_ARTICLES.map((a) => a.slug));
  assert.deepEqual(
    FOOTER_CAPABILITY_LINKS.map(({ id, slug, name }) => ({ id, slug, name })),
    SERVICES.slice(0, 6).map(({ id, slug, name }) => ({ id, slug, name })),
  );
});
