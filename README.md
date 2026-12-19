# ALGOTECH Technologies public website

This release contains the public site, services, portfolio, email contact, and policies. The contact and quote pages direct visitors to chetanaagle2007@gmail.com. No server-side enquiry form, customer account, administrator portal, database integration, or payment endpoint ships on this branch.

## Quality gate

Use Node.js 24 and the committed npm lockfile.

```bash
npm ci
npm run typecheck
npm run lint
npm run build
npm test
npm audit
```

The build emits 20 prerendered public pages, a custom 404, sitemap and static assets in `dist`. The artifact test checks local links, email contact, private route absence, the absence of runtime credentials and database hosts, and the public security header policy.

## Production approval and cutover

1. Record the reviewed public-only SHA and current Production deployment before requesting approval. This candidate is based directly on `main` at `0b191f9741b85388d5ac8b4232ade9176a76ddd6`. Keep the full platform on protected Preview. The expected current Production rollback deployment is `9735fdcd-828a-40e1-8ae0-b78b97b5a3d4`. Confirm the actual selectable deployment in Cloudflare immediately before approval.
2. After written owner approval for this public-only SHA, use the existing Cloudflare Git integration and promote only this candidate to `main`. Keep the build command `npm run build` and output directory `dist`. Check for external Worker routes that could intercept legacy API paths. This release needs no Supabase, Razorpay, Brevo or webhook bindings in Production. Preserve protected Preview settings.
3. Verify the deployed revision and HTTP 200 for the homepage, services, a service detail, contact, quote and policy pages. Confirm CSP, HSTS, and the approved email links. Confirm unknown routes, Client/Admin paths and legacy API routes return a non-success status, including a non-financial POST to the removed submit endpoint with an empty body. Do not send messages or invoke a provider.
4. If an important smoke check fails, select Workers & Pages → algotech-website → Deployments → the recorded prior Production deployment → Rollback to this deployment. Verify the active deployment and separately revert the public-only Git change on `main` before unrelated pushes can redeploy it. Recheck restored public routes and record the outcome. Rollback to legacy Production can restore its previous form handling and security headers, so verify route behavior against that known baseline.

[Cloudflare Pages route behavior](https://developers.cloudflare.com/pages/configuration/serving-pages/) · [Cloudflare Pages rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/).
