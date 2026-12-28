# Hosted migration reconciliation & linter hardening plan (19 December 2026)

Target hosted Preview Supabase project: **`xmcakbwypqgccwrghjqd`** (`ACTIVE_HEALTHY`, PostgreSQL `17.12.0.002`, `ap-northeast-1`). **Zero hosted writes, migrations, repairs, emails, or payment actions were executed.**

## 1. Read-only hosted vs. local schema diff (`0001–0026`)
| Check | Hosted `xmcakbwypqgccwrghjqd` | Local `0001–0026` | Result |
| --- | --- | --- | --- |
| Public tables (OpenAPI definitions) | **33** | **33** | **`TABLES_MATCH: true`** |
| Table columns across all 33 tables | Identical | Identical | **`COLUMN_DIFFS: []`** |
| Public RPC endpoints (OpenAPI paths) | **31** | **31** | **`RPCS_MATCH: true`** |
| Storage buckets | `message-attachments` (`private`, 10 MiB), `project-documents` (`private`, 20 MiB), 0 objects | Identical | **MATCH** |
| Forced RLS (`pg_class`) | **33 / 33** tables enabled & forced | **33 / 33** tables enabled & forced | **MATCH** |
| Hosted migration ledger | `supabase_migrations.schema_migrations` = **NULL** (absent) | 26 rows (`0001–0026`) + local `0027` | **ABSENT (manual SQL install)** |
| Quote intake persistence check | `ec66910a-d225-4d23-b7aa-ae5538caaf87` (`quote`, `new`, `2026-12-19T12:21:39.986796+00:00` / 17:51:39 IST) | — | **Persisted (`accepted_at: null`, NOT dispatched)** |

> **Important:** Do **NOT** blindly replay `0001–0026`, mark versions applied from table count alone, or dispatch the existing outbox row `ec66910a-d225-4d23-b7aa-ae5538caaf87` unless its recipient is explicitly approved for testing.

## 2. Supabase Security & Performance Advisor disposition
| Advisor Category | Finding | Disposition & Action |
| --- | --- | --- |
| `0011_function_search_path_mutable` | 3 ordinary trigger functions: `public.guard_accepted_proposal_immutable()`, `public.prevent_immutable_mutation()`, `public.set_updated_at()` | **Fixed in forward-only migration `0027_linter_hardening_and_rls_initplan.sql`** (`SET search_path = pg_catalog, public`). Verified locally; awaiting owner approval for hosted apply. |
| `0003_auth_rls_initplan` | 27 public RLS policies using bare `auth.uid()` | **Fixed in `0027_linter_hardening_and_rls_initplan.sql`** via `ALTER POLICY` wrapping `auth.uid()` in `(select auth.uid())`, preserving every predicate verbatim. Verified locally (`LINTER_HARDENING_OK`, 9/9 SQL checks, 13/13 real-stack E2E). |
| `0029_authenticated_security_definer_function_executable` | `public.is_admin(uuid)` | **Intentional — DO NOT revoke.** Inspected definition sets `search_path = pg_catalog, public` and ignores the supplied `check_user_id` parameter in favor of `auth.uid()`. RLS and Storage policies depend on `authenticated` execute privilege. |
| 8 `anon`-executable public functions | Non-definer `trigger`-returning functions | **Acceptable / non-callable RPCs.** Cannot be invoked directly as PostgREST business RPCs. |
| Leaked-password protection disabled | Supabase Auth HIBP check | **Free-tier constraint (Pro+ feature).** Documented; no automatic paid upgrade. Enforce strong passwords in app validation + future MFA enrollment. |

## 3. Owner-approved hosted repair & `0027` execution plan
Perform these steps **only after explicit owner authorization**, in exact order:

1. **Private off-site free-tier backup (outside repo):**
   ```powershell
   # Set SUPABASE_DB_URL securely in your private terminal session (never paste in chat or repo)
   supabase db dump --db-url "$env:SUPABASE_DB_URL" -f algotech-hosted-schema-2026-12-19.sql
   supabase db dump --db-url "$env:SUPABASE_DB_URL" --data-only --use-copy -f algotech-hosted-data-2026-12-19.sql
   Get-FileHash algotech-hosted-*-2026-12-19.sql -Algorithm SHA256
   ```
   Store encrypted copies + checksums in a restricted private location outside Git.
2. **Read-only catalog reconciliation:** Run [tests/hostedMigrationReconciliation.sql](../../tests/hostedMigrationReconciliation.sql) in the Supabase SQL Editor for `xmcakbwypqgccwrghjqd`. Require **26/26 `verified_present = t`**, `33/33` forced RLS, and both private buckets (`10 MiB` / `20 MiB`).
3. **Register verified ledger entries ONLY (no DDL replay):** Once step 2 returns 26/26 `t` and owner approves:
   ```powershell
   supabase migration repair --status applied 0001 0002 0003 0004 0005 0006 0007 0008 0009 0010 0011 0012 0013 0014 0015 0016 0017 0018 0019 0020 0021 0022 0023 0024 0025 0026
   ```
4. **Apply `0027_linter_hardening_and_rls_initplan.sql` (separately approved):** Run the complete transactional file in SQL Editor (or `supabase db push` after ledger alignment), then immediately run [tests/linterHardening.sql](../../tests/linterHardening.sql) (must return `LINTER_HARDENING_OK`), [tests/platformPostInstall.sql](../../tests/platformPostInstall.sql), and [tests/paymentPostInstall.sql](../../tests/paymentPostInstall.sql).
   - **Rollback if needed:** `ALTER FUNCTION ... RESET search_path;` and revert each `ALTER POLICY` from `(select auth.uid())` back to `auth.uid()`.

## 4. Connected provider diagnostics (19 December 2026)
- **Brevo:** Existing key has `xkeysib-` prefix and returned `403 permission_denied` on `GET /v3/account` (`api key is not authorized for resource "account"`), confirming a least-privilege scoped key. Sender verification and SMTP status must be inspected in Brevo Dashboard + verified via a separately authorized controlled-inbox test.
- **Razorpay:** Existing `.dev.vars` key has `rzp_test_` prefix and returned `200 OK` (`count: 0` orders) against Test Mode `GET /v1/orders?count=5`. Connected read-only connector returned empty orders/payments. Merchant KYC, checkout brand name (`Chetan Namdeo Agale` vs `ALGOTECH`), website/support/settlement/capture settings, webhook callback `https://preview-algotech-platform.algotech-website.pages.dev/api/webhooks/razorpay` (7 events + scoped Access bypass only), and test checkout/refund remain owner-assisted Dashboard gates.
- **Cloudflare Access:** Both `https://preview-algotech-platform.algotech-website.pages.dev` and unique deployment URLs return `302 Found` with `Www-Authenticate: Cloudflare-Access` (note: account-level Access apps list returned `[]` via Wrangler's OAuth scope, confirming Pages built-in Access protection is managed separately in Zero Trust/Pages Dashboard).
