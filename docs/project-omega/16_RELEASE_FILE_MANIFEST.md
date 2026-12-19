# Release file manifest (19 December 2026)

Selectively staged candidate files for `preview/algotech-platform` (no blanket `git add`, no secrets, no logs, no backups, no `.env*`/`.dev.vars`, no `.bak`, no `ALGOTECH_PHASE3_*.txt`, no `ALGOTECH_RELEASE_EVIDENCE/`, no `supabase/.temp/`, no `.wrangler/`, no `dist/`):

- **Backend / API / Worker fixes:**
  - `functions/_lib/paymentOrderRecovery.ts`
  - `functions/_lib/razorpay.ts`
  - `functions/api/admin/projects/[id].ts`
  - `functions/api/emailService.ts`
  - `functions/api/invoices/[id]/pdf.ts`
  - `functions/api/projects/[id]/documents.ts`
  - `functions/api/proposals/[id]/pdf.ts`
  - `functions/api/submit.ts`
- **Portfolio assets (6 verified WebP captures):**
  - `public/images/projects/notsopedia/notsopedia-desktop.webp`
  - `public/images/projects/notsopedia/notsopedia-mobile.webp`
  - `public/images/projects/notsopedia/notsopedia-workspace.webp`
  - `public/images/projects/pdf-malware-analysis/pdf-malware-analysis-desktop.webp`
  - `public/images/projects/pdf-malware-analysis/pdf-malware-analysis-mobile.webp`
  - `public/images/projects/pdf-malware-analysis/pdf-malware-analysis-synthetic-result.webp`
- **Frontend UI & portfolio:**
  - `src/components/projects/ProjectLinks.tsx`
  - `src/components/projects/ProjectModal.tsx`
  - `src/components/projects/ProjectPreviewGraphic.tsx`
  - `src/data/projects.ts`
  - `src/pages/HomePage.tsx`
  - `src/pages/ProjectsPage.tsx`
  - `src/pages/admin/AdminInvoicesPage.tsx`
  - `src/pages/admin/AdminProposalsPage.tsx`
  - `src/pages/client/ClientInvoicesPage.tsx`
  - `src/pages/client/ClientProposalsPage.tsx`
- **Automated tests & checks:**
  - `tests/browserResponsive.mjs`
  - `tests/paymentOrderRecovery.test.ts`
  - `tests/platformSecurity.test.ts`
  - `tests/prerenderOutput.check.mjs`
- **Project Omega documentation:**
  - `docs/project-omega/*.md` (updated 19 December 2026 checkpoints & handover; zero secrets)

Excluded strictly from staging: `.env*`, `.dev.vars`, `*.bak`, `ALGOTECH_PHASE3_*.txt`, `ALGOTECH_RELEASE_EVIDENCE/`, `supabase/.temp/`, `.wrangler/`, `dist/`.
