# EasyAssets Design Language Architecture

Every surface, route, and interaction in EasyAssets obeys **Sovereign Liquidity**: two sculpted metallic themes — Light (**White Gold**) and Dark (**Warm Espresso & Champagne**) — united by crisp optical hierarchy, restrained luxury materials, and tactile physics.

---

## 1. Themes & Layering Discipline

### Light Theme — White Gold
- **Canvas (`--ea-bg`)**: `#FBF8F1` ivory page with a restrained top champagne wash and a single fixed 3% film-grain shell.
- **Surface Hierarchy**:
  - Card Surface (`--ea-surface`): `#FFFEFA`
  - Raised (`--ea-surface-2`): `#F4EEE2`
  - Elevated / Hover (`--ea-surface-3`): `#FFFDF8`
  - Sunken Well (`--ea-surface-sunken`): `#EFE7D8`
- **Semantic Tokens**: `--color-page`, `--color-surface`, `--color-raised`, `--color-ink`, `--color-muted`, `--color-hairline`, `--color-accent`, `--color-accent-ink`, `--color-positive`, `--color-negative`, `--color-focus` (legacy `--ea-*` names remain as aliases).
- **Hairline (`--ea-border`)**: `rgba(120, 95, 40, 0.14)` — 1px gold-tinted, never grey.
- **Inks**: Primary `#1C1A15`, Secondary `#454036`, Muted `#6B6457`, Accent Text `#7A5A18` (gold-800; gold-700 `#8F6B26` is the darkest ramp stop but fails AA on the raised `#F4EEE2` surface).
- **Gold Ramp**: `#FBF4E3` (`50`), `#F5E7C6` (`100`), `#EFD9A8` (`200`), `#E8D3A0` (`300`), `#D4B36A` (`400`), `#C29B4B` (`500`), `#A47E33` (`600`), `#8F6B26` (`700`), `#7A5A18` (`800`).
- **Metallic Gradient (`--ea-metal-gradient`)**: `linear-gradient(135deg, #F1DFAE, #D4AF61 45%, #B38A3A 70%, #E9CF8C)`. Rationed to the primary button, active nav pill, focus rings, and one key figure/screen.

### Dark Theme — Warm Espresso & Champagne
- **Canvas (`--ea-bg`)**: `#0E0C09`; never blue-black. Ambient washes are champagne at low opacity.
- **Four Distinct Surface Steps**:
  - Step 1 Sunken (`--ea-surface-sunken`): `#0B0907`
  - Step 2 Card (`--ea-surface`): `#16130E`
  - Step 3 Raised (`--ea-surface-2`): `#1E1A13`
  - Step 4 Elevated (`--ea-surface-3`): `#241F16`
- **Gradient Borders (`--ea-border-gradient`)**: `1px` warm hairline fading between `rgba(232, 211, 160, 0.26)` and `rgba(232, 211, 160, 0.05)`.
- **Inks**: Primary `#F3EEE2`, Secondary `#D8D0C0`, Muted `#A39A88`, Accent Text / Gold `#D9B56A`.
- **CTA & Active Highlights**: The same champagne metal with espresso ink (`--ea-cta-ink` `#14110C`) in dark, and espresso ink on metal in light. `--color-primary` stays deep bronze `#6F4E12` so legacy white-on-primary pairs keep AA contrast; visible gold lives on `--color-accent` and `--ea-gold`.

---

## 2. Visual Composition & Hierarchy

1. **One Unmistakable Hero per View**: Every route opens with a primary hero surface (`.ea-surface-hero`) carrying the lead metric in tabular numerals and foil-accented elevation.
2. **Proportional Bento Rhythm**: Combine asymmetric grid columns (`8/4`, `7/5`, `6/3/3`, `5/7`) and visibly recessed sunken utility wells (`ea-surface-sunken`) so primary metrics, supporting context, and compact KPI summaries read as distinct depth planes rather than uniform flat tiles.
3. **Zero Dead Voids**: Recompose spans or use `sticky` anchors beside long forms to prevent `> 120px` orphaned whitespace.

---

## 3. Documented Material System

