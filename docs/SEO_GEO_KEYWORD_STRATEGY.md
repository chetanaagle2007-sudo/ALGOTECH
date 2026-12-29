# ALGOTECH Technologies — Organic Keyword, SEO & GEO Strategy

> **Status:** Active baseline strategy (₹0 paid tools; grounded in public 2025–2026 market benchmarks and live free-tier telemetry).  
> **Note on Search Volume Evidence:** Exact monthly search volumes vary by tool, geography, and match type. Ranges below are **directional public benchmarks** gathered from free web research — **not** proprietary paid-tool exports or guaranteed traffic forecasts. Live impression, click, CTR, and average position truth must come from **Google Search Console** and **Bing Webmaster Tools** as data accrues.

---

## 1. Commercial Keyword Clusters & Directional Benchmarks

| Cluster | Representative Commercial Queries | Search Intent | Directional Competition / Volume | Target Primary URL |
| --- | --- | --- | --- | --- |
| **1. Custom Software Development** | custom software development, bespoke business software, custom desktop & workflow software | Commercial | High KD (~70–85/100); high global volume; best targeted via modifier pairs | `/services/custom-software-development`, `/` |
| **2. AI-Powered Business Solutions** | AI business solutions, AI-assisted web apps, custom AI workflow integration, human-in-the-loop AI | Commercial / Emerging | Medium–High KD (~55–70/100); accelerating B2B demand through 2026 | `/services/ai-automation`, `/solutions` |
| **3. Business Automation** | AI business automation, workflow automation API integration, document extraction automation | Commercial | Medium–High KD; strong RFP intent from ops leads & founders | `/services/ai-automation`, `/solutions` |
| **4. Web Application Development** | custom web application development, SaaS platform development, business dashboard development | Commercial | High KD; strong mid-market startup & operations demand | `/services/web-application-development`, `/services` |
| **5. Mobile & Desktop Software** | cross-platform mobile app development, React Native app development, custom desktop software | Commercial | Medium–High KD; Flutter / React Native reduce duplicate build cost | `/services/mobile-application-development`, `/services/custom-software-development` |
| **6. CRM & ERP Development** | custom CRM development, custom ERP software, internal operations management system | High-Intent Commercial | Medium–High KD; strong conversion value when replacing spreadsheets | `/services/custom-software-development`, `/solutions` |
| **7. Cloud & Database Engineering** | PostgreSQL database design, Supabase backend engineering, REST API & cloud deployment | Commercial / Technical | Medium KD; converts well with technical founders | `/services/cloud-database-solutions`, `/technology` |
| **8. Security-Conscious Software** | secure web application development, static PDF malware analysis toolkit, RLS database security | Commercial / Specialist | Low–Medium KD; differentiated by real open-source security build | `/projects`, `/services/custom-software-development`, `/services/cloud-database-solutions` |
| **9. India & Pune Local Intent** | software development company Pune, custom software developer India, AI automation Pune | Local / High Commercial | Medium KD (~45–60/100); ~800–1,000+ monthly searches in India for Pune hub queries | `/`, `/about`, `/contact`, `/quote` |
| **10. International Remote Services** | remote software development partner India, offshore custom web app development (USD/EUR/GBP) | Commercial / Cross-Border | Medium–High KD; clear USD/EUR/GBP quoting lowers friction | `/`, `/about`, `/quote` |

*Sources / market context:* Public 2025–2026 B2B agency SEO benchmarks confirm Pune IT hub positioning (*custom software + AI automation*) outperforms generic single-term targeting dominated by global directories (Clutch, G2, Upwork) and large IT outsourcers.

---

## 2. Canonical Page-to-Keyword Mapping (22 Public URLs — Zero Doorway Pages)

