# Security audit

**6 December 2026 update.** The Worker rejects redirected document reads and cross-tenant fixture access. Brevo and the optional contact webhook now refuse redirect forwarding. Real bucket policies and expiry still require integration evidence. [Current release evidence and owner actions](COMMERCIAL_LAUNCH_HANDOVER.md)

| Control | Status | Evidence and residual validation |
| --- | --- | --- |
| Browser/server configuration separation | PASS locally | Build guard allows declared browser variables and rejects privileged Supabase formats in the public key field without printing values. Separate review required for the values of all permitted public variables and private runtime settings. |
| SQL and tenant isolation | PASS for targeted local scenarios | Service-only RPCs, forced RLS, draft invoice protections and rollback checks are in the local suites. Repeat with two synthetic hosted clients and the actual deployed application. |
| Storage | PASS for targeted local regressions | Content integrity, document/attachment paths, revocation and download decision checks. Real private HTTP and object cleanup gates remain BLOCKED. |
| Payments | PASS for targeted local regressions | Held attempts never automatically release. Verify provider order ownership, status and amount. Duplicate event and busy reservation paths covered locally. Razorpay Test Mode remains BLOCKED. |
| Sessions and errors | PASS for local build | Client sign-in masks provider responses and handles temporarily unavailable service. Phase II clears unverified profile and role on malformed, mismatched or failed profile lookups. Owner verified administrator sign-in and switching. Actual recovery delivery, session expiry and MFA remain unverified. |
| Public form transport | PASS locally | Same-origin API destinations, redirect refusal, in-flight duplicate protection, and unknown confirmation messaging. Database deduplication remains bounded by the existing 0017 window. |
| Headers | PASS for source configuration | CSP and no-store/noindex configured for private shells. Hosted CSP, API headers and cache behavior are BLOCKED pending protected Preview. |
| Dependency advisory check | PASS | npm registry audit returned zero known advisories for the checked tree. |