| Class | Specification | Allowed Scope |
|---|---|---|
| `.ea-paper` | White-Gold `#FFFEFA` / Warm Espresso `#16130E` card surface with top inner specular highlight and two-layer warm elevation shadow (`--ea-elev-1`) | Standard content cards, tables, panels |
| `.ea-glass` | `72%` surface opacity (`--ea-glass`) + `backdrop-filter: blur(18px) saturate(140%)` + gold-tinted hairline | **Strictly** topbar, desktop sidebar, Command Palette, popovers (`Dropdown`, `HoverCard`), marketing sticky header, and sticky headers. **Max `3` blurred layers simultaneously on screen.** |
| `.ea-foil-border` | `1px` gold-tinted perimeter rendered via CSS `mask-composite: exclude` so upper edges and corners catch light | Cards, elevated panels, interactive containers |
| `.ea-spotlight` | Pointer-tracked radial glow driven by CSS variables `--mx` and `--my` (`340px` circle) | Interactive cards (`Card`, `StatCard`, capability tiles) via `useSpotlight()` |
| `.ea-grain` | Single `fixed` shell pseudo-element at `3%` opacity in both themes | Root `<body>` shell in `src/app/layout.tsx` **only** — never per card |
| `.ea-btn-primary` | Champagne metal gradient, espresso ink, inner top highlight and slow 900ms sheen sweep; hover, active, focus-visible, disabled and loading states | Primary CTAs only (one per surface) |
| `.ea-skeleton` | Warm champagne shimmer, content-shaped via the consuming layout | Tables, cards, charts, page shells |

---

## 4. Typography & Multilingual Fidelity

- **Fluid Scale (`clamp()`)**:
  - **Display (`--text-display`)**: `clamp(3.5rem, 3.8vw + 2.1rem, 7rem)` (`56px` → `112px`) for landing centerpiece copy.
  - **Page Title (`--text-title`)**: `clamp(1.75rem, 1.1vw + 1.45rem, 2.5rem)` (`28px` → `40px`) for route H1 titles (`PageHeader`, `login`, `register`).
  - **Section Heading (`--text-heading`)**: `clamp(1.2rem, 0.35vw + 1.1rem, 1.45rem)` (`19.2px` → `23.2px`).
  - **Body / Small**: `15px` (`0.9375rem`, `1.6` line-height) and `13px` (`0.8125rem`).
- **Geist UI, Playfair Display Editorial**:
  - Geist carries every UI label, table, form, button, navigation item, and section heading. Outfit is retired.
  - Playfair Display is restricted to page titles, hero figures, and editorial quotes: `src/app/page.tsx`, `src/app/(app)/my-month/page.tsx`, `src/app/login/page.tsx`, `src/app/register/page.tsx`, `src/components/ui/PageHeader.tsx`, `src/components/auth/AuthShell.tsx`, and the pinned landing story. No Playfair in controls, navigation, tables, or body copies.
- **Numeric Discipline**:
  - `.ea-numeric` enforces `font-variant-numeric: tabular-nums` and the Bengali fallback chain. Every money value, KPI, counter, chart label, and table cell uses it.
  - `.ea-currency-symbol` / `.ea-taka-glyph` route `৳` through `--font-bengali` (`Noto Sans Bengali` / `Hind Siliguri`) so the glyph renders at optical cap height in both locales.
- **Gradient Text Cap (`.ea-text-gradient`)**:
  - Limited to **at most one phrase per page** (the landing hero display accent in `src/app/page.tsx`). Never applied to section headings or the navbar wordmark.
- **Bangla (`html[lang="bn"]`) Typography**:
  - Preserves expanded body (`line-height: 1.8`), heading (`1.38`), and zeroed uppercase/letter-spacing transforms (`letter-spacing: 0`) so conjunct glyphs never clip. Font fallbacks are resolved in the same layout box, so switching locale causes no layout shift.
- **Unified Eyebrow (`.ea-eyebrow`)**:
  - Invariant `11px` (`--text-micro`), `uppercase`, `letter-spacing: 0.14em`, `font-weight: 600` (with `--font-bengali` override resetting tracking in Bangla mode).

---

## 5. Color Restraint, Contrast & Radii

