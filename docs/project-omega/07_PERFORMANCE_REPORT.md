# Performance report

**6 December 2026 update.** Median local first paint was 92 ms on Home and 100 ms on Services over three intercepted-asset loads each. Hosted cold mobile measurements remain open. [Current release evidence and owner actions](COMMERCIAL_LAUNCH_HANDOVER.md)

| Artifact | Build measurement |
| --- | --- |
| Homepage HTML | 71,858 bytes raw / 11,166 bytes gzip |
| Other public HTML | 18,451–71,198 bytes raw / 4,454–9,437 bytes gzip |
| Entry JavaScript | 73.92 kB / 23.44 kB gzip |
| Homepage route chunk | 17.72 kB / 5.10 kB gzip |
| App CSS | 51.44 kB / 9.80 kB gzip |

The table records the Phase I artifact baseline. Phase II emitted 73,797 bytes HTML / 11,749 bytes gzip for home, 74.15 kB / 23.54 kB gzip for the JS entry, 19.31 kB / 5.62 kB gzip for the homepage chunk and 54.15 kB / 10.25 kB gzip for CSS. These raw and gzip measurements exclude vendor chunks. They indicate a modest increase in shipped bytes.

A headless Chrome run on Windows against the final loopback build, with no explicit network or CPU throttling, reported at 320 px: home response start 8 ms, DOM interactive 46 ms and first contentful paint 292 ms. Website-service detail measured 5/18/84 ms. The quote paint entry was unavailable on this pass. At 1440 px, home measured 6/24/116 ms and quote 8/27/84 ms. These single observations include local scheduling and browser cache effects. A same-condition before-and-after timing comparison was unavailable because the saved pre-change build could not be opened from the browser runner. Core Web Vitals and representative mobile performance are NOT TESTED.

In Preview, run at least three cold mobile browser performance measurements for home, services and quote, save the median and compare with the existing deployment under the same settings. Record LCP, INP where interaction data exists, CLS, bytes transferred and cache state.
