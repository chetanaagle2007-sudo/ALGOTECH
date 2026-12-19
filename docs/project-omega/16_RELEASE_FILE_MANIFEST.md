# Release file manifest (19 December 2026 — Project Omega Next-Level Upgrade)

Selectively staged candidate files for `preview/algotech-platform` (zero secrets, zero backups, zero `.env*`/`.dev.vars`, zero `.bak`, zero `ALGOTECH_PHASE3_*.txt`, zero `ALGOTECH_RELEASE_EVIDENCE/`, zero `supabase/.temp/`, zero `.wrangler/`, zero `dist/`):

- **CI workflow:** `.github/workflows/ci.yml`
- **Shared utilities & tests:** `shared/csvExport.ts`, `src/lib/csvExport.ts`, `tests/upgradeUtilities.test.ts`
- **Design system & reusable UI:** `src/index.css`, `src/components/ui/SurfaceCard.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/WorkspacePrimitives.tsx`, `src/components/visuals/DeliveryBlueprint.tsx`, `src/components/portal/PortalShell.tsx`
- **Public website & services:** `src/data/services.ts`, `src/pages/HomePage.tsx`, `src/pages/ServicesPage.tsx`, `src/pages/ServiceDetailPage.tsx`, `src/pages/ProjectsPage.tsx`, `src/pages/QuotePage.tsx`
- **Client & admin workspaces:** `src/pages/client/ClientDashboardPage.tsx`, `src/pages/client/ClientProjectsPage.tsx`, `src/pages/admin/AdminDashboardPage.tsx`, `src/pages/admin/AdminEnquiriesPage.tsx`, `src/pages/admin/AdminSettingsPage.tsx`
- **Documentation:** updated `docs/project-omega/*.md`
