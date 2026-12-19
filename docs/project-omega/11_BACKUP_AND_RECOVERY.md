# Backup and recovery

**19 December 2026 checkpoint.** No hosted database, Storage, or Production changes were made.

## Verified rollback & recovery points
- **Production (`main`):** commit `0b191f9741b85388d5ac8b4232ade9176a76ddd6`, Cloudflare Pages deployment `9735fdcd-828a-40e1-8ae0-b78b97b5a3d4` (`https://algotech-website.pages.dev`).
- **Previous Preview (`preview/algotech-platform`):** commit `676a4aff0396f626255603b85829ca7abc8b5e90`, Cloudflare Pages deployment `9d5a5fc1-e8a0-4c7e-be2c-0e483d814bbf`.
- **Verified local source archives (`.wrangler/release-candidates/`, untracked):**
  - `ALGOTECH-preview-source-2026-12-06.zip` — SHA-256 `9a06fba80b976945d75c99048a2ad488b14d09470d48d8a33194e3c31c96be72`
  - `ALGOTECH-preview-source-2026-12-06-integration.zip` — SHA-256 `57460a275bae20b6d7f561e3dfebcf3b3a033c5616b568eddd96768a32ed0f3c`
- **Local uncommitted snapshot (19 Dec 2026, outside repo):** `scratch/backup-2026-12-19/` (`working-tree.patch`, `git-status-porcelain.txt`, and copies of untracked portfolio/doc candidate files).
- **Local isolated Alpha fixture:** `340c8e45-8929-4042-9f9d-23f3334f0c2e`, `152` bytes, SHA-256 `84681ba6ac0263f039929c0c92df53b77ccc79ae7a61b1d770c6cf6ba12a5850` (preserved intact).

## Recovery principles
Before any authorized hosted writes, confirm available account backup capabilities, export schema/grants/data using least privilege, keep encrypted copies and checksums outside the repository, and inventory Storage keys separately. A rolled-back DB transaction cannot recall a sent email, provider payment action, or Storage HTTP object. Hold ambiguous payments for provider reconciliation before retrying or releasing reservations; reconcile outbox attempts with provider logs before manual resend. Production restore drill remains **BLOCKED** pending owner authorization and destination.