- Every text token enforces `>= 4.5:1` WCAG AA contrast against `--ea-bg`, `--ea-surface`, `--ea-surface-2`, and `--ea-surface-sunken`. Espresso `--ea-accent-ink` exceeds `7:1` on the champagne metal gradient, verified automatically in `accessibility-contrast.test.ts`.
- Gold text on ivory uses `--ea-primary-text` (`#7A5A18`, gold-800) or darker; gold-500 is never used for body-sized text on a light surface.
- Finance semantics stay muted: `--ea-positive` green `#2E6B4F` / `#8FBF9F`, `--ea-negative` terracotta `#8A4B2A` / `#E0A18C`. No neon, no saturated red/green pairs.
- **Token Radii**:
  - `--ea-radius-sm`: `0.625rem` (`10px`)
  - `--radius-control`: `0.75rem` (`12px`)
  - `--ea-radius-md`: `1rem` (`16px`)
  - `--radius-card` / `--ea-radius-lg`: `1.25rem` (`20px`)
  - `--ea-radius-hero`: `1.5rem` (`24px`)
  - `--radius-pill`: `9999px`
  - Zero literal Tailwind `rounded-xl`, `rounded-2xl`, or `rounded-3xl` utilities in `src/`.

---

## 6. Iconography & Motion Tiers

- **Heroicons Outline (`@heroicons/react/24/outline`)**: Locked to `strokeWidth={1.5}` via `AppIcon` across `16px`, `20px`, and `24px` sizes. Zero filled Heroicons or `material-symbols` icon fonts.
- **Tiered Motion Durations (`src/lib/motion/principles.ts`)**:
  - Micro feedback: `100–220ms`
  - Control & panel transitions: `240–450ms`
  - Section & route reveals: `600–1000ms` (App route transitions `420ms` in with header settling first and `70ms` section stagger; `220ms` fade + `8px` lift out via `AnimatePresence` + frozen `LayoutRouterContext`)
  - Hero & chart choreography: `600–1500ms` (theme circular View Transition `~650ms` with `.ea-theme-fade` fallback)
  - First-paint above-the-fold reveals: CSS keyframes `.ea-enter-rise`, `.ea-enter-mask`, and `.ea-enter-fade` keyed on `html[data-motion="full"]` with `--i` index steps
  - Unified Scroll Engine: single Framer `frame.update` Lenis instance (`lerp: 0.085`, `wheelMultiplier: 0.95`, `touchMultiplier: 1.5`, `syncTouch: false`, `autoRaf: false`) active only on fine pointers `>= 1024px`, stopped while `[data-ea-overlay="true"]` modals/sheets/command palette are open
  - Loading Discipline: `2px` top gold navigation bar keeping the previous page visible; skeletons appear only after `150ms` wait and cross-fade over `300ms`
  - Stagger step cap: `90ms` (`1000ms` max per sequence); max `4` simultaneous viewport ambient animations (`AMBIENT_ANIMATIONS`), each paused off-screen and disabled under `html[data-motion="reduced"]`, `html[data-motion="off"]`, and `prefers-reduced-motion: reduce`.
- **Landing Interaction Contract**:
  - Header starts transparent, settles into a blurred gold hairline after scroll, and moves one shared `layoutId` active-section pill.
  - The cursor gold light is one fixed pseudo-element moved with rAF interpolation on fine pointers only; off for touch and reduced motion.
  - Parallax is capped at three layers (ambient aurora + two proof-strip speeds). Tilt is capped at `6°` with spring return and disabled on touch/reduced motion.
  - The pinned product story uses `useScroll`/`useTransform` across net worth, envelopes, FIRE, trips, and AI coach. On mobile or reduced motion it becomes a stacked, static-friendly sequence.
  - Hand-built SVG diagrams (net-worth line, budget ring, FIRE curve, money flow) draw once on entry using `pathLength`/`strokeDashoffset`; no chart library raster.
  - Theme changes use the View Transitions circular reveal from the toggle with a `250ms` crossfade fallback; `color-scheme` is set before first paint.
- **Auth Interaction Contract**:
  - Login and register use a split shell with animated gold line-art on `lg+` and the same focus on form states below it.
  - Password → TOTP and passkey states cross-fade through `AnimatePresence`; floating labels, error shake, loading, success and disabled states are shared with the core `Input`/`Button` primitives.
  - A guest preview stays visible on both auth screens without changing auth handlers or API routes.
