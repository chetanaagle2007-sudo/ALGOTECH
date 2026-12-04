# External configuration

All changes below require owner authorization. Keep existing production settings in place while verifying in a protected Preview.

The owner reports the Supabase redirect settings, Brevo SMTP key and Supabase custom SMTP configuration are in place. Actual inbox receipt remains pending. See the [Phase II handover](20_MANUAL_EXECUTION_HANDOVER.md).

Phase IV adds `OUTBOUND_COMMUNICATIONS_PAUSED=true` for a protected Preview. Keep the three feature-level outbound flags false. Supabase Auth email, hooks and database webhooks require independent isolation. See [outbound safeguards](22_PHASE_IV_FINAL_ENGINEERING.md).

1. Confirm the Pages project, Git integration and branch controls. Use `npm ci`, `npm run build` and `dist` in the existing build pipeline. Verify Pages Functions are included. Local verification used Node 24.19.0. Confirm the supported Node configuration in Pages before setting it.
2. Set the Preview `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to the approved project public values. Enter server-only Supabase and provider credentials in private runtime settings. Set `PUBLIC_PORTAL_URL` to the approved HTTPS origin and allow only the intended Auth confirmation and recovery destinations.
3. Confirm Cloudflare ingress and the server-only enquiry rate-limit secret. Start with invitations and dispatch toggles disabled. Check provider webhook compatibility with Preview access policy before permitting any webhook traffic.
4. Verify a Brevo sender and designated test inbox. Configure only test-mode Razorpay keys for the protected session and ensure the signed webhook uses its own server-only secret. Keep live payments off.
5. Verify quotas in the existing Cloudflare, Supabase and Brevo accounts. Decide backup retention and operator cadence within the existing budget. New paid services are NOT APPLICABLE to this pass.

[Cloudflare Preview access](https://developers.cloudflare.com/pages/configuration/preview-deployments/) · [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/)
