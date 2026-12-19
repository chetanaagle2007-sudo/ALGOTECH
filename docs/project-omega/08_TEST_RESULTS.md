# Test results

**6 December 2026 real-stack update.** The affected isolated run passed 27 of 27 Node tests, TypeScript and five PostgreSQL rollback scripts. The real-stack API and Auth evidence is in the commercial handover. [Integration evidence and current release gates](COMMERCIAL_LAUNCH_HANDOVER.md)

## Phase IV

62 automated tests, TypeScript, lint, build, static artifact checks, npm audit and both Git diff checks passed. Final Chrome covered 24 public and authentication routes and 19 mock workspace scenarios at nine widths. The browser additionally checked the billing guard, client-directory retry, password payload and payment refresh. See [Phase IV engineering and timings](22_PHASE_IV_FINAL_ENGINEERING.md).

## Phase III

59 automated tests, TypeScript, lint, build, static artifacts and both Git diff checks passed. Public Chrome covered 24 routes and signed-in Chrome covered 19 synthetic scenarios, both across all nine requested widths. See the [Phase III visual transformation report](21_PHASE_III_VISUAL_TRANSFORMATION.md) for the comparative evidence, accessibility checks and performance observations.

## Phase II

- PASS. 59 automated tests, TypeScript, lint, build and static artifact checks. Output is 18 public pages, 25 private shells and a custom 404. npm audit returned zero advisories.
- PASS. Chrome public matrix covered 24 routes × nine widths, with passing service preselection, portfolio case content and dialog focus. No render or overflow findings.
- PASS. Chrome synthetic workspace matrix covered 19 routes × nine widths with no render, overflow or unexpected mock API findings. Enquiry retry and pagination, read-only outbox review and client summary retry passed.
- Owner previously verified PostgreSQL 17.12 and the installed 26-migration chain. Phase II did not rerun SQL or use hosted services.
- PASS. Both Git diff checks, staged diff preservation and a targeted output scan. No source maps or recognized privileged Supabase keys were found in the 48 emitted JavaScript files.

## Phase I reference

| Check | Outcome |
| --- | --- |
| Automated regression | PASS, 58 tests |
| Production build | PASS, with 9 public routes, 25 portal shells and a custom 404 |
| TypeScript and ESLint | PASS |
| Static artifact regression | PASS, route titles, canonical URLs, markup, form inertness, private shells and sitemap |
| npm registry dependency audit | PASS, zero reported vulnerabilities |
| PostgreSQL 18.4 on loopback | PASS, migrations 0001–0026, payment rollback and concurrent reservation, message/proposal rollback, enquiry persistence, draft invoice visibility, document delivery and project work plan fixtures |
| Public Chrome | PASS, 15 routes × 9 widths, no measured overflow or failed render. Keyboard navigation and dialog focus return passed. Local server returned 200 for generated entry files and 404 for an unmatched URL. |
| Signed-in Chrome | PASS, 19 entries × 9 widths. No measured overflow, failed render or unexpected mock API calls. Covered portal drawer, document history, version-bound proposal response, invoice table focus, message submission, milestone editing, payment recovery form, notification changes, NDA submission, API failure and client denial from the admin shell. |
| Build output exposure check | PASS, no source maps and no recognized privileged Supabase key formats in the 47 JavaScript files. This pattern check does not certify secret-free configuration. |
| Git | PASS, both diff checks and staged diff preservation |
| Hosted providers | BLOCKED, no hosted actions in this pass |
| Full customer lifecycle | NOT TESTED across real providers |
| Accessibility conformance and field performance | NOT TESTED |

Commands run from the repository root included `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run test:static`, `npm audit --audit-level=low`, both tracked and cached `git diff --check`, `powershell.exe -NoProfile -ExecutionPolicy Bypass -File tests/paymentLocalConcurrency.ps1`, and `node tests/browserResponsive.mjs '<Chrome executable>'` with and without `--portal`. Existing screenshots and earlier dual-browser findings remain in the release handover. The first Chrome attempt selected the static project button before the page was interactive. The harness now waits for React to replace the prerendered document, and the rerun passed.
