# ALGOTECH Technologies — Deployment & Rollback Report

**Date:** 30 December 2026  
**Repository:** https://github.com/chetanaagle2007-sudo/ALGOTECH  
**Target Production URL:** https://algotech-website.pages.dev  
**Cloudflare Pages Account:** `b830451d217b6b03cfb214db75b8606e` (`algotech-website`)

---

## 1. Rollback Anchor (Last Known Good Production Release)

- **PR:** `#12`
- **Commit SHA (`main`):** `25f81451c180adf3ca0ff46fc895e7b0ff3eb899`
- **Cloudflare Pages Deployment ID:** `0a1851b6-24c0-48fb-bca4-8f0b2fe38841`
- **Verified Status:** `22` canonical public URLs, `113/113` tests, `252/252` responsive Chrome QA, IndexNow run `52576644375` (`HTTP 200 OK`), live CDP GA4 audit `ok: true`.

## 2. Candidate Release (`PR #13`)

- **Branch Flow:** `preview/algotech-platform` → protected PR `#13` → `main`
- **Status:** Preparing commit & CI verification *(updated immediately after merge with exact SHA, deployment ID, IndexNow run ID, and live verification results)*.
- **Scope Summary:**
  - `+10` new canonical public routes (`/industries`, 5 `/industries/:slug`, `/insights`, 3 `/insights/:slug`)
  - Enriched verified portfolio case studies (`ProjectModal.tsx`, `ProjectsPage.tsx`, `src/data/projects.ts`)
  - `?industry=` prefill on `/quote` (`QuotePage.tsx`)
  - Internal linking in `Footer.tsx`, `HomePage.tsx`, `SolutionsPage.tsx`, `ServicesPage.tsx`
  - Synced `src/data/publicRoutes.ts`, `src/lib/analytics.ts`, `scripts/indexnowLib.ts`, `public/sitemap.xml` (`32` URLs), `public/llms.txt`, `tests/prerenderOutput.check.mjs`, `tests/browserResponsive.mjs`
  - 14 organic growth deliverable documents (`ALGOTECH_*.md` / `.csv`)
- **Zero Impact Areas:** Unrelated untracked local folders (`ALGOTECH_LINKEDIN_LAUNCH_COLLECTION/`, `ALGOTECH_RELEASE_EVIDENCE/`, `*.bak`), Supabase hosted DB, Razorpay, Brevo, and all client projects (`VS Intelligence`, `VS Designs`, `Notesopedia`, `Aarya Messenger`).

## 3. Instant Rollback Procedure (< 2 Minutes)

If any live verification check fails after PR #13 deployment:
1. **Cloudflare Pages Instant Rollback (fastest):**  
   In Cloudflare Dashboard (account `b830451d217b6b03cfb214db75b8606e` → Pages → `algotech-website` → Deployments), promote deployment **`0a1851b6-24c0-48fb-bca4-8f0b2fe38841`** (`25f8145`) back to Production.
2. **Git Revert (source of truth):**  
   `git revert -m 1 <PR13_MERGE_COMMIT_SHA>` on a new revert branch, open PR to `main`, verify CI green, and merge.
3. **Verify Post-Rollback:**  
   Confirm HTTP `200` on `/`, `/google6bb1553fb1407d6f.html`, `/0a1b5616a995445fac90e8c6d83f7493.txt`, `/sitemap.xml`, `/robots.txt`, `/llms.txt`, and `503` on `/api/admin/overview`.
