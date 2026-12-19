# Project Omega changelog

**6 December 2026 update.** Corrected Worker subrequest redirects, partial PDF generation and silent download errors. Added client invoice retry and a financial-document regression. [Current release evidence and owner actions](COMMERCIAL_LAUNCH_HANDOVER.md)

## Phase II

- Added nine service detail pages, quote service preselection, structured portfolio case narratives, a connected workflow hero and scoping FAQs.
- Added same-origin form transport, duplicate in-flight protection and honest handling of unknown confirmation. Profile and role state clear when verification fails.
- Added retryable client summaries, an enquiry pager with accurate counts and a read-only enquiry email outbox panel for administrators.

## Phase I

- Build now renders the production public views to nine route documents, a custom 404 and 25 private shells. Generated sitemap and canonical metadata share the public route map.
- Static form controls stay inert before JavaScript starts. The tested workspace URLs have private cache and noindex rules.
- Vite build rejects undeclared browser-prefixed variables and privileged Supabase key formats. The test fixture has an explicit loopback mode.
- Password sign-in errors use user-facing messages for failed credentials, rate limiting and outages. The server's raw provider error is no longer passed through by that path.
- Added build-output checks and made the public browser fixture serve the generated files with actual 404 status.
