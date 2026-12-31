# ALGOTECH 2.0 — Product Release & Gate Matrix

**Date:** 31 December 2026  
**Policy:** Direct self-serve checkout stays **`DISABLED`** on the ALGOTECH website until **every** applicable ownership, rights, legal, technical, and payment-gateway gate passes with owner sign-off.

---

## 1. Published Product Entries (`/products/:slug`)

| Product | Route | Ownership | Verified Evidence | Unverified / Excluded | Rights / License Gate | Payment / Listing Status | Website Checkout |
|---|---|---|---|---|---|---|---|
| **ALGOTECH AI Business Management Software** | `/products/ai-business-management-software` | ALGOTECH-owned separated commercial package (zero client data/branding) | Owner-reported separated buyer package passed PostgreSQL 17 + pgvector migration, local auth/role/tenant isolation, synthetic CRUD, frontend build & backend tests | Early-stage, pre-revenue, not fully production-ready; native desktop binaries excluded (Tauri v2 source unverified); AI keys, hosting, maintenance, deployment, private data & proprietary LoRA weights excluded | Proposed non-exclusive commercial license — **final owner-approved license PENDING** | **Payhip (`FKzot`):** Blocked by Cloudflare `HTTP 403` anti-bot wall (`UNVERIFIED`). **Fiverr (`521735078`):** Publicly readable (`USD 1,000` metadata / ₹98,506.26 INR); tags mention `"Desktop Application"` & `"PyTorch"` — owner check required | **`DISABLED`** (`Request product details` / `Ask about licensing` only) |
| **Notsopedia** *(verified spelling)* | `/products/notsopedia` | ALGOTECH independent engineering build | Live HTTP `200` (`notsopedia.vercel.app`), verified public GitHub repo, 3 WebP screenshots (`1440×1000`, `390×844`) | No commercial revenue, user count, or institute adoption claimed; public AI Workspace shows empty guest state | Public demo / open repo; custom institute adaptation scoped per written brief | No paid marketplace listing | **`DISABLED`** (Custom adaptation enquiry only) |
| **PDF Malware Analysis Toolkit** | `/products/pdf-malware-analysis-toolkit` | ALGOTECH independent engineering build | Live Streamlit demo tested with synthetic blank PDF, public Python/pikepdf repo, 3 WebP screenshots | Static heuristic triage ONLY — never guarantees file safety; no confidential uploads or AV/EDR certification | Public demo / open repo; custom workflow adaptation scoped per written brief | No paid marketplace listing | **`DISABLED`** (Custom tooling enquiry only) |

## 2. Candidate Products (`/products` Listing Only — No Dedicated URLs)

| Candidate | Category | Current Status | Sale Readiness | Rights / Asset Notes |
|---|---|---|---|---|
| **Aarya Messenger** | Development / portfolio reference | Separate project — untouched | **NOT FOR SALE** | Excluded from public source archives and screenshots |
| **SafeAI Wallet API** | AI research & experiment | Early development concept | **NOT FOR SALE** (enquiry only) | Zero financial compliance or production SLA claims |
| **3D Furniture Showroom** | Interactive visualization concept | Concept / prototype exploration | **NOT FOR SALE** (enquiry only) | Zero unlicensed third-party 3D models hosted |

## 3. Release Promotion Checklist (Before Any Product Checkout CTA Opens)

- [ ] Owner confirms exact ownership of 100% of code, dependencies, and media assets in buyer package (zero third-party/client leftovers).
- [ ] Final non-exclusive commercial license text reviewed and approved by owner (ideally with qualified legal counsel for cross-border sales).
- [ ] Payment gateway & payout currency verified end-to-end (Payhip/Razorpay/Fiverr).
- [ ] Public listing wording, tags, price, exclusions, and refund terms match the website word-for-word.
- [ ] Separate written owner **GO** recorded for enabling direct checkout.
