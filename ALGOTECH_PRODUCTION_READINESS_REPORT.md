# ALGOTECH Production Readiness Report

**Date:** 20 December 2026  
**Commercial Launch Status:** **`NO-GO`** *(Awaiting Gate 4 provider refund resolution `#22458275`, post-refund off-device `.age` backup, approved `xmcakbwypqgccwrghjqd` conversion/Preview unbinding & Gate 5 owner config)*

---

## 1. Current Infrastructure & Release Anchors

| Anchor | Commit / ID | Role | State |
| --- | --- | --- | --- |
| **Live Public Production (`main`)** | `8fc35c554a51aed2b5efe34b21aa2727d985843a` / `aaa7e129-5609-403e-98ff-9b6c93121764` | Restricted public-only release | **Untouched** |
| **Commercial Preview (`preview/algotech-platform`)** | `9e99d6f4a2b864a491fa60702ab352702d907776` / `459f88bd-da43-4fc7-b6d6-e3ccad2dd5ea` *(Release 2.0 redesign + auth)* | Full commercial platform (Cloudflare Access `302`) | Protected |
| **ALGOTECH Supabase (Approved Future Production DB)** | `xmcakbwypqgccwrghjqd` (`ap-northeast-1`, PG 17.12, Free `$0/mo`) | Currently hosted Preview QA (`27/27` migrations); **approved for in-place conversion to Production** | `ACTIVE_HEALTHY` *(unchanged)* |
| **Local Dev & Future QA Supabase** | `supabase_db_algotech-isolated-testing` (Docker PG `17.11`) | Isolated local dev, migrations, restore drills & QA | Active |
| **Protected Unrelated DB** | `txuyyazekegdiityhcwi` (`Notesopedia`, `ap-northeast-1`) | Unrelated project | **DO NOT TOUCH** |
| **Preview Webhook Worker** | `algotech-razorpay-webhook-preview` (`UDvWQF0J8A6KwC`) | Test-Mode webhook ingress *(retire after Gate 4 refund closes)* | Active |

## 2. Approved Zero-Additional-Cost Database Strategy (`$0/mo`)

- **Supabase (`$0/mo` — Approved Strategy):** Instead of creating a new Supabase project or purchasing Pro, the owner approved converting existing **`xmcakbwypqgccwrghjqd`** into the **Production** database in place — see [docs/project-omega/30_XMC_PRODUCTION_CONVERSION_PLAN.md](docs/project-omega/30_XMC_PRODUCTION_CONVERSION_PLAN.md). `Notesopedia` (`txuyyazekegdiityhcwi`) remains 100% untouched.
  - **Strict Isolation Rule at Conversion:** Unbind ALL `SUPABASE_*` / `VITE_SUPABASE_*` / `RAZORPAY_*` env vars from Cloudflare Pages Preview, retire `algotech-razorpay-webhook-preview` Worker & webhook `UDvWQF0J8A6KwC`, remove Preview Auth redirect URLs from `xmcakbwypqgccwrghjqd`, and move all future dev/QA to local Docker `supabase_db_algotech-isolated-testing`.
  - **Free-Tier Operational Caveats:** 7-day inactivity auto-pause, 500 MB DB / 1 GB Storage / 5 GB egress, no automated daily backups/PITR (mitigated by weekly manual encrypted `.tar.gz.age` off-device backups via `scripts/omegaPreviewBackup.py`), and no HIBP leaked-password protection (mitigated by 8+ char minimum + TOTP MFA).
- **Cloudflare Pages & Workers Free (`$0/mo`):** 100k requests/day, unlimited static bandwidth, 500 builds/month.
- **Brevo Free (`$0/mo`):** 300 transactional emails/day; provider-supported no-cost sender with `algotech-website.pages.dev` & `chetanaagle2007@gmail.com` (zero domain purchase required).
- **Razorpay (`$0/mo` fixed):** Per-transaction domestic fee (~2% + GST) on live revenue only; requires Test-Mode refund ticket `#22458275` resolution before commercial billing cutover.

## 3. Complete Technical Preparation Reference
See [docs/project-omega/30_XMC_PRODUCTION_CONVERSION_PLAN.md](docs/project-omega/30_XMC_PRODUCTION_CONVERSION_PLAN.md) and [docs/project-omega/29_GATE5_PRODUCTION_PREPARATION.md](docs/project-omega/29_GATE5_PRODUCTION_PREPARATION.md) for:
- Complete 12-step conversion runbook (`xmcakbwypqgccwrghjqd` + read-only inventory & `ROLLBACK;` dry-run cleanup SQL under `supabase/scripts/`).
- Verified pre-conversion backup (`hosted-xmcakbwypqgccwrghjqd-preprod-20261219-233441`, `pyrage==1.3.0` age drill + scratch restore drill PASS).
- Strict Preview/Production environment isolation matrix & full `VITE_*`, `PlatformEnv`, and Worker env inventory.
- Auth/Google OAuth/SMTP/redirect config, CSP/HSTS audit, and Production smoke-test checklist (`scripts/omegaReleaseSmoke.mjs`).
- Backup scope note: `supabase db dump` covers Postgres schema, data, roles & Storage bucket/policy definitions; Storage object bytes (`0` currently), Auth SMTP/OAuth config, Cloudflare secrets, DNS, and Razorpay state require separate documentation/custody.
