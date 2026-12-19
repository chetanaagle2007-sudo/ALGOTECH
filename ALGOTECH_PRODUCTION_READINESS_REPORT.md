# ALGOTECH Production Readiness Report

**Date:** 19 December 2026  
**Commercial Launch Status:** **`NO-GO`** *(Awaiting Gate 4 provider refund resolution & Gate 5 owner infrastructure/legal actions)*

---

## 1. Current Infrastructure & Release Anchors

| Anchor | Commit / ID | Role | State |
| --- | --- | --- | --- |
| **Live Public Production (`main`)** | `8fc35c554a51aed2b5efe34b21aa2727d985843a` / `aaa7e129-5609-403e-98ff-9b6c93121764` | Restricted public-only release | **Untouched** |
| **Commercial Preview (`preview/algotech-platform`)** | `c29502b351b82df8ac6dbb30dcf2a57908378d02` / `4f37438f-58a4-42ab-bc5c-3c564fa16b9e` *(prior to this transformation push)* | Full commercial platform (Cloudflare Access `302`) | Protected |
| **Preview Supabase** | `xmcakbwypqgccwrghjqd` (`ap-northeast-1`, PG 17.12) | Isolated Preview DB (`27/27` migrations) | `ACTIVE_HEALTHY` |
| **Protected Unrelated DB** | `txuyyazekegdiityhcwi` (`Notesopedia`, `ap-northeast-1`) | Unrelated project | **DO NOT TOUCH** |
| **Preview Webhook Worker** | `algotech-razorpay-webhook-preview` (`UDvWQF0J8A6KwC`) | Test-Mode webhook ingress only | Active |

## 2. Free-Tier Infrastructure Constraints (Verified Read-Only)

- **Supabase:** Account currently holds **2/2 active Free-tier slots FULL** (`Notesopedia` `txuyyazekegdiityhcwi` + Preview `xmcakbwypqgccwrghjqd`) plus 2 inactive projects (`ddlqlpmjisrqafcjyjfi`, `asunyhgqmveyzrzezkbj`). **No eligible free slot exists on this account for Production.**
  - *Option A (`$0/mo`):* Separate Supabase account on Free tier (retains 7-day inactivity auto-pause, no automated daily backups, no leaked-password protection).
  - *Option B (Recommended for live billing, `$25+/mo` — requires approval):* Upgrade org `pipbxaxsdpbhuhdfesdd` to Supabase Pro (removes auto-pause, adds daily automated backups & leaked-password protection).
- **Cloudflare Pages & Workers Free (`$0/mo`):** 100k requests/day, unlimited static bandwidth, 500 builds/month.
- **Brevo Free (`$0/mo`):** 300 transactional emails/day; supports custom-domain SPF/DKIM/DMARC.
- **Razorpay (`$0/mo` fixed):** Per-transaction domestic fee (~2% + GST) on live revenue only; requires Test-Mode refund ticket `#22458275` resolution before commercial billing cutover.
- **Custom Domain (`~$10–$15/yr` if not already owned):** Required for branded URL & Brevo DNS auth.

## 3. Complete Technical Preparation Reference
See [docs/project-omega/29_GATE5_PRODUCTION_PREPARATION.md](docs/project-omega/29_GATE5_PRODUCTION_PREPARATION.md) for:
- Strict Preview/Production environment isolation matrix.
- Full `VITE_*`, `PlatformEnv`, and Worker environment-variable inventory.
- Fresh `0001–0027` Production migration, backup, and rollback runbook (plus `scripts/omegaPreviewBackup.py` & `scripts/omegaReleaseSmoke.mjs`).
- Auth/SMTP/redirect configuration, Brevo SPF/DKIM/DMARC DNS records, CSP/HSTS audit, and Production smoke-test checklist.
- Note on backups: `supabase db dump` covers Postgres schema, data & roles; Storage object bytes, Auth SMTP/URL config, and Cloudflare secrets require separate backup/documentation.
