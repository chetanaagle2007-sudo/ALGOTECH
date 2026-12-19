# Final local release checklist

**6 December 2026 real-stack update.** Real local integration passed for the compiled Worker, Auth, persisted client and administrator workflows and private Storage. [Integration evidence and current release gates](COMMERCIAL_LAUNCH_HANDOVER.md)

- [x] Confirmed branch and baseline, preserved prior changes and historical migrations.
- [x] Prevented invoice duplicate activation while in flight and corrected misleading confirmation wording.
- [x] Added paused-outbound regressions that prevent provider calls, claims and reservations.
- [x] Verified synthetic server key/end-user token separation.
- [x] 62 automated tests, TypeScript, lint, build, static artifacts, npm audit and both Git diff checks passed.
- [x] Chrome matrices passed across all nine requested widths with targeted keyboard, accessibility and mock workflow checks.
- [ ] Owner-approved protected Preview, Auth inbox delivery and recovery, tenant isolation, live Storage API verification, Brevo receipt, and Razorpay Test Mode reconciliation.
- [ ] Verify native zoom and full assistive-technology access with realistic synthetic records.
- [ ] Owner approval for staging, commits, releases, provider changes and production promotion.

Local status is a candidate for owner-controlled hosted verification. See the [Phase IV engineering notes](22_PHASE_IV_FINAL_ENGINEERING.md), [compatibility decisions](24_AUTHENTICATION_COMPATIBILITY.md) and [exact release file manifest](16_RELEASE_FILE_MANIFEST.md). Production remains NO-GO.
