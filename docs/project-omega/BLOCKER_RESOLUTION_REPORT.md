# Document delivery blocker (F4.9)

**19 December 2026. F4.9 confirmed CLOSED on real local stack.**

Replayed the original Alpha private document (`340c8e45-8929-4042-9f9d-23f3334f0c2e`) directly against the existing local Supabase Storage object and compiled Wrangler Pages Worker (`compatibility-date=2026-12-01`) at `http://127.0.0.1:8788`:

- **Client A & Admin downloads + explicit `version=1`:** HTTP `200`, **152 bytes**, exact SHA-256 `84681ba6ac0263f039929c0c92df53b77ccc79ae7a61b1d770c6cf6ba12a5850`, `Content-Type: text/plain`, `Content-Disposition` containing `alpha-visible-qa-document.txt`, `Cache-Control: private, no-store, max-age=0`.
- **Denials & RLS:** Anonymous `401`, unrelated Client B download & history `403`/`403`, Client A on admin-only doc `404` (Admin `200`), direct Supabase Storage reads denied (`400`) for Client A, Client B, and Admin ordinary JWTs.
- **Upload, digest & revocation:** Signed upload with wrong SHA-256 rejected (`400 DOCUMENT_DIGEST_MISMATCH`), valid `v1` and `v2` registered (`201`), Client A downloaded both `v2` and historical `v1` with matching digests, restricted grant allow (`200`) then revoke denied both download and history (`404`) while Admin retained `200`.

Root cause (unchanged): Cloudflare `workerd` rejected Fetch `redirect: 'error'` before dispatch. The reviewed fix uses `redirect: 'manual'` across document download, admin upload-digest verification, Razorpay outbound requests, Brevo delivery, and optional contact webhook while explicitly rejecting non-success/redirect responses and preserving authorization rechecks, byte limits, and private cache headers.

Next gate: confirm the same private Storage download on the hosted protected Preview once `xmcakbwypqgccwrghjqd` is unpaused.
