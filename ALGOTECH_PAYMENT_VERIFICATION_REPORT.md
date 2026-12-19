# ALGOTECH Payment Verification Report

**Date:** 19 December 2026  
**Environment:** Razorpay **Test Mode ONLY** (`rzp_test_`) + isolated hosted Supabase (`xmcakbwypqgccwrghjqd`)  
**Gate 4 Verdict:** **`PARTIAL PASS — BLOCKED — PROVIDER ACTION` (Support Ticket `#22458275`)**  
**Live Mode:** **NOT activated.** Zero real-money transactions performed.

---

## 1. Existing Test-Mode Transaction Reconciliation (Preserved Untouched)

| Entity | ID | Status | Details |
| --- | --- | --- | --- |
| **Synthetic Invoice** | `9da4a2f0-366b-4a9c-8d21-17f7876c4f84` (`ALG-G4TEST-100INR`) | `paid` | `total_minor: 10000`, `paid_minor: 10000`, `refunded_minor: 0` (`INR 100.00`) |
| **Razorpay Order** | `order_UDw38IFbcLBhY0` | `paid` | `amount: 10000`, `amount_paid: 10000`, `amount_due: 0`, `attempts: 1`, `orders total: 1` |
| **Razorpay Payment** | `pay_UDwYEpkohXXvNC` | `captured` | `captured: true`, `amount: 10000`, `fee: 200`, `tax: 0`, `amount_refunded: 0`, `refund_status: null`, `method: "card"` (Visa Test Card `1007`) |
| **Hosted Payment Row** | `48ac684f-0280-414e-bdb1-1a2da9045e04` | `captured` | Receipt: `RCPT-48ac684f-0280-414e-bdb1-1a2da9045e04` |
| **Hosted `payment_events`** | `5` immutable rows | All `signature_verified: true` | `payment.authorized`, `payment.captured`, `order.paid`, `client_verify.captured`, replay-dedup `payment.captured` |
| **Active Test Webhook** | `UDvWQF0J8A6KwC` | `active: true` | `https://algotech-razorpay-webhook-preview.chetanaagle2007.workers.dev/api/webhooks/razorpay` (7 events) |
| **Settlements & Refunds** | — | `settlements: 0`, `refunds: 0` | Hosted `public.refunds: []` (nothing fabricated) |

## 2. Post-KYC Refund Verification Result (`2026-12-19`)

Following the owner's report of KYC/activation completion, **one** clean Test-Mode refund request was executed after confirming `GET /v1/payments/pay_UDwYEpkohXXvNC/refunds` returned `count: 0`:

- **Request:** `POST https://api.razorpay.com/v1/payments/pay_UDwYEpkohXXvNC/refund` (`{"amount":10000,"speed":"normal"}`)
- **Response:** `HTTP 400` `{"error":{"code":"BAD_REQUEST_ERROR","description":"invalid request sent","metadata":{},"reason":"NA","source":"NA","step":"NA"}}`
- **Action Taken:** Stopped immediately (zero retries, zero duplicate orders created, zero fabricated refunds). Existing captured payment preserved untouched.
- **Prior Evidence:** Matches earlier 6 API attempts and official Razorpay Test-Mode Dashboard error (`"invalid request sent"`, instant refund disabled due to insufficient balance). **Support Ticket `#22458275` remains the active provider blocker.**

## 3. Isolated Automated Refund Verification *(Simulated — NOT Real Provider Delivery)*

- **`tests/razorpayRefundWebhook.test.ts` (`8/8 PASS`):** Verified `refund.created` (`pending`), partial & full `refund.processed`, `refund.failed` (no downgrade of processed refunds), raw-body SHA-256 replay dedup, HMAC/tamper/JSON/oversize/invalid-field rejections (`401`/`400`), fail-closed `503` on RPC error, ignored non-financial events, and Worker path/method isolation (`404`/`405`).
- **Local PostgreSQL `public.reconcile_razorpay_event` (`BEGIN; ... ROLLBACK;`, `11/11 PASS`):** Verified privilege isolation (`anon=false`, `authenticated=false`, `service_role=true`), capture → pending → failed → partial (`4000`) → full (`6000`) → replay dedup, and over-refund / amount mismatch / pre-capture / conflicting-duplicate exception guards (`0` rows persisted after rollback).
- **Live Mode Recovery Guard:** `resolveRazorpayRecoveryCredentials` added to `functions/_lib/razorpay.ts`, requiring `RAZORPAY_LIVE_RECOVERY_ENABLED === 'true'` **and** clean non-preview `https:` `PUBLIC_PORTAL_URL` before `rzp_live_*` manual admin recovery is permitted.

## 4. Note on ChatGPT `@Razorpay` Lookup
Razorpay strictly partitions Test Mode (`rzp_test_`) and Live Mode (`rzp_live_`). `order_UDw38IFbcLBhY0` and `pay_UDwYEpkohXXvNC` live in **Test Mode** and are confirmed directly against `api.razorpay.com` using `rzp_test_` credentials.
