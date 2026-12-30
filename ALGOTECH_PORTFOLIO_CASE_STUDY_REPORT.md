# ALGOTECH Technologies — Portfolio Case Study Report

**Date:** 30 December 2026  
**Live Source of Truth:** `src/data/projects.ts` & `src/components/projects/ProjectModal.tsx`

---

## 1. Portfolio Classification Standard

Every entry displayed on `/` and `/projects` carries one honest engagement classification:
- `Independent engineering project`
- `Demonstration project`
- `Client project`
- `Commercially released product`
- `Under development`

All fabricated client counts, revenue figures, testimonials, and unauthorized disclosures are strictly prohibited.

## 2. Published Verified Case Studies (2)

### 2.1 Notsopedia (`notsopedia`)
- **Classification:** `Independent engineering project`
- **Status:** Live public demonstration · Source publicly inspectable
- **Live URL:** https://notsopedia.vercel.app/
- **Source Repo:** https://github.com/chetanaagle2007-sudo/notsopedia-vercel
- **Related Service / Industry:** `web-application-development` · `education-and-training`
- **Stack:** React, TypeScript, Vite, Tailwind CSS, Express, Supabase, PptxGenJS
- **Enriched Fields Added (`ProjectModal.tsx`):** `objectives`, `developmentChallenges`, `verifiedTesting` (desktop 1440×1000 & mobile 390×844 guest hub, AI Workspace empty state, manifest/SW check), `securityConsiderations` (guest/admin separation, server-gated AI keys), and `actualOutcomes` (explicitly states no commercial revenue, user count, or institution adoption is claimed).
- **Evidence Assets:** 3 WebP screenshots (`notsopedia-desktop.webp`, `notsopedia-mobile.webp`, `notsopedia-workspace.webp`, each `<150 KB`).

### 2.2 PDF Malware Analysis Toolkit (`pdf-malware-analysis`)
- **Classification:** `Independent engineering project`
- **Status:** Live public demonstration · Source publicly inspectable
- **Live URL:** https://pdfmalwareanalysisnew-fbrkbgddzhyv9wkas2kee7.streamlit.app/
- **Source Repo:** https://github.com/chetanaagle2007-sudo/PDF_Malware_Analysis_New
- **Related Service / Industry:** `custom-software-development` · `engineering-and-manufacturing`
- **Stack:** Python 3, pikepdf, Streamlit
- **Enriched Fields Added (`ProjectModal.tsx`):** `objectives`, `developmentChallenges`, `verifiedTesting` (synthetic blank PDF run verifying findings tabs + desktop/mobile upload layouts), `securityConsiderations` (static structural parsing only, zero payload execution, honest risk-triage framing), and `actualOutcomes`.
- **Evidence Assets:** 3 WebP screenshots (`pdf-malware-analysis-synthetic-result.webp`, `pdf-malware-analysis-desktop.webp`, `pdf-malware-analysis-mobile.webp`, each `<150 KB`).

## 3. Excluded / Held Projects

| Project | Classification | Status | Required Action Before Disclosure |
|---|---|---|---|
| **VS Intelligence** | Client project (separate infrastructure) | **`BLOCKED — OWNER ACTION`** | Excluded entirely from public website, `llms.txt`, screenshots, and marketing copy. Requires **explicit written disclosure approval** from the client before publishing any anonymized or named case study. |

> **Isolation Verification:** Zero code, credentials, screenshots, or data from `VS Intelligence`, `VS Designs`, `Notesopedia` DB (`txuyyazekegdiityhcwi`), or `Aarya Messenger` were modified or exposed during this release.
