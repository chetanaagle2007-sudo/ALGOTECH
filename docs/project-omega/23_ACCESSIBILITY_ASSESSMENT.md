# Phase IV accessibility assessment

**6 December 2026 update.** Current Chrome checks passed for main landmarks, named headings, reduced motion, example 200% reflow, dialog focus and the Contact skip link. Native screen-reader review remains open. [Current release evidence and owner actions](COMMERCIAL_LAUNCH_HANDOVER.md)

WCAG 2.2 AA is the target. The local Chrome harness covers route rendering and overflow, mobile navigation and drawer focus restoration, first skip-link focus, reduced-motion emulation, visible field labels, dialog dismissal, mobile invoice and directory actions, desktop invoice table focus, and disabled billing input behavior. Visual inspection checks information order and action discoverability independently of DOM overflow. Project, proposal and invoice create forms use native summary disclosures. Profile inputs use explicit current and new password autocomplete attributes and announce the outcome.

Chrome's accessibility tree exposed a main landmark and a named heading on the representative public and signed-in pages. Manual screenshot inspection covered the major client and administrator modules. This automated tree probe did not verify an entire screen-reader journey.

The harness checks representative application controls at 200% CSS zoom on a 640 px browser viewport and separately exercises the nine ordinary responsive widths. This is a controlled layout approximation of browser-level zoom. It does not certify native browser-menu zoom, whole-page text resize, every reflow boundary, or assistive technology behavior. No full automated WCAG scanner or screen reader was run. Phase III sampled contrast ratios still apply to unchanged colors. See the [Phase III visual review](21_PHASE_III_VISUAL_TRANSFORMATION.md).

Manual follow-up with owner-approved Preview includes native 200% browser zoom, forced colours, full keyboard traversal at 320–430 px, screen-reader announcements across all errors, and dense realistic data. Monitor the remaining wider admin finance tables and long project document names.
