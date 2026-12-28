# Database Verification Report

**Date:** 25 December 2026 *(Mission 06 — Complete 9/9 Authentic Supabase-Compatible Verification Passed)*  
**Target Project:** `xmcakbwypqgccwrghjqd` (`ap-northeast-1`, PostgreSQL `17.12.0.002`, Free tier `$0/mo`) — approved in-place Production conversion  
**Protected Unrelated Project:** `txuyyazekegdiityhcwi` (`Notesopedia`, `ap-northeast-1`, `ACTIVE_HEALTHY` — **100% untouched**)  
**Status:** **`100% Verified Locally (9/9 exit 0, PG 17.11 + Mailpit)`** · `Migration 0028 Pending Hosted Apply (Approval B)`

---

## 1. Live Hosted Read-Only Telemetry (25 December 2026)

| Metric | Verified Value | Assessment |
| --- | --- | --- |
| **Project Status** | `ACTIVE_HEALTHY` *(5 days since 20 Dec activity)* | **Watch:** approaching 7-day Free-tier auto-pause |
| **Database Size** | **`15 MB`** (limit: `500 MB` Free) | `Passed` (`3%` used) |
| **Migrations Applied** | **`27`** (`max_mig: "0027"`) vs **`28` local SQL files** | **Pending `Approval B`:** `0028_production_test_data_segregation.sql` not yet applied |
| **Public Tables / Forced RLS** | **`33` / `33`** (`100%` `FORCE ROW LEVEL SECURITY`) | `Passed` (`34/34` after migration `0028`) |
| **Public Indexes / Functions / Policies** | **`99` indexes · `42` functions · `33` policies** | `Passed` |
| **Storage Buckets / Objects** | **`2` private buckets · `0` objects** (`project-documents`, `message-attachments`) | `Passed` |
| **`auth.users` (Total / Banned)** | **`4` total · `0` banned** (1 owner admin + 3 `@algotech-qa.invalid`) | Pending `Approval B` (3 QA users to be permanently banned) |
| **`public.enquiries`** | **`1`** (`ec66910a`, `"demo"`) | Owner choice pending: segregate/suppress vs. delete |
| **`public.invoices`** | **`4`** (`ALG-DRAFT-5D071E`, `ALG-2026-B2BC37`, `ALG-G4TEST-100INR` paid `10000`, `ALG-M4TEST-1000INR` issued `100000`) | Preserved intact (all 4 included in preservation cutover segregation) |
| **`public.payments` / `payment_events` / `refunds`** | **`2` / `5` / `0`** (`48ac684f` captured; `6bd58e27` `created` for `order_UG9brVY6zpx2VC`) | Preserved intact (`pay_UDwYEpkohXXvNC` unrefunded) |
| **`public.admin_audit_logs`** | **`6`** (1 owner bootstrap + 5 synthetic QA actor) | Preserved intact |
| **`public.enquiry_email_outbox`** | **`1` unsent** (`ec66910a`, `accepted_at: null`, `attempts: 0`) | Suppress/delete before enabling `ENQUIRY_EMAIL_DISPATCH_ENABLED` |
| **`public.payment_email_outbox`** | **`1` unsent** (`48ac684f`, `delivered_at: null`, `attempts: 0`) | Cleared by preservation cutover script before un-pausing |
| **`public.billing_settings` (`default`)** | `business_display_name: "ALGOTECH"`, `support_email: ""`, `tax_registration_label: ""`, `tax_registration_id: ""`, `default_tax_rate_bps: 0` | Pending owner save (`"ALGOTECH Technologies"`, `"chetanaagle2007@gmail.com"`) |

---

## 2. Mission 06 Fresh Complete Verification (25 December 2026 — `9/9 exit 0`)

Executed inside isolated Docker container `supabase_db_algotech-isolated-testing` (PostgreSQL `17.11`) on ephemeral scratch database `algotech_m6_complete_20261225` (dropped cleanly afterward). **Zero fabricated auth schemas** and **zero hosted mutations** (`vsi-*` containers untouched):

