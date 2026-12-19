# Live portfolio verification

**6 December 2026 update.** The candidate includes the six portfolio images. Current Chrome checks passed for cover and gallery loading and keyboard operation. The historical third-party site observations below retain their original scope. [Current release evidence and owner actions](COMMERCIAL_LAUNCH_HANDOVER.md)

Both deployment URLs and both public GitHub repository pages were checked in a fresh Chrome profile. Notsopedia and the GitHub links returned HTTP 200. The Streamlit demo initially displayed its inactivity screen. After waking it, the application rendered and accepted an independently generated, blank, one-page PDF. It showed findings tabs and reported no indicators for that sample. This test does not establish malware detection accuracy.

| Project | Live evidence | Source evidence and remaining limits |
| --- | --- | --- |
| Notsopedia | Guest study hub, multi-subject notes, subject controls, catalog navigation, AI Tutor interface, AI Workspace guest view, sign-in dialog, responsive views, manifest and active service worker | React, TypeScript, Vite, Tailwind, Express, Supabase and PptxGenJS. The pinned source includes administration, document reading/attachments, PowerPoint export and MIND-AI/Gemini integration. Tutor prompts and cross-device workspace history require sign-in. Model responses, which provider answers, account and administration operations, presentation export and offline use were not verified end to end. |
| PDF Malware Analysis Toolkit | Streamlit upload UI on desktop and mobile. Blank synthetic PDF processed with findings tabs visible. | Python, pikepdf and Streamlit. Source implements structural inspection and heuristic indicators, text report download in the UI and CLI JSON output. Calibration and malicious samples were outside this verification. |

The current repository and deployment were verified separately. The exact deployed commits were not established. [Notsopedia source reviewed](https://github.com/chetanaagle2007-sudo/notsopedia-vercel/tree/43517865c36f5db55dde60125ae78f768c386d76) · [PDF toolkit source reviewed](https://github.com/chetanaagle2007-sudo/PDF_Malware_Analysis_New/tree/4c19fe562ca4fce08aa5fdda2aa9c0cfd3f4c49d)

## Captures

All assets are genuine live Chrome captures compressed as WebP, stored under `public/images/projects/`. No signed-in view, credentials or user submissions were used. The Streamlit captures are clipped to the application area to exclude the account avatar. The sample itself is not included in the repository.

| File | Source view |
| --- | --- |
| `notsopedia/notsopedia-desktop.webp` | Notsopedia homepage guest study hub at 1440 px |
| `notsopedia/notsopedia-mobile.webp` | Same guest hub at 390 px |
| `notsopedia/notsopedia-workspace.webp` | Guest AI Workspace reached from the homepage, 1440 px |
| `pdf-malware-analysis/pdf-malware-analysis-desktop.webp` | Streamlit demo upload at 1440 px |
| `pdf-malware-analysis/pdf-malware-analysis-mobile.webp` | Same upload view at 390 px |
| `pdf-malware-analysis/pdf-malware-analysis-synthetic-result.webp` | Streamlit findings after uploading a blank synthetic PDF, 1440 px |

## Changed files

- `src/data/projects.ts`, `src/pages/ProjectsPage.tsx`, `src/pages/HomePage.tsx`
- `src/components/projects/ProjectLinks.tsx`, `ProjectPreviewGraphic.tsx`, and `ProjectModal.tsx` in the same directory
- Six WebP images listed above
- `tests/prerenderOutput.check.mjs`, `tests/browserResponsive.mjs`
- This report

No environment, payment, hosted infrastructure, third-party repository or unrelated application module changed.
