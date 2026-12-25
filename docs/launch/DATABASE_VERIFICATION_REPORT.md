# Database Verification Report

**Date:** 25 December 2026  
**Target Project:** `xmcakbwypqgccwrghjqd` (`ap-northeast-1`, PostgreSQL `17.12.0.002`, Free tier `$0/mo`) — approved in-place Production conversion  
**Protected Unrelated Project:** `txuyyazekegdiityhcwi` (`Notesopedia`, `ap-northeast-1`, `ACTIVE_HEALTHY` — **100% untouched**)  
**Status:** `Verified (Pre-Cutover)` · `Migration 0028 Pending Hosted Apply`

## 1. Live Hosted Read-Only Telemetry (25 December 2026)

| Metric | Verified Value | Assessment |
| --- | --- | --- |
| **Project Status** | `ACTIVE_HEALTHY` *(5 days since 20 Dec activity)* | **Watch:** approaching 7-day Free-tier auto-pause |
| **Database Size** | **`15 MB`** (limit: `500 MB` Free) | `Passed` (`3%` used) |
| **Migrations Applied** | **`27`** (`max_mig: "0027"`) vs **`28` local SQL files** | **Pending `Approval B`:** `0028_production_test_data_segregation.sql` not yet applied |
| **Public Tables / Forced RLS** | **`33` / `33`** (`100%` `FORCE ROW LEVEL SECURITY`) | `Passed` |
| **Public Indexes / Functions / Policies** | **`99` indexes · `42` functions · `33` policies** | `Passed` |
| **Storage Buckets / Objects** | **`2` private buckets · `0` objects** (`project-documents`, `message-attachments`) | `Passed` |
| **`auth.users` (Total / Banned)** | **`4` total · `0` banned** (1 owner admin + 3 `@algotech-qa.invalid`) | Pending `Approval B` (3 QA users to be permanently banned) |
| **`public.enquiries`** | **`1`** (`ec66910a`, `"demo"`) | Owner choice pending: segregate/suppress vs. delete |
| **`public.invoices`** | **`3`** (`ALG-DRAFT-5D071E` draft `2500000`, `ALG-2026-B2BC37` issued `5000000`, `ALG-G4TEST-100INR` paid `10000`) | Preserved intact (segregated once `0028` + cutover runs) |
| **`public.payments` / `payment_events` / `refunds`** | **`1` / `5` / `0`** | Preserved intact (`pay_UDwYEpkohXXvNC` unrefunded) |
| **`public.admin_audit_logs`** | **`6`** (1 owner bootstrap + 5 synthetic QA actor) | Preserved intact |
| **`public.enquiry_email_outbox`** | **`1` unsent** (`ec66910a`, `accepted_at: null`, `attempts: 0`) | Must suppress/delete before enabling `ENQUIRY_EMAIL_DISPATCH_ENABLED` |
| **`public.payment_email_outbox`** | **`1` unsent** (`48ac684f`, `delivered_at: null`, `attempts: 0`) | Cleared by preservation cutover script before un-pausing |
| **`public.billing_settings` (`default`)** | `business_display_name: "ALGOTECH"`, `support_email: ""`, `tax_registration_label: ""`, `tax_registration_id: ""`, `default_tax_rate_bps: 0` | Pending owner save (`"ALGOTECH Technologies"`, `"chetanaagle2007@gmail.com"`) |

## 2. Preservation-First Conversion Design
- Reviewed forward-only migration [0028_production_test_data_segregation.sql](../../supabase/migrations/0028_production_test_data_segregation.sql) and dry-run script [pre_production_preservation_cutover_preview_only.sql](../../supabase/scripts/pre_production_preservation_cutover_preview_only.sql) (defaults strictly to `ROLLBACK;`).
- Zero immutability triggers disabled (`5/5` stay `tgenabled = 'O'`); zero immutable financial/audit records deleted.
- **Note on 25 Dec re-verification:** Docker Desktop binary is present at `C:\Users\Pramod\AppData\Local\Programs\DockerDesktop\Docker Desktop.exe`, but the daemon is **stopped** and no WSL distro is registered on this host. Fresh local PG `0028` / `reconcile_razorpay_event` (`11/11`) / dry-run / Mailpit suites are marked **`Not Tested (25 Dec)`** and retain their **20 Dec 2026** pass evidence. Start Docker Desktop interactively before making any future SQL edits.
