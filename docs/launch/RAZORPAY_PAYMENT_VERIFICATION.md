# Razorpay Payment Verification & Controlled Live Plan

**Date:** 25 December 2026 *(Updated post verified `TVphy662FfnKUH` Dashboard inspection)*  
**Scope:** Phase F03 engineering audit, Phase F04 18-scenario matrix, and Phase F05 controlled live verification plan  
**Live Provider Status:** Test-Mode order/capture/webhook **`Verified`** · Test-Mode refund **`Ticket #22458275 Closed — Needs Fresh Pre-Settlement Test Balance`** · Live Mode **`Blocked (Website Not Submitted/Approved; + Generate Key Disabled; 0 Live Webhooks)`**

> **Live Mode Blocker Discovered 25 Dec 2026 (Dashboard `TVphy662FfnKUH`):** Although `easy.razorpay.com/onboarding/activated` shows KYC approved, the Live Dashboard reads **`0 / 3 COMPLETED`**, **`Account Access: Limited`**, and **`Business website detail` (`Skipped` during onboarding)**. **`+ Generate Key` is DISABLED** until `https://algotech-website.pages.dev` is submitted and approved by Razorpay. Live webhooks: **`0`**. Settlement schedule: active **`T+2` (`0%` fee)**.

---

## 1. Phase F03 — Engineering Controls Verified (`Passed`)
- Server-side order reservation (`reserve_razorpay_order` RPC) before calling Razorpay Orders API.
- Minor-unit integer arithmetic (`INR` → paise); negative, zero, fractional, string, and over-balance amounts rejected server-side (`400`/`409`).
- Constant-time HMAC-SHA256 verification on both Checkout callback (`/api/payments/verify`) and raw webhook body (`/api/webhooks/razorpay`, `256 KiB` cap).
- Replay-safe deduplication (`webhook:v2:<sha256>`) and atomic `reconcile_razorpay_event` RPC (`service_role` only).
- Strict environment isolation: `resolveRazorpayRecoveryCredentials` blocks `rzp_live_*` unless `RAZORPAY_LIVE_RECOVERY_ENABLED === 'true'` **and** `PUBLIC_PORTAL_URL` is a clean non-preview `https:` origin.
- Zero trust in client-supplied payment amounts, currencies, or success flags; ownership validated server-side.

---

## 2. Phase F04 — 18-Scenario Payment Test Matrix

| # | Scenario | Automated Test Status | Live Razorpay Provider Status | Evidence |
| --- | --- | --- | --- | --- |
| 1 | Successful payment | `Passed` | `Verified (Test Mode)` | Real `order_UDw38IFbcLBhY0` / `pay_UDwYEpkohXXvNC` (`INR 100.00`, captured, receipt generated) |
| 2 | Failed payment | `Passed` | `Not Tested` | Webhook & reconciliation guards verified in unit/RPC suite |
| 3 | Cancelled checkout | `Passed` | `Not Tested` | Unpaid invoice remains `issued`, `paid_minor = 0` (`create-order` / `verify`) |
| 4 | Invalid payment signature | `Passed` | `Verified (Worker 401)` | `tests/paymentMatrixComplete.test.ts` (`400`) + live Worker unsigned POST `401` |
| 5 | Duplicate payment callback | `Passed` | `Not Tested` | Idempotent reservation & verify guards |
| 6 | Duplicate webhook delivery | `Passed` | `Verified (Test Mode)` | Prior replay returned `deduplicated: true` + `tests/razorpayRefundWebhook.test.ts` |
| 7 | Incorrect payment amount / currency | `Passed` | `Not Tested` | `tests/paymentMatrixComplete.test.ts` rejects underpayment (`100` vs `10000`) & over-balance |
| 8 | Unauthorized payment access (IDOR) | `Passed` | `Verified (Gate 2/4)` | Cross-client `create-order` (`403`), `GET /api/payments/[id]` (`403`), invoice PDF (`403`) |
| 9 | Full refund | `Passed (Simulated)` | **`Blocked (#22458275)`** | Simulated `razorpayRefundWebhook.test.ts` + local PG `11/11` (20 Dec); real provider `refunds: 0` |
| 10 | Partial refund | `Passed (Simulated)` | `Not Tested (Blocked)` | Simulated `razorpayRefundWebhook.test.ts` + local PG `11/11` (20 Dec) |
| 11 | Duplicate refund request | `Passed (Simulated)` | `Not Tested (Blocked)` | Raw-body SHA-256 dedup prevents double-refund |
| 12 | Refund failure | `Passed (Simulated)` | `Blocked (#22458275)` | `refund.failed` preserves captured payment & does not downgrade processed refunds |
| 13 | Refund status synchronization | `Passed (Simulated)` | `Blocked (#22458275)` | `refund.created` pending keeps paid balance; `refund.processed` transitions balance |
| 14 | Invoice reconciliation | `Passed` | `Verified (Capture Only)` | `ALG-G4TEST-100INR` shows `paid_minor: 10000`, `refunded_minor: 0` |
| 15 | Payment timeout | `Passed` | `Not Tested` | `tests/paymentMatrixComplete.test.ts`: `AbortError` → `503 PAYMENT_RECONCILIATION_REQUIRED` |
| 16 | Network interruption | `Passed` | `Not Tested` | Fail-closed `503` holds reservation without falsely marking invoice paid |
| 17 | Unauthorized admin refund / recovery | `Passed` | `Not Tested` | `tests/paymentMatrixComplete.test.ts`: client role calling `/api/admin/payments` → `403` |
| 18 | Test & Live environment isolation | `Passed` | `Verified` | `rzp_live_` rejected on Preview and when `RAZORPAY_LIVE_RECOVERY_ENABLED=false` |

---

## 3. Phase F05 — Controlled Live Payment Verification Plan *(REQUIRES EXPLICIT FOUNDER APPROVAL)*

> **DO NOT execute until Gate 4 Test-Mode refund (`#22458275`) is resolved, Live website approval is confirmed, and Chetan Aagle grants explicit written approval.**

| Parameter | Proposed Specification |
| --- | --- |
| **Test Amount** | **`INR 10.00` (1000 paise)** — smallest practical meaningful live smoke transaction |
| **Expected Transaction Charge** | Domestic Razorpay Standard MDR ~`2%` + `18%` GST ≈ **`INR 0.24`** *(exact rate per founder's Live dashboard fee schedule)* |
| **Refund Implication** | Full `INR 10.00` refund requested after verifying capture & webhooks; **gateway fee (~`INR 0.24`) is typically non-refundable** on live transactions |
| **Payment Method** | Founder-authorized UPI or card via Razorpay Live Checkout |
| **Verification Steps** | 1. Create synthetic internal live invoice (`ALG-LIVE-SMOKE-10INR`). 2. Initiate Checkout from authenticated client test account. 3. Confirm `captured` status, HMAC signature, live signed webhooks (`payment.authorized`, `payment.captured`, `order.paid`), receipt PDF, and minor-unit invoice balance. 4. Execute **one** full `INR 10.00` refund and verify `rfnd_...` + `refund.created`/`refund.processed` webhooks + final `refunded` invoice balance. |
| **Expected Evidence** | Real `order_...`, `pay_...`, `rfnd_...`, immutable `public.payment_events` entries, receipt & refunded invoice PDF, segregated in `production_segregated_entities` afterward so live revenue totals remain `INR 0.00` |
| **Rollback / Abort** | Do not retry failed calls; keep `RAZORPAY_LIVE_RECOVERY_ENABLED=false` unless needed; retain all immutable audit records |