- **Authentic Provider Initialization:** Dumped official provider-managed schemas (`auth`, `extensions`, `realtime`, `storage`, `supabase_migrations`, `vault`, 309,686 B) + `supabase_realtime` publication directly from the local Supabase `postgres` DB (`PROVIDER_RESTORE_EXIT=0`).
- **Backup Restore & Mirror:** Restored real hosted backup `hosted-xmcakbwypqgccwrghjqd-preprod-20261219-233441` (`SCHEMA_RESTORE_EXIT=0`, `DEFERRED_TRIGGERS_EXIT=0` including `auth` → `public` triggers, `DATA_RESTORE_EXIT=0` with `session_replication_role = origin`). Skipped only `29` empty `0`-row PG 17.12-only internal `auth`/`storage` tables absent in PG 17.11 while restoring **`100%` of `public.*` and all populated `auth.*`/`storage.buckets` rows** (`auth.users=4`, `auth.identities=5`, `public.invoices=3`, `public.payments=1`, `public.payment_events=5`, `public.refunds=0`, `public.admin_audit_logs=6`, `public.enquiries=1`, `enquiry_email_outbox=1`, `payment_email_outbox=1`). Mirrored synthetic `ALG-M4TEST-1000INR` (`1000dbc1-7cfb-48bc-8e3c-58f06d24d5d7`) + pending payment `6bd58e27-189e-42e3-a13e-ac5dc65c9a65` (`order_UG9brVY6zpx2VC`, `MIRROR_M4TEST_EXIT=0` → `4` invoices, `2` payments).

| # | Suite | Exit Code | Verified Output / Evidence |
| --- | --- | --- | --- |
| 1 | `0028_production_test_data_segregation.sql` | **`0`** | Forward-only table `public.production_segregated_entities` (`FORCE RLS`, `service_role` only) + updated overview/outbox/notification functions installed cleanly. |
| 2 | `tests/linterHardening.sql` | **`0`** | **`LINTER_HARDENING_OK`** (`0` mutable `search_path` funcs, `0` bare `auth.uid/role/jwt` policies, `34/34` forced RLS, `public.is_admin` invariant passed). |
| 3 | `tests/platformPostInstall.sql` | **`0`** | All 20 platform RPCs `anon=f, authenticated=f, service_role=t`; outbox/limit/invitation tables forced RLS; triggers enabled. |
| 4 | `tests/paymentPostInstall.sql` | **`0`** | `payments_one_unresolved_razorpay_order`, composite `ON DELETE RESTRICT` FKs, `payment_email_outbox` forced RLS, all 6 payment RPCs `service_role`-only. |
| 5 | `pre_production_preservation_cutover_preview_only.sql` | **`0`** | **`PRESERVATION_SEGREGATION_DRY_RUN_OK`**: `0` contamination in `admin_operational_overview()`, `3/3` QA accounts banned, `0` QA sessions, all immutable financial/audit records preserved, `5/5` immutability triggers active, `34/34` forced RLS. |
| 6 | Rollback Verification | **`0`** | `SELECT count(*) FROM public.production_segregated_entities;` → **`0`** (proves `ROLLBACK;` committed zero changes). |
| 7 | Auth / RLS / Spoofed-JWT Isolation | **`0`** | **`AUTH_RLS_ISOLATION_OK`**: spoofed Google JWT `is_admin()=false`, `admin_guards_denied=9/9`, `cross_tenant_denied=2/2`, `positive_control=1/1` (Client A sees own `ALG-M4TEST-1000INR`). |
| 8 | Payment Reconciliation & Refund State Machine | **`0`** | **`PAYMENT_RECONCILIATION_STATE_MACHINE_OK`**: `priv=anon=f,auth=f,svc=t`, `cap→pend→fail→partial→full→replay(dedupe=true)→over_refund_blocked(true)`. |
| 9 | Local GoTrue + Mailpit Password Recovery E2E | **`0`** | `MAILPIT_HTTP=200`, `LOCAL_AUTH_HEALTH_HTTP=200`, **`MAILPIT_RECOVERY_E2E_OK`**: `mail_received=true`, `clickable_link=true`, `password_updated=true`, `new_login=200`, `replay_rejected=true` (disposable user & message deleted in `finally`). |

```text
SUMMARY_EXITS: MIG0028=0 LINTER=0 PLATFORM=0 PAYMENT=0 CUTOVER=0 ROLLBACK=0 RLS=0 PAYSM=0 MAILPIT=0
```

> **Note:** Local verification closes the Mission 05 bare-DB gap completely. Hosted migration `0028` and the preservation cutover script have **not** been executed against `xmcakbwypqgccwrghjqd` yet and remain gated behind explicit founder **`Approval B`**.
