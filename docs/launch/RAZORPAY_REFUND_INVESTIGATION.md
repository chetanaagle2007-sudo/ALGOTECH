# Razorpay Refund Investigation Report

**Date:** 25 December 2026  
**Support Ticket:** `#22458275` (expected response: 22 Dec 2026, 13:28 IST)  
**Status:** **`Blocked — External Provider Action & Founder Dashboard Login Required`**

---

## 1. Preserved Transaction Evidence (Verified Read-Only, 25 Dec 2026)

| Field | Live Razorpay API (`rzp_test_`) | Hosted Supabase (`xmcakbwypqgccwrghjqd`) |
| --- | --- | --- |
| **Order ID** | `order_UDw38IFbcLBhY0` (`status: "paid"`, `amount: 10000`, `amount_paid: 10000`, `amount_due: 0`, `attempts: 1`) | Linked to `ALG-G4TEST-100INR` |
| **Payment ID** | `pay_UDwYEpkohXXvNC` (`status: "captured"`, `captured: true`, `amount: 10000`, `amount_refunded: 0`, `refund_status: null`, `fee: 200`, `tax: 0`) | `48ac684f-0280-414e-bdb1-1a2da9045e04` (`RCPT-48ac684f-0280-414e-bdb1-1a2da9045e04`) |
| **Invoice** | — | `ALG-G4TEST-100INR` (`status: "paid"`, `total_minor: 10000`, `paid_minor: 10000`, `refunded_minor: 0`, `currency: "INR"`) |
| **Webhook Events** | `UDvWQF0J8A6KwC` → Preview Worker | `5` immutable rows in `public.payment_events` (`signature_verified: true`) |
| **Refunds** | **`count: 0`, `items: []`** | **`0` rows** (nothing fabricated) |
| **Settlement *(NEW 25 Dec)*** | **`setl_UF0nm40q1oL0nv`** (`amount: 9800`, `status: "processed"`, `fees: 0`, `tax: 0`, `created_at: 1797924925` = **`2026-12-22T07:35:25Z` / `13:05:25 IST`**) | Not tracked in app ledger |
| **Primary Test Balance *(NEW 25 Dec)*** | **`balance: 0`** (`credits: 0`, `refund_credits: 0`, `locked_balance: 0`) | — |

---

## 2. Diagnostic Conclusions
1. **Payment genuinely captured** in Test Mode (`rzp_test_`) — no Live/Test credential mixing occurred in our API requests. (ChatGPT's earlier `@Razorpay` connector returned `"The id provided does not exist"` because Razorpay partitions Test and Live objects.)
2. **No refund exists anywhere** in Razorpay (`count: 0`) or our database (`0` rows).
3. **Why both API & Dashboard rejected refunds earlier:** Prior 6 API calls returned `HTTP 400 BAD_REQUEST_ERROR: "invalid request sent"` (and `/refunds` `404`), and the official Razorpay Test-Mode Dashboard returned `"invalid request sent"` with instant refund disabled due to insufficient balance.
4. **Critical new timeline correlation (25 Dec 2026):** Razorpay **auto-settled** `pay_UDwYEpkohXXvNC` (`INR 100.00` minus `INR 2.00` fee = `INR 98.00`) on **`2026-12-22 13:05:25 IST`** — 23 minutes before the expected Ticket `#22458275` response (`13:28 IST`) — sweeping the primary Test Mode balance back to **`INR 0.00`**.
5. **Browser Dashboard Inspection (25 Dec 2026):** Automated read-only browser navigation to `https://dashboard.razorpay.com` redirected to **`https://accounts.razorpay.com/auth/` (`LOGIN_REQUIRED`)**. No login bypass or credential request was attempted.

---

## 3. Required Next Steps (Zero Blind Retries)
- **Do NOT retry rejected refund API requests** until Razorpay explains/clears the restriction.
- Founder signs in directly at `https://dashboard.razorpay.com`, opens **Support → Ticket `#22458275`**, and shares the latest Razorpay reply (citing **`setl_UF0nm40q1oL0nv`** / **`balance: 0`** if unresolved).
- Once Razorpay confirms standard refund eligibility, run **exactly one** full `INR 100.00` Test Mode refund and verify real `rfnd_...` + live signed webhooks + `ALG-G4TEST-100INR` → `status = 'refunded'`.
