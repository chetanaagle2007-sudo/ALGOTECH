# Remaining owner actions (consolidated reference)

**Updated:** 19 December 2026. All independent engineering tasks for Gates 1–3 and Gate 5 preparation are complete. Gate 4 remains **PARTIAL PASS** (external Razorpay Test-Mode refund blocked). Production remains **NO-GO**.

For the full master checklist with **exact dashboard locations, required settings, dependencies, verification evidence, free-tier limitations, and potential costs requiring explicit approval**, see:
- [29_GATE5_PRODUCTION_PREPARATION.md — Section 12: Consolidated Owner Action Checklist](29_GATE5_PRODUCTION_PREPARATION.md#12-consolidated-owner-action-checklist-single-master-reference)
- [PROJECT_OMEGA_LAUNCH_READINESS_REPORT.md](../../PROJECT_OMEGA_LAUNCH_READINESS_REPORT.md)

Quick summary of remaining owner-only items:
1. **P0 — Gate 4:** Submit the drafted Razorpay support ticket for Test-Mode refund failure on `pay_UDwYEpkohXXvNC` (`order_UDw38IFbcLBhY0`); once resolved, trigger 1 full `INR 100.00` refund to close Gate 4.
2. **P0 — Gate 5:** Confirm/register custom domain (DNS on Cloudflare free plan; ~\$10–\$15/yr if not already owned).
3. **P0 — Gate 5:** Authenticate custom domain in Brevo (SPF, DKIM, DMARC) and create sender `no-reply@<domain>`.
4. **P0 — Gate 5:** Provision **dedicated Production Supabase project** (separate Free account **\$0/mo** *or* Pro **\$25+/mo** on `pipbxaxsdpbhuhdfesdd`; current account's 2/2 active Free slots are full with `Notesopedia` + `xmcakbwypqgccwrghjqd`).
5. **P0 — Gate 5:** Configure Production Supabase Auth URLs, `min_password_length=8`, `mailer_autoconfirm=false`, TOTP MFA, and Brevo SMTP (plus leaked-password protection if Pro).
6. **P1 — Gate 5:** Complete Razorpay KYC, merchant activation, website approval, and generate Live Mode keys + separate Production webhook after Gate 4 passes.
7. **P1 — Gate 5:** Written sign-off on [26_COMMERCIAL_LEGAL_OWNER_REVIEW.md](26_COMMERCIAL_LEGAL_OWNER_REVIEW.md) & [AI_AUTOMATION_OWNER_DRAFT.md](AI_AUTOMATION_OWNER_DRAFT.md) (entity, address, contact/grievance mailbox, GST/tax, policy dates, DPDP legal review).
8. **P1 — Hygiene:** Delete the earlier ineffective Preview Access Bypass app in Cloudflare Zero Trust Dashboard (keep built-in Preview Access ON).
9. **P1 — DR:** Save an encrypted off-device copy of the Gate 1 backup (and repeat after Production `0001–0027`).
10. **P1 — Gate 5:** Configure Production Cloudflare Pages env vars (keep outbound paused and `RAZORPAY_LIVE_RECOVERY_ENABLED=false` until Gate 6 smoke checks).
11. **P2 — Gate 6:** Issue explicit **GO** approval before merging `preview/algotech-platform` → `main` (rollback anchor: `0b191f9` / `9735fdcd-828a-40e1-8ae0-b78b97b5a3d4`).
