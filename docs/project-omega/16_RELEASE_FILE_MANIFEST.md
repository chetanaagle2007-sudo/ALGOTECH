# Release file manifest (19 December 2026 — Connected Provider Audit & `0027`)

Selectively staged candidate files for `preview/algotech-platform` (zero secrets, zero backups, zero `.env*`/`.dev.vars`, zero `.bak`, zero `ALGOTECH_PHASE3*`, zero `ALGOTECH_RELEASE_EVIDENCE/`, zero `supabase/.temp/`, zero `.wrangler/`, zero `dist/`):

- **Forward-only SQL migration (verified locally, NOT auto-applied to hosted DB):**
  - `supabase/migrations/0027_linter_hardening_and_rls_initplan.sql`
- **Verification & regression tests:**
  - `tests/hostedMigrationReconciliation.sql`
  - `tests/linterHardening.sql`
  - `tests/upgradeUtilities.test.ts`
- **Updated Project Omega documentation:**
  - `docs/project-omega/28_HOSTED_MIGRATION_RECONCILIATION.md`
  - `docs/project-omega/11_BACKUP_AND_RECOVERY.md`
  - `docs/project-omega/14_REMAINING_BLOCKERS.md`
  - `docs/project-omega/16_RELEASE_FILE_MANIFEST.md`
  - `docs/project-omega/LAUNCH_READINESS_TRACKER.md`
  - `docs/project-omega/MANUAL_OWNER_ACTIONS.md`
  - `docs/project-omega/SECURITY_VERIFICATION_REPORT.md`