| Canonical URL | Primary Topic / Query Focus | Structured Data (`JSON-LD`) |
| --- | --- | --- |
| `/` | Custom software development & AI automation (Pune, India & worldwide) | `Organization` / `ProfessionalService`, `WebSite`, `FAQPage` |
| `/about` | Founder-led software engineering studio, Chetan Aagle, Pune, India | `AboutPage`, `Person`, `Organization` |
| `/services` | Full catalog of 9 web, mobile, custom software, AI, cloud & support services | `ItemList` (`OfferCatalog` items) |
| `/solutions` | Industry architecture blueprints: SaaS, AI automation, CRM/ERP, e-commerce, security | `CollectionPage` |
| `/projects` | Verified engineering portfolio (Notsopedia, PDF Malware Analysis Toolkit) | `CollectionPage`, `SoftwareApplication`, `SoftwareSourceCode` |
| `/technology` | React, TypeScript, Node.js, Python, PostgreSQL, Supabase & cloud stack | `WebPage` |
| `/support` | Direct founder engineering support & security disclosure | `ContactPage` |
| `/contact` | Software & AI project enquiries (Pune, India & international) | `ContactPage` |
| `/quote` | Request a software development quote (INR, USD, EUR, GBP) | `WebPage` |
| `/services/website-development` | Responsive SEO-ready business websites | `Service`, `BreadcrumbList` |
| `/services/web-application-development` | SaaS platforms, dashboards & role-based web apps | `Service`, `BreadcrumbList` |
| `/services/mobile-application-development` | Android, iOS & React Native / Flutter apps | `Service`, `BreadcrumbList` |
| `/services/custom-software-development` | Custom business, desktop, CRM & ERP software | `Service`, `BreadcrumbList` |
| `/services/ai-automation` | AI-assisted workflows & human-approved automation | `Service`, `BreadcrumbList` |
| `/services/ecommerce-development` | Custom storefronts & verified payment integration | `Service`, `BreadcrumbList` |
| `/services/ui-ux-design` | Product wireframes, prototypes & accessible UI systems | `Service`, `BreadcrumbList` |
| `/services/cloud-database-solutions` | PostgreSQL, Supabase, RLS & CI/CD cloud engineering | `Service`, `BreadcrumbList` |
| `/services/software-maintenance-support` | Bug fixing, security updates & performance tuning | `Service`, `BreadcrumbList` |
| `/privacy-policy`, `/terms`, `/refund-policy`, `/delivery-policy` | Transparent legal & commercial disclosures | Clean semantic HTML |

---

## 3. Generative Engine Optimization (GEO) Policy

- **`robots.txt` separation:**
  - **Allowed on public pages:** `Googlebot`, `Bingbot`, `OAI-SearchBot`, `ChatGPT-User`, `Claude-SearchBot`, `Claude-User`, `PerplexityBot`, `Applebot`.
  - **Opted out of bulk model training:** `GPTBot`, `ClaudeBot`, `Google-Extended`, `CCBot`, `Bytespider` (`Disallow: /`). Note that blocking `Google-Extended` does **not** affect standard Google Search or AI Overviews (governed by `Googlebot`).
  - **Private dashboards & APIs disallowed:** `/api/`, `/workspace`, `/client/*` dashboards, `/admin/*` dashboards. Auth entry pages remain crawlable so engines respect `noindex, nofollow` and clear Bing's H1 notices.
- **`llms.txt`:** Accurate, concise Markdown directory listing verified capabilities, service areas, FAQs, legal disclosures, and genuine independent engineering projects — zero fabricated clients, statistics, or private routes.
- **No fabricated citations:** Rankings and AI citations depend on third-party corroboration and real search demand over time. Never manufacture fake reviews, backlinks, or testimonials.

---

## 4. Free-Tier Measurement Loop (₹0)

1. **Google Search Console** (verified & linked to GA4 `G-Y5QQELNQ26`): review **Performance → Search results** monthly for real impressions, clicks, CTR, and emerging long-tail queries; refine titles/FAQs based on actual queries rather than guesswork.
2. **Bing Webmaster Tools** (connected + IndexNow active): confirm zero Site Scan H1 notices after this release is re-scanned and monitor IndexNow URL acceptance.
3. **GA4 (`G-Y5QQELNQ26`, consent-based):** monitor aggregate `service_view`, `portfolio_view`, `quote_start`, `contact_start`, `email_contact_click`, `project_demo_click`, and `generate_lead` (Key Event).
4. **Automated Release Hygiene:** `.github/workflows/indexnow.yml` notifies IndexNow automatically after every production merge to `main` touching public URLs.
