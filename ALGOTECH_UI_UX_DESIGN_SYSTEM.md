# ALGOTECH UI/UX Design System

**Updated:** 19 December 2026  
**Direction:** Refined dark-first editorial engineering identity — calm authority, crisp architectural framing, zero neon clutter, zero fake testimonials/logos/stats.

---

## 1. Color Tokens (`src/index.css`)

| Token | Value | Purpose |
| --- | --- | --- |
| `--color-obsidian` | `#090B10` | Primary canvas & hero backdrop |
| `--color-canvas` | `#0B1018` | Alternate section band |
| `--color-navy` | `#101827` | Interactive controls & secondary chrome |
| `--color-panel` | `#0F1724` | Standard surface container (`.studio-surface`) |
| `--color-panel-elevated` | `#141F30` | Elevated blueprint & feature containers |
| `--color-emerald` | `#10B981` | Primary brand accent & CTA fill |
| `--color-emerald-bright` | `#34D399` | Hover state, eyebrow labels, focus rings (`#34D399`) |
| `--color-ink` | `#F8FAFC` | Primary high-contrast foreground text |
| `--color-slate-muted` | `#94A3B8` | Secondary copy & metadata |
| `--color-line` | `#1E2B3C` | Hairline structural borders |
| `--color-line-strong` | `#2E4057` | Emphasized dividers & hover framing |

## 2. Typography

- **Display (`--font-display`):** `Space Grotesk` (weights 500–700, tight negative tracking `-0.025em` to `-0.048em`) for headlines and titles.
- **Body (`--font-sans`):** `Inter` (weights 400–700) for clean editorial legibility.
- **Mono (`--font-mono`):** `JetBrains Mono` (weights 400–600, `tabular-nums`) for eyebrows, stage indices, invoice/receipt IDs, financial figures, and tech chips.

## 3. Core Visual & Interaction Primitives

- `.hero-backdrop` / `.intro-frame` — restrained radial emerald ambient depth (`7.5%–8.5%` opacity) anchored to Obsidian/Navy without distracting gradients.
- `.studio-surface` / `.studio-surface-elevated` — crisp 1px borders with subtle top inset hairline (`rgba(248,250,252,0.045–0.06)`).
- `.studio-top-accent` / `.studio-left-accent` — architectural emerald edge indicators.
- `Navbar` — sticky translucent Obsidian bar (`backdrop-blur-md bg-[#090B10]/92`) with balanced desktop navigation and Escape-restoring mobile drawer.
- `PortalShell` — grouped desktop sidebar (`Operations`, `Finance`, `Administration` / `Your work`, `Account`), executive header bar, unread badge, role chip, and accessible mobile `<dialog id="portal-drawer">`.
- `StatusBadge` — semantic badges including `captured`, `processed`, `partially_paid`, `partially_refunded`, `refunded`, `failed`, `pending`, `issued`.
- Touch & Accessibility: minimum `44px` hit targets on controls, `prefers-reduced-motion: reduce` honors OS preferences, `:focus-visible` emerald outline (`2px`), skip links on both public and portal layouts.

## 4. Clean Preview / Synthetic-Fixture QA Screenshots

Captured via real headless Chrome (`C:\Program Files\Google\Chrome\Application\chrome.exe`) against local `dist` and isolated synthetic `--portal` fixture (zero real PII, credentials, or private records). **These are Preview / Synthetic-Fixture QA screenshots — NOT Production screenshots.**

1. `01-homepage-desktop.png` (1440×900)
2. `02-services-desktop.png` (1440×900)
3. `03-portfolio-desktop.png` (1440×900)
4. `04-client-dashboard-desktop.png` (1440×900, synthetic fixture)
5. `05-project-management-desktop.png` (1440×900, synthetic fixture)
6. `06-invoices-payments-desktop.png` (1440×900, synthetic fixture)
7. `07-admin-dashboard-desktop.png` (1440×900, synthetic fixture)
8. `08-mobile-homepage-390.png` (390×844)

*(Stored under conversation artifact directory `screenshots/`.)*
