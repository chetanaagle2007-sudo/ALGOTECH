# ALGOTECH — Software Development & Technology Solutions Website

Production React + TypeScript + Vite + Tailwind CSS website for **ALGOTECH** (*"Turning Ideas Into Intelligent Software."*), with Cloudflare Pages Functions (`/api/submit`) for real server-side enquiry email delivery via **Resend**.

> **Brand Working Name Notice:** `ALGOTECH` is used as the selected working brand name. No claim is made that it is legally registered, trademark-cleared, or globally exclusive.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4
- **Routing & UI:** React Router DOM, Lucide React, Framer Motion (reduced-motion aware)
- **Backend Form Handler:** Cloudflare Pages Function (`functions/api/submit.ts`) + branded HTML/plain-text templates (`functions/api/emailTemplates.ts`)
- **Email Provider:** Resend HTTPS API (`RESEND_API_KEY`) with optional webhook fallback (`CONTACT_WEBHOOK_URL`)

---

## Local Development & Verification

```bash
npm install
npm run dev
```

Run checks and production build:

```bash
npm run typecheck
npm run lint
npm run build
npm run preview
```

---

## Real Email Delivery Setup (Resend + Cloudflare Pages)

Both the **Contact Us** (`/contact`) and **Request a Quote** (`/quote`) forms submit JSON over `POST` to `/api/submit` (unless overridden via `VITE_CONTACT_ENDPOINT` / `VITE_QUOTE_ENDPOINT`). Private credentials are read **exclusively on the server** inside `functions/api/submit.ts` and are never exposed to browser JavaScript.

### 1. Create a Resend Account
1. Sign up at [resend.com](https://resend.com).
2. Confirm your email address to activate the workspace.

### 2. Verify a Sending Domain
1. In the Resend dashboard, open **Domains -> Add Domain** and enter your domain (or a subdomain such as `mail.yourdomain.com`).
2. Add the DNS records provided by Resend (**SPF**, **DKIM**, and optional **DMARC**) at your DNS provider (e.g., Cloudflare DNS).
3. Click **Verify DNS Records** and wait until the domain status shows **Verified**.
   - *Note:* Without a verified custom domain, Resend's default `onboarding@resend.dev` sender only allows sending to the email address registered to your Resend account.

### 3. Generate a Resend API Key
1. In the Resend dashboard, go to **API Keys -> Create API Key**.
2. Choose **Sending access** scoped to your verified domain.
3. Copy the generated key immediately and store it securely — do **not** commit it to Git or prefix it with `VITE_`.

### 4. Configure Cloudflare Pages Server Environment Variables
In **Cloudflare Dashboard -> Workers & Pages -> `<your-project>` -> Settings -> Environment variables** (for **Production** and **Preview** as needed):

| Variable | Required | Purpose | Example Format |
| :--- | :--- | :--- | :--- |
| `RESEND_API_KEY` | Yes (for email) | Resend secret API key (mark as Encrypted/Secret) | `<your-resend-api-key>` |
| `CONTACT_RECIPIENT_EMAIL` | Yes (for email) | Destination inbox receiving Contact & Quote enquiries | `hello@yourdomain.com` |
| `CONTACT_SENDER_EMAIL` | Recommended | Verified `From` address on your Resend domain | `ALGOTECH Website <noreply@yourdomain.com>` |
| `CONTACT_WEBHOOK_URL` | Optional fallback | Used only if Resend variables are unset | `https://hooks.example.com/...` |
| `CONTACT_WEBHOOK_SECRET` | Optional | Sent in `X-Webhook-Secret` header for webhook verification | `<random-secret-token>` |

Trigger a fresh Cloudflare Pages deployment after adding or updating environment variables so the Pages Function picks them up.

---

## Testing Contact & Quote Submissions

### Automated Mocked Verification (No Real Emails Sent)
- Unit and integration tests validate missing API keys, missing recipient email, invalid fields/emails, spam honeypot & timing checks, rate limiting, Resend API failure, network failure, duplicate-submission prevention, and mocked Resend success responses without contacting real inboxes.

### Testing Against Live Configured Credentials (Owner Verification)
1. **Unconfigured behavior check:** Before adding secrets, submitting either form returns `503` (`INTEGRATION_NOT_CONFIGURED`) and displays `"Delivery Endpoint Not Configured"` with a **Copy Formatted Enquiry** fallback—confirming zero fake successes.
2. **Local Cloudflare Pages Function testing (optional):** Create a `.dev.vars` file locally (gitignored) with `RESEND_API_KEY`, `CONTACT_RECIPIENT_EMAIL`, and `CONTACT_SENDER_EMAIL`, build (`npm run build`), and run `npx wrangler pages dev dist`.
3. **Contact form test (`/contact`):** Submit valid Name, Email, optional Company, Subject, and Message -> verify the page displays **"Submission Delivered"** and the branded `[ALGOTECH Contact]` HTML/text email arrives at `CONTACT_RECIPIENT_EMAIL` with `Reply-To` set to the visitor email.
4. **Quote form test (`/quote`):** Submit valid Personal info, Country, Service, Project Title, Description, Currency + Budget, Timeline, and optional Additional Requirements -> verify the page displays **"Submission Delivered"** and the branded `[ALGOTECH Quote]` HTML/text email arrives with all structured fields.
