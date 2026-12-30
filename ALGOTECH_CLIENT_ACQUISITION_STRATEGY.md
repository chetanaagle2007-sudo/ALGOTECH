# ALGOTECH Technologies — Client Acquisition Strategy & Lead Pipeline Design

**Date:** 30 December 2026  
**Execution Status:** **`PREPARED — AWAITING APPROVAL`** *(Zero outreach emails or LinkedIn messages sent automatically)*  
**Sender Identity (when approved):** Chetan Aagle · `chetanaagle2007@gmail.com` · Pune, Maharashtra, India

---

## 1. Ethical Acquisition Principles

- Contact only businesses with genuine public business channels and relevant software/automation fit.
- No scraping private personal contacts, no purchased email lists, no mass spam blasts, and zero fabricated case studies.
- Every outbound message must be short, specific to the business sector, transparent about ALGOTECH's independent status, and easy to decline.
- **No unsolicited outreach has been dispatched.** All 25 prospects in `ALGOTECH_QUALIFIED_PROSPECTS.csv` await explicit founder review and approval.

## 2. Outreach Templates

### 2.1 Education & Training Institutes
- **Subject:** Student notes hub & admission enquiry portal idea for `[Institute]`
- **Body:**
  > Hi `[Name/Team]`,
  >
  > I’m Chetan Aagle, founder of **ALGOTECH Technologies** in Pune. I built a live multi-subject study workspace (**Notsopedia**: `https://notsopedia.vercel.app/`) to simplify mobile note discovery and AI-assisted revision.
  >
  > If `[Institute]` is looking to streamline student resource access, admission enquiries, or batch follow-ups beyond scattered messaging groups, I’d be glad to share a lean architecture outline. Details: `https://algotech-website.pages.dev/industries/education-and-training`
  >
  > No pressure—just reply if worth a brief chat, or let me know if I should skip follow-ups.
  >
  > Best,  
  > Chetan Aagle · ALGOTECH Technologies · `chetanaagle2007@gmail.com`

### 2.2 Engineering, Fabrication & Industrial Automation SMEs
- **Subject:** RFQ / revision tracking & workflow automation for `[Company]`
- **Body:**
  > Hi `[Name/Team]`,
  >
  > Reaching out from **ALGOTECH Technologies** in Pune. We design lightweight internal web software for technical SMEs—RFQ & quotation tracking, drawing revision vaults, inspection logs, and safe attachment triage (related open-source demo: `https://algotech-website.pages.dev/projects`).
  >
  > If your team still coordinates RFQs or job cards through email chains and spreadsheets, happy to walk through a practical, low-overhead software option: `https://algotech-website.pages.dev/industries/engineering-and-manufacturing`
  >
  > Best,  
  > Chetan Aagle · `chetanaagle2007@gmail.com`

### 2.3 Professional Services (CA, Legal, Architecture, Consulting)
- **Subject:** Secure client portal & document workflow option for `[Firm]`
- **Body:**
  > Hi `[Name/Team]`,
  >
  > I run **ALGOTECH Technologies** in Pune. We engineer role-isolated client portals—onboarding checklists, private document vaults, proposal approvals, and milestone tracking—so partners spend less time chasing email attachments.
  >
  > Overview: `https://algotech-website.pages.dev/industries/professional-services`  
  > Happy to share a brief scope checklist if this is on your roadmap this quarter.
  >
  > Best,  
  > Chetan Aagle · `chetanaagle2007@gmail.com`

### 2.4 Polite Follow-Up (Once Only — After 7 Days)
> Hi `[Name/Team]`,  
> Following up briefly on my note last week regarding custom software / workflow portals for `[Company]`. If now isn’t the right time, no worries at all—I won’t clutter your inbox. You can always reach me directly or submit a scoped brief at `https://algotech-website.pages.dev/quote`.  
> Best, Chetan Aagle

## 3. Discovery Consultation Script (20 Minutes)

1. **Context (3 min):** Confirm company role, daily users, and current tools (spreadsheets, email, SaaS, ERP).
2. **Bottleneck (5 min):** What single repeating workflow slows the team down or causes avoidable rework today?
3. **Boundaries & Security (4 min):** Sensitive data types, roles/permissions, existing APIs, and required human approvals.
4. **Build-vs-Buy Check (3 min):** State honestly if off-the-shelf SaaS + light integration beats a custom build.
5. **Scope & Next Steps (5 min):** Target timeline, currency (`INR`/`USD`/`EUR`/`GBP`), and commit to sending a written phase-1 milestone proposal (no verbal price guessing).

## 4. Phase L — Lead Management Pipeline Design

### Current Live State (Preserved Unchanged)
- `functions/api/admin/enquiries.ts` currently validates status transitions against `['new', 'under_review', 'converted', 'archived']` via RPC `update_portal_enquiry`.
- Public Production stays fail-closed `503` on portal/admin APIs until separate Track A2 (`Approval B`/`C`) cutover. No destructive database migration was applied.

### Proposed 10-Stage Expansion (Ready for Track A2 Migration)

| # | Proposed Stage | Maps From Current Enum | Exit Criteria |
|---|---|---|---|
| 1 | `new_lead` | `new` | Enquiry received via `/quote`, `/contact`, or approved referral |
| 2 | `qualified` | `under_review` | Real problem, reachable owner, realistic scope fit confirmed |
| 3 | `contacted` | `under_review` | First discovery response sent by founder |
| 4 | `discovery_scheduled` | `under_review` | 20-min scoping call booked |
| 5 | `proposal_drafting` | `under_review` | Architecture notes, milestones & estimate drafted |
| 6 | `proposal_sent` | `under_review` | Versioned proposal delivered to prospect |
| 7 | `negotiation` | `under_review` | Scope, timeline, or payment milestones adjusted |
| 8 | `won_converted` | `converted` | Proposal approved; client onboarded to portal |
| 9 | `nurturing_later` | `archived` | Valid fit, deferred to future quarter (with follow-up date) |
| 10 | `closed_lost` | `archived` | Not a fit / declined / no response after 1 follow-up |

*Implementation path:* Add a nullable `pipeline_stage TEXT` column + audit history table in a future migration during Track A2 **without** breaking the existing 4-value `status` enum.
