# Implementation and remaining sequence

**6 December 2026 real-stack update.** Real local integration passed. Engineering can proceed with hosted checks after protected Preview authorization. [Integration evidence and current release gates](COMMERCIAL_LAUNCH_HANDOVER.md)

1. PASS locally. Preserve the current role-aware workspaces and migration chain. Add production HTML for public routes, explicit portal entry files and a real 404 artifact.
2. PASS locally. Add environment validation, safe sign-in errors and generated output regression checks.
3. PASS, owner-reported. PostgreSQL 17.12 on hosted and the local compatibility harness passed. All 26 hosted migration checksums match. Phase II adds no migrations.
4. BLOCKED. Approve a protected Preview and named synthetic accounts for one administrator and two independent client tenants. Complete the customer lifecycle and provider tests.
5. BLOCKED. Approve commercial copy, privacy and terms, monitoring and recovery. Request explicit owner production approval only after Preview acceptance.

For lifecycle escalation, attach the commit, actor role, route, expected status, actual status and a redacted correlation ID to each missed check. Stop opening new writes on an unexpected state change.
