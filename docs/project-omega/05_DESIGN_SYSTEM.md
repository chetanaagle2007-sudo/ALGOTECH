# Design system (19 December 2026)

Project Omega's Next-Level Upgrade consolidates the studio aesthetic into semantic Tailwind v4 tokens (`src/index.css`) and reusable accessible UI primitives (`src/components/ui/WorkspacePrimitives.tsx`), eliminating scattered page-specific overrides and keeping WCAG contrast, keyboard focus, reduced-motion, and 200% zoom reflow intact across 320 px–1920 px.

## Tokens & surface hierarchy
- **Surfaces:** `--color-obsidian: #090B10`, `--color-canvas: #0B111B`, `--color-navy: #101827`, `--color-panel: #111B29`, `--color-panel-elevated: #152234`.
- **Borders:** `--color-line: #243244`, `--color-line-strong: #334358`.
- **Accents & text:** `--color-emerald: #10B981`, `--color-emerald-bright: #34D399`, `--color-ink: #F8FAFC`, `--color-slate-muted: #94A3B8`.
- **Typography:** `Space Grotesk` (display/headings, tight negative tracking) and `Inter` (UI/body, `tabular-nums` for counts & currency).
- **Refined elevation utilities:** `.studio-surface`, `.studio-top-accent` (crisp 2 px emerald top rail without rounded-corner wrap), `.studio-left-accent` (crisp 3 px emerald left rail), `.studio-metric-strip` (hairline-separated metric grids), `.skeleton-shimmer` (automatically disabled under `prefers-reduced-motion: reduce`), and `.portal-sidebar-scroll`.

## Reusable primitives
- `SurfaceCard` (`variant`: `default` | `elevated` | `accent`, optional `interactive`)
- `Button` / `LinkButton` (`primary` | `secondary` | `outline` | `ghost`, 44 px minimum touch target)
- `WorkspacePrimitives.tsx`: `SkeletonBlock`, `SkeletonList`, `EmptyState`, `FilterPills` (count badges + `aria-pressed`), `ProgressBar` (`role="progressbar"`), and `ActionBanner` (`info` | `warning` | `error` | `success` with optional retry action).
- `shared/csvExport.ts` + `src/lib/csvExport.ts`: RFC 4180 CSV builder with spreadsheet formula-injection neutralization (`=`, `+`, `-`, `@`, `\t`, `\r` safely prefixed with `'`).
