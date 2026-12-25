# Razorpay Refund Investigation Report

**Updated:** 25 December 2026 *(Post Read-Only Verified Dashboard Inspection — Merchant `TVphy662FfnKUH`)*  
**Support Ticket:** **`#22458275` — `Closed` (`Resolved` by Razorpay Support)**  
**Status:** **`Root Cause Verified — Fresh Test-Mode Payment + Pre-Settlement Refund Required`**

---

## 1. Preserved Transaction Evidence (Verified via API + Dashboard, 25 Dec 2026)

| Field | Razorpay Test Mode (`TVphy662FfnKUH` / `acc_TVphy662FfnKUH`) | Hosted Supabase (`xmcakbwypqgccwrghjqd`) |
| --- | --- | --- |
| **Order ID** | `order_UDw38IFbcLBhY0` (`paid`, `10000` paise, `amount_due: 0`) | Linked to `ALG-G4TEST-100INR` |
| **Payment ID** | `pay_UDwYEpkohXXvNC` (`captured`, `₹100.00`, 19 Dec 2026 8:17 PM IST, fee `₹2.00`) | `48ac684f-0280-414e-bdb1-1a2da9045e04` (`RCPT-48ac684f-0280-414e-bdb1-1a2da9045e04`) |
| **Invoice** | — | `ALG-G4TEST-100INR` (`status: "paid"`, `total_minor: 10000`, `paid_minor: 10000`, `refunded_minor: 0`) |
| **Webhook Events** | `UDvWQF0J8A6KwC` (`Enabled`, 7 events, updated 19 Dec 7:37 PM IST) | `5` immutable rows (`signature_verified: true`) |
| **Refunds** | **`0` issued** (`Issue refund` button enabled on page — **NOT clicked**) | **`0` rows** (nothing fabricated) |
| **Settlement** | **`setl_UF0nm40q1oL0nv`** (`Processed`, **22 Dec 2026, 1:05 PM IST**, net **`₹98.00`**, UTR `dcl2hf9q7kqc716u1al0`, schedule **`T+2`**) | Not tracked in app ledger |
| **Test Mode Balance** | **`₹0.00`** *(net `₹98.00` already swept by `T+2` settlement)* | — |

---

## 2. Ticket `#22458275` Resolution & Confirmed Root Cause
- **Created:** `Sat, Dec 19, 2026, 09:28 PM IST` | **Status:** **`Closed` (`Resolved`)** | **Latest Reply:** ~5 days ago.
- **Razorpay Support Finding:** In **Test Mode**, refunds can only be processed when sufficient **test balance** is available in the Test Mode account (**settlement balance does not apply**). Razorpay suggested creating a **new Test Mode payment** (e.g., `₹1,000`, or sufficient captured balance) and retrying the refund on that payment **before `T+2` auto-settlement sweeps the Test Mode balance back to `₹0.00`**.
- **Conclusion:** This is a **Razorpay Test-Mode balance mechanic**, NOT a defect in ALGOTECH's webhook/reconciliation code (which passed `razorpayRefundWebhook.test.ts` and `paymentMatrixComplete.test.ts`).

---

## 3. Recommended Resolution Path (Requires Explicit Founder Approval)
- **Mission 04 Authorized Order Ready (`25 Dec 2026`):** Synthetic invoice **`ALG-M4TEST-1000INR`** (`1000dbc1-7cfb-48bc-8e3c-58f06d24d5d7`), payment row **`6bd58e27-189e-42e3-a13e-ac5dc65c9a65`**, order **`order_UG9brVY6zpx2VC`** (`INR 1,000.00` / `100000` paise, `rzp_test_`, merchant `TVphy662FfnKUH`, `status: "created"`, `attempts: 0`). Local Test Checkout server (`http://127.0.0.1:49173/`) is **live with the official Razorpay Test Checkout modal open**. Browser agent paused at payment iframe (`PAYMENT_REQUIRED` rule) — awaiting **1 single founder Test Card click** (`4111 1111 1111 1111` / `12/30` / `123` → `Success`) so capture, balance, and immediate full `INR 1,000.00` refund can execute automatically.
- When founder approves: execute **1** controlled fresh Test Mode checkout (`rzp_test_`, e.g., `₹1,000.00` per Razorpay support's example — zero real money!) on a synthetic invoice, verify capture & webhooks, and immediately execute **1** full Test Mode refund **before `T+2` settlement sweeps the balance**, verifying real `rfnd_...` + live signed `refund.created` / `refund.processed` webhooks reconciled in `xmcakbwypqgccwrghjqd`.
