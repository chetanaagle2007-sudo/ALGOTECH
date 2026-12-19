# Remaining blockers

**19 December 2026 update.** Local Docker, isolated workspace, F4.9 document delivery, real-stack API/Auth/Mailpit replay, SQL regressions, build/SEO, and Cloudflare Preview configuration inspection are cleared. Remaining blockers are strictly hosted/provider/owner gates. [Owner checklist](MANUAL_OWNER_ACTIONS.md)

| Issue | Status | Clearance |
| --- | --- | --- |
| Local F4.9 & real-stack persistence | PASS_REAL (CLOSED) | Original 152-byte object SHA-256 matched; 13/13 E2E, 7/7 SQL, 4/4 restart persistence passed on 19 Dec 2026. |
| Hosted Supabase (`xmcakbwypqgccwrghjqd`) | BLOCKED (INACTIVE) | Currently paused in Supabase. Owner must unpause and confirm Auth redirect allowlist for Preview testing. |
| Brevo inbox delivery | BLOCKED | Preview `OUTBOUND_COMMUNICATIONS_PAUSED=true` and dispatch flags `false`. Controlled inbox receipt (contact/quote, invite, confirmation, recovery) pending separate authorization. |
| Razorpay KYC & Test Mode | BLOCKED | Merchant brand name mismatch (`Chetan Namdeo Agale` vs `ALGOTECH`) and Test Mode checkout/webhook/refund verification pending owner authorization. |
| Hosted Preview browser & cold mobile performance | NOT TESTED | Run after `xmcakbwypqgccwrghjqd` is unpaused and Cloudflare Access tester session is active. |
| Commercial, legal & AI automation copy | BLOCKED | Owner must approve contracting identity, billing/tax info, policy effective dates, monitored contact channel, and [AI Automation wording](AI_AUTOMATION_OWNER_DRAFT.md). |
| Production promotion (`main`) | NO-GO | Production remains at `0b191f9` (`9735fdcd-828a-40e1-8ae0-b78b97b5a3d4`) with legacy env bindings only. Requires explicit GO after Preview sign-off. |
