# ALGOTECH Technologies — SEO & GEO Verification Report

**Date:** 30 December 2026  
**Baseline Production Anchor:** PR #12 (`25f81451c180adf3ca0ff46fc895e7b0ff3eb899` / deploy `0a1851b6-24c0-48fb-bca4-8f0b2fe38841`)  
**Release Candidate:** PR #13 *(pending merge & live verification)*

---

## 1. Indexable Surface Expansion

- **Previous canonical public URLs (PR #12):** `22`
- **New canonical public URLs (PR #13):** **`32`** (`+10` substantive, non-doorway URLs):
  - `/industries`
  - `/industries/education-and-training`
  - `/industries/engineering-and-manufacturing`
  - `/industries/retail-and-ecommerce`
  - `/industries/professional-services`
  - `/industries/business-operations`
  - `/insights`
  - `/insights/ai-automate-business-operations`
  - `/insights/custom-crm-vs-ready-made-crm`
  - `/insights/when-a-business-needs-custom-software`
- **Static private shells:** `25` (`noindex, nofollow`, zero canonical). Auth entry routes keep semantic `<h1>` headings inside static HTML shells to resolve Bing's prior H1 notices.

## 2. Technical SEO Checks Implemented (`tests/prerenderOutput.check.mjs`)

| Check | Requirement | Enforcement |
|---|---|---|
| Unique `<title>` | Every public route has a distinct title | Automated assertion in `prerenderOutput.check.mjs` |
| Meta description length | `1..160` characters on all `32` routes | Automated assertion in `prerenderOutput.check.mjs` |
| Canonical URLs | Exact `https://algotech-website.pages.dev<route>` | Automated assertion across all `32` public routes |
| Semantic `<h1>` | Present on all `32` public routes + `5` auth entry shells | Automated assertion |
| Structured Data (`JSON-LD`) | `@graph` on commercial, industry (`Service`, `FAQPage`, `BreadcrumbList`), and insight (`Article`, `BreadcrumbList`) routes | Automated assertion |
| Image `alt` & budget | Non-empty `alt`; WebP `<150 KB` on project screenshots | Automated assertion |
| Broken internal links | Every rendered `<a href="/...">` checked against `knownInternalPaths` | Automated assertion |
| Sitemap sync | `public/sitemap.xml` matches generated `dist/sitemap.xml` (`32` URLs) | Automated assertion |
| Pre-hydration forms | All prerendered `<form>` elements marked `inert` | Automated assertion |

## 3. Generative Engine Optimization (GEO) & Search Verifications

- **Google Search Console:** Ownership verified (`public/google6bb1553fb1407d6f.html` + `functions/google6bb1553fb1407d6f.html.ts` returning direct `HTTP 200` without redirect). Sitemap submitted.
- **Bing Webmaster Tools:** Connected; `robots.txt` + sitemap processing active. Re-run Site Scan recommended post-PR #13.
- **IndexNow:** Key `0a1b5616a995445fac90e8c6d83f7493` verified live at `/0a1b5616a995445fac90e8c6d83f7493.txt`; `.github/workflows/indexnow.yml` updated to map `industries.ts`, `IndustriesPage.tsx`, `IndustryDetailPage.tsx`, `articles.ts`, `InsightsPage.tsx`, and `ArticleDetailPage.tsx`.
- **`public/robots.txt`:** Explicitly allows search & AI retrieval (`OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot`), disallows bulk model training (`GPTBot`, `ClaudeBot`, `Google-Extended`), and disallows `/api/`.
- **`public/llms.txt`:** Expanded with **Industry Solutions** and **Engineering Insights** while preserving exact identity (`Business status: Individual / Unregistered. Founder and Owner: Chetan Aagle.`) and zero `/admin/` or `/client/` exposure.

## 4. Verification Evidence Section *(Updated After PR #13 Merge)*

- Local build, unit tests, static checks, Chrome responsive QA, and CDP GA4 privacy audit results recorded upon completion in this turn and `ALGOTECH_DEPLOYMENT_AND_ROLLBACK_REPORT.md`.
