# EasyAssets Design Language Architecture

Every surface, route, and interaction in EasyAssets obeys **Sovereign Liquidity**: a single coherent architectural voice across Light (**White-Gold Atelier**) and Dark (**Smoked Obsidian & 18K Gold**) themes.

---

## 1. Visual Hierarchy Law

1. **One Hero per View (`2–3×` Weight)**: Every route opens with one unmistakable primary surface (e.g., the Net-Worth Hero Band on `/dashboard`, the Savings Rate + Net Position Hero Band on `/overview`, or the Month-Command Band on `/my-month`) carrying the dominant headline metric (`32–40px` tabular figure) and elevated tier styling.
2. **Mixed Grid Scales**: Every bento section pairs at least two grid weights on the 12-column grid (`8/4`, `7/5`, `6/3/3`, `5/7`).
3. **No Stacked Uniform Multi-Card Grids**: Never render adjacent rows of three or more identically proportioned cards.
   - *Sole Exception*: The 3-tile compact KPI summary strip directly beneath the `/dashboard` Net-Worth Hero Band, which must occupy a visibly reduced tier (`tier="compact"` / `ea-surface-sunken`, smaller `--ea-radius-md` corners, tighter padding, and muted 28px icon chips).
4. **Zero Dead Voids**: Avoid cards leaving `>120px` of empty vertical background. Recompose children to span cleanly, merge undersized tiles, or apply `sticky` anchoring where a narrow sidebar sits beside a tall form.

---

## 2. Typographic Scale & Discipline

- **Primary Headings (`Outfit`, `--font-heading`)**: Crisp architectural sans for H1, card headers, and tabular balance figures.
  - **Page H1**: `24px` (`--text-title`), `font-semibold`, `tracking-[-0.02em]`.
  - **Hero Figures**: `32–40px` (`--text-hero` / `--text-kpi`), `tabular-nums`, explicitly falling back through `--font-bengali` so `৳` renders full cap-height across every platform.
  - **Card Titles**: `15–16px` (`--text-card-title`), `font-semibold`.
- **Body (`Geist`, `--font-sans`)**: `14px` base (`--text-body`), `13px` small (`--text-small`), generous `1.5–1.6` line-height.
- **Playfair Display (`font-display italic`) — Strict Scope**:
  - Allowed **exclusively** for `<= 3`-word italic editorial accent phrases on the landing page `/` and the standalone month word in `My Month`. Never elsewhere in authenticated workspaces, auth screens, or chart titles.
- **Unified Eyebrow Token (`.ea-eyebrow`)**:
  - One invariant specification app-wide: `11px` (`--text-micro`), `uppercase`, `letter-spacing: 0.14em`, `font-weight: 600`.
  - Color uses either `text-[var(--ea-primary-text)]` (section anchor) or `text-[var(--ea-ink-muted)]` (secondary metadata)—never varying pixel sizes (`9px`, `10px`) or mixed tracking values in the same view.

---

## 3. Color Restraint & Semantic Pairing

- Per viewport region, pair **one primary accent (`--color-primary` / `--ea-primary-text`)** with **at most one semantic accent** (either emerald **or** rose for state contrast). Amber (`--color-accent-amber`) is reserved strictly for warning/threshold states.
- Chart categorical series (`--ea-cat-1..8`) remain exempt for multi-slice clarity.
- All text tokens enforce `>= 4.5:1` WCAG AA contrast against `--ea-bg`, `--ea-surface`, and `--ea-surface-2` in both Light and Dark modes (verified automatically in `accessibility-contrast.test.ts`).

---

## 4. Material, Elevation & Radius Discipline

| Level | Surface Token / Class | Allowed Scope |
|---|---|---|
| **L0** | `--ea-bg` | Document canvas |
| **L1** | `ea-surface-sunken` | Recessed utility bands, compact KPI strip, inner chart containers |
| **L2** | `ea-surface` | Standard data cards, ledgers, forms (max resting card depth inside app routes) |
| **L3** | `ea-surface-elevated` | Hero centerpiece cards, top navigation bar, Command Palette, Modals & Drawers |

- **Noise Texture (`.ea-noise`)**: Restricted exclusively to Landing Hero and Landing Final CTA sections.
- **Radius Tokens Only**: Use `rounded-[var(--ea-radius-sm)]` (`6px`), `rounded-[var(--radius-control)]` (`8px`), `rounded-[var(--ea-radius-md)]` (`10px`), `rounded-[var(--radius-card)]` / `rounded-[var(--ea-radius-lg)]` (`14px`), and `rounded-[var(--radius-pill)]` (`9999px`). Zero literal Tailwind `rounded-xl`, `rounded-2xl`, or `rounded-3xl` utilities anywhere in `src/`.

---

## 5. Iconography & Card Icon Chips

- **Single Stroke Family**: `@heroicons/react/24/outline` locked to `strokeWidth={1.5}` via `AppIcon` across `16px`, `20px`, and `24px` sizes. Zero mixed filled + outline UI icons, zero `material-symbols` icon fonts, and no redundant decorative icons duplicating adjacent card titles.
- **Inside the App**: Card/KPI icon chips are restrained `28px` (`h-7 w-7`) badges (`border`, `10%` semantic tint) using crisp `16px` Heroicons—eliminating heavy `36–40px` pastel boxes.
- **Empty State Artwork (`EmptyIllustration`)**: Architectural `1.5px` stroke SVG illustrations capped at `<= 120px` width/height, never paired with an extra redundant stacked icon chip directly underneath.
- **Landing Capability Tiles**: Distinct borderless `TrustSchematicMark` vector marks so `/` never visually reads like app dashboard cards.
