# ALGOTECH 2.0 — Founder Content & Technical Demo Video Plan

**Date:** 31 December 2026  
**Execution Status:** **`DRAFT ONLY`** *(Reconciles with existing `ALGOTECH_LINKEDIN_30_DAY_CONTENT_PLAN.md` — zero auto-posting, zero unlicensed music or stock assets)*  
**Audio / Visual Policy:** Voiceover by Chetan Aagle + original screen recordings only (silent/voiceover-only; zero copyrighted background tracks).

---

## 1. Four Original Technical Demo Video Scripts (60–90 Seconds Each)

### Script 1 — *"Inside the ALGOTECH Product Hub: Why We Disable Checkout Before Legal Sign-Off"*
- **Screen Flow:** `/products` → `/products/ai-business-management-software` → scroll **Included vs. Excluded** & **Architectural Schematic**.
- **Hook (0–10s):** "Most software pages hide exclusions until after you pay. Here’s how we document an early-stage source-code package honestly."
- **Key Beats:** Show topology (`React` + `TypeScript` + `FastAPI` + `PostgreSQL 17 + pgvector` + `Tauri v2` source), highlight explicit exclusions (no native binaries, no AI keys, no hosting, no client data, no LoRA weights), point to `"Request product details"` CTA.
- **Close:** Invite technical buyers to ask about prerequisites before any commitment.

### Script 2 — *"Notsopedia Live Tour: Multi-Subject Notes Hub on Desktop & Mobile"*
- **Screen Flow:** `https://notsopedia.vercel.app/` (`1440px` → `390px` viewport) → subject filters → empty guest AI Workspace.
- **Hook (0–10s):** "Coaching institutes often bury PDFs across chat groups. Here’s a live independent web build solving mobile note discovery."
- **Key Beats:** Instant filter/search, responsive layout, clean guest/auth separation (never fake live AI answers when guest state is empty).
- **Close:** Link to `/products/notsopedia` & `/industries/education-and-training`.

### Script 3 — *"Static PDF Triage Without Executing Scripts (Python + pikepdf + Streamlit)"*
- **Screen Flow:** Live Streamlit demo with a **synthetic blank PDF only** → findings tabs → open GitHub repo.
- **Hook (0–10s):** "Need a first-pass structural check on a suspicious PDF without opening embedded JavaScript?"
- **Key Beats:** Structural parsing, extracted indicators, CLI JSON/text export paths, **explicit caveat** that heuristic triage never guarantees a file is safe.
- **Close:** Link to `/products/pdf-malware-analysis-toolkit`.

### Script 4 — *"How `?product=` Prefill Keeps Enquiries Clean & Consent-Safe"*
- **Screen Flow:** `/partners` → click `"Start a partnership brief"` → `/quote?service=Custom%20Software&product=agency-partnership` → show currency estimate-preference note & `Privacy & Analytics` footer control.
- **Hook (0–10s):** "Clean procurement starts with zero surprise scope and zero hidden analytics."
- **Key Beats:** Show prefill banner, brief readiness meter, `Reject Analytics` / `Accept Analytics` parity, fail-safe copy/mailto fallback.

---

## 2. Fifteen Original Draft Post Ideas (Owner Review & Manual Publish)

| # | Format | Core Topic / Hook | Canonical Link |
|---|---|---|---|
| 1 | Launch | Introducing the ALGOTECH Product Hub — transparent licensing, zero fake urgency | `/products` |
| 2 | Founder Note | Why we label an early-stage source package "pre-revenue & checkout disabled" | `/products/ai-business-management-software` |
| 3 | Architecture | Separating web + FastAPI + PostgreSQL 17 `pgvector` cleanly for buyer handovers | `/products/ai-business-management-software` |
| 4 | Honesty | Tauri v2 source code vs compiled native desktop binaries — why buyers should ask | `/products/ai-business-management-software` |
| 5 | Case Study | What `Notsopedia` actually proves (and what it deliberately does NOT claim) | `/products/notsopedia` |
| 6 | Security | Why static PDF triage is a human helper, never an antivirus guarantee | `/products/pdf-malware-analysis-toolkit` |
| 7 | Agency B2B | Solo founder-led delivery vs opaque agency layers (honest capacity) | `/partners` |
| 8 | AI Ops | Human-in-the-loop AI automation: deterministic rules first, LLMs second | `/insights/ai-automate-business-operations` |
| 9 | Build vs Buy | Custom CRM vs ready-made SaaS: 4 signs spreadsheets took over | `/insights/custom-crm-vs-ready-made-crm` |
| 10 | Scoping | Five operational signals it’s time for custom internal software | `/insights/when-a-business-needs-custom-software` |
| 11 | Industry | Coaching institutes: unifying scattered PDF groups into structured portals | `/industries/education-and-training` |
| 12 | Industry | Precision engineering SMEs: cleaner RFQ & drawing revision tracking | `/industries/engineering-and-manufacturing` |
| 13 | Privacy | Running GA4 (`Basic Consent Mode v2`) with zero pre-consent scripts or PII leaks | `/support#trust-boundaries` |
| 14 | SEO / GEO | Allowing AI search retrieval bots while opting out bulk model training crawlers | `/robots.txt` |
| 15 | Procurement | How to write a 3-paragraph software brief for an honest INR/USD/EUR/GBP estimate | `/quote` |

> *Overlap note:* Combine Posts #8–#12 directly with `ALGOTECH_LINKEDIN_30_DAY_CONTENT_PLAN.md` rather than double-posting.
