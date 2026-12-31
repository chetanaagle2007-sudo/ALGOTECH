# ALGOTECH 2.0 — Baseline & Gap Audit

**Date:** 31 December 2026  
**Repository:** `chetanaagle2007-sudo/ALGOTECH` (`https://github.com/chetanaagle2007-sudo/ALGOTECH`)  
**Production URL:** `https://algotech-website.pages.dev`  
**Budget:** ₹0 additional expenditure  
**Worktree Isolation:** Executed in `D:\Projects\algotech-isolated-testing\algotech-2-revenue` (`feat/algotech-2-revenue-expansion` branched from `origin/preview/algotech-platform @ a45fe68`) so uncommitted owner files in `D:\Projects\software-agency` stay untouched.

---

## 1. Verified Git & Deployment Baseline

| Item | Verified Value | Evidence Source |
|---|---|---|
| `origin/main` | `4ff46708d91f2198796a34a8c657702e15f88f70` (PR #14) | `git log origin/main -n 3 --oneline` |
| `origin/preview/algotech-platform` | `a45fe68` (base of PR #14) | `git log -n 5 --oneline` |
| Branch protection (`main`) | Required check: `Typecheck, Lint, Test & Build`; `enforce_admins: false` | `gh api .../branches/main/protection` |
| Branch protection (`preview/algotech-platform`) | Unprotected (`HTTP 404`) | `gh api .../branches/preview/algotech-platform/protection` |
| Active workflows | `.github/workflows/ci.yml` (`main`, `preview/**`), `.github/workflows/indexnow.yml` (`main` push & dispatch) | Inspected directly |
| Local `package.json` scripts | `dev`, `build` (`tsc -b && vite build && node scripts/prerender.mjs`), `typecheck`, `lint`, `test`, `test:static`, `indexnow:dry-run`, `preview` | `package.json` |
| Pre-existing public route count | **32** canonical public routes + custom `/404` | `src/data/publicRoutes.ts` & `public/sitemap.xml` |
| Post-ALGOTECH 2.0 public route count | **37** canonical public routes (`+5`: `/products`, 3 `/products/:slug`, `/partners`) + custom `/404` | Updated `src/data/publicRoutes.ts` & `public/sitemap.xml` |
| Private/auth shell count | **25** static shells (`noindex, nofollow`, zero canonical; 5 auth entry shells include semantic `<h1>`) | `src/data/publicRoutes.ts` & `scripts/prerender.mjs` |
| Security headers & CSP | `public/_headers` (`X-Frame-Options: DENY`, `nosniff`, `script-src` allows `googletagmanager.com` with zero `'unsafe-inline'`, `X-Robots-Tag: noindex, nofollow` on `/client/*`, `/admin/*`, `/workspace`) | `public/_headers` |
| GA4 Analytics | `G-Y5QQELNQ26` under Basic Consent Mode v2 (`send_page_view: false`, signals/ads disabled, manual SPA `page_view` dedupe) | `src/lib/analytics.ts`, `AnalyticsConsentContext.tsx` |
| Previously reported live `page_view` double-count investigation | **Not a bug:** `ga4_cdp_audit.mjs` line 296 navigated back to `/` from `/contact` before withdrawing consent, producing a second legitimate `/` `page_view` | Verified in `ga4_cdp_audit.mjs` |

## 2. Read-Only External Listing & Brand Checks (31 Dec 2026)

| Target URL | Access Status | Verified Findings |
|---|---|---|
| `https://payhip.com/b/FKzot` | **BLOCKED (HTTP 403 anti-bot challenge)** | Stopped immediately at Cloudflare `"Just a moment..."` verification wall without attempting to solve or bypass. Listing visibility, displayed price (`USD 999` owner-reported), and gateway currency compatibility remain **UNVERIFIED**. |
| `https://www.fiverr.com/s/kXoLX5A` | **Accessible (read-only)** | Final URL: `fiverr.com/algotech12/deliver-ai-business-management-software-with-complete-source-code` (`gig_id=521735078`). Single package `"Complete AI Software"`, metadata `USD 1,000` (localized `₹98,506.26`), 5-day delivery, 1 revision. Description correctly states buyer-provided PostgreSQL & AI keys, Tauri desktop source code, no proprietary LoRA adapters, hosting/deployment excluded. **Discrepancy noted for owner review:** Fiverr tags/checkboxes include `"Desktop Application"` and `"PyTorch"`—review tag accuracy manually; **do not edit listing automatically**. |
| `https://notsopedia.vercel.app/` | **Accessible (`HTTP 200`)** | Exact brand spelling across title (`"Notsopedia - Study Vault & AI Tutor"`), header, and footer is **`Notsopedia`** (not `Notesopedia`). Clean guest UI, zero console errors. |

## 3. Existing Marketing & Launch Docs Reconciliation

The repository already holds earlier launch & organic growth documents (avoid duplicating):
- **Active PR #14 Organic Growth Suite (root):** `ALGOTECH_ORGANIC_GROWTH_MASTER_PLAN.md`, `ALGOTECH_COMPETITOR_INTELLIGENCE_REPORT.md`, `ALGOTECH_KEYWORD_RESEARCH_REPORT.md`, `ALGOTECH_INDUSTRY_SOLUTIONS_ROADMAP.md`, `ALGOTECH_PORTFOLIO_CASE_STUDY_REPORT.md`, `ALGOTECH_CLIENT_ACQUISITION_STRATEGY.md`, `ALGOTECH_QUALIFIED_PROSPECTS.csv` *(existing 25 public Pune businesses from PR #14 — preserved intact; new `docs/growth/SALES_PIPELINE_TEMPLATE.csv` is strictly blank)*, `ALGOTECH_LINKEDIN_30_DAY_CONTENT_PLAN.md`, `ALGOTECH_90_DAY_GROWTH_ROADMAP.md`, `ALGOTECH_SEO_GEO_VERIFICATION_REPORT.md`, `ALGOTECH_ORGANIC_GROWTH_SECURITY_REPORT.md`, `ALGOTECH_DEPLOYMENT_AND_ROLLBACK_REPORT.md`, `ALGOTECH_REMAINING_OWNER_ACTIONS.md`, `ALGOTECH_GROWTH_PROGRESS_TRACKER.md`.
- **Historical Launch & Project Omega docs (`docs/launch/`, `docs/project-omega/`, `LINKEDIN_LAUNCH_PACKAGE.md`, `docs/SEO_GEO_KEYWORD_STRATEGY.md`):** Preserved untouched for audit provenance.
- **This Mission (`docs/growth/`):** Adds revenue, product-licensing, international partnership, digital PR, video/content, conversion funnel, blank pipeline template, and owner approval gates—reconciling against existing docs without overwriting them.

## 4. Missing Evidence & Known Context (Strictly Factual)

- **Search Console / Bing Webmaster Metrics:** Not accessible via CLI in this session; exact clicks, impressions, CTR, and rankings are marked **`UNKNOWN`**.
- **Payhip Live Checkout & Gateway Payouts:** **`UNVERIFIED`** (blocked behind HTTP 403 anti-bot wall).
- **Commercial Sales vs. Enquiries:**
  - Existing **Odys ticket `51187`** = received enquiry / ticket only (**NOT a sale**).
  - Three prior outbound email addresses **bounced** — do **not** retry invalid addresses.
  - Current software license revenue = **pre-revenue (₹0 / \$0 verified sales)**.
- **Unresolved Dependabot Note:** GitHub flagged a moderate `minimatch` dev-dependency update (PR `#13`, open) and `npm ci` reported 2 moderate dev-dependency advisories; zero unapproved upgrades performed.

## 5. Prioritized Task Matrix

| Priority | Task | Status |
|---|---|---|
| **P0** | Typed Product Registry + `/products` + 3 `/products/:slug` (checkout strictly disabled) | Implemented in this PR |
| **P0** | `/partners` + `#trust-boundaries` on `/support` + validated `?product=` quote prefill | Implemented in this PR |
| **P0** | Sync routes, `sitemap.xml` (`37`), `llms.txt`, `indexnowLib.ts`, GA4 allowlist + `product_view`/`product_inquiry` | Implemented in this PR |
| **P1** | Owner-ready deliverables under `docs/growth/` (9 files, blank CSV, zero PII) | Implemented in this PR |
| **P1** | Owner verification of Payhip listing, Fiverr tags, and final commercial license | `BLOCKED — OWNER ACTION` |
| **P2** | GSC/Bing live performance snapshot & free directory profile claims | `BLOCKED — OWNER ACTION` |
