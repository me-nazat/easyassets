# EasyAssets Design Language Architecture

Every surface, route, and interaction in EasyAssets obeys **Sovereign Liquidity**: two sculpted metallic themes — Light (**White Gold**) and Dark (**Obsidian & Champagne**) — united by crisp optical hierarchy, restrained luxury materials, and tactile physics.

---

## 1. Themes & Layering Discipline

### Light Theme — White Gold
- **Canvas (`--ea-bg`)**: `#F6EEDC` warm champagne gold with an ambient top radial (`#FBE9B7` at `20% 0%`) and soft bottom-right warmth (`#F2DDA4`).
- **Surface Hierarchy**:
  - Card Surface (`--ea-surface`): `#FFFBF0` (warm inner top highlight, soft brown-gold shadow, `1px` mask-composite foil edge)
  - Elevated / Hover (`--ea-surface-3`): `#FFFDF7`
  - Secondary Surface (`--ea-surface-2`): `#F0E4C8`
  - Sunken Well (`--ea-surface-sunken`): `#E9DBBA`
- **Hairline (`--ea-border`)**: `rgba(138, 94, 16, 0.16)`
- **Inks**: Primary `#1B1409`, Secondary `#4A3C24`, Muted `#6B5A3C`
- **Gold Ramp**: `#FFF7DE` (`50`), `#FBE7A8` (`100`), `#F1CF72` (`200`), `#DDB04A` (`300`), `#C4902A` (`400`), `#A06F17` (`500`), `#7C520D` (`600`), `#5A3A08` (`700`)
- **Metallic Foil Gradient (`--ea-foil-gradient`)**: `linear-gradient(135deg, #8F5E0E 0%, #D9AE4C 28%, #F6E3A1 50%, #C99A33 72%, #8A5A0B 100%)`

### Dark Theme — Obsidian & Champagne
- **Canvas (`--ea-bg`)**: `#0B0C0E` with soft dual-corner ambient glows (`#C8B08A` at `4%` opacity top-left, emerald `#2EB88A` at `4%` opacity bottom-right).
- **Four Distinct Surface Steps**:
  - Step 1 Sunken (`--ea-surface-sunken`): `#0E1013`
  - Step 2 Card (`--ea-surface`): `#121417`
  - Step 3 Raised (`--ea-surface-2`): `#181B20`
  - Step 4 Elevated (`--ea-surface-3`): `#20242B`
- **Gradient Borders (`--ea-border-gradient`)**: `1px` hairline mask-composite stroke fading from `rgba(255, 255, 255, 0.12)` at top to `rgba(255, 255, 255, 0.03)` at bottom.
- **Inks**: Primary `#F4F5F7`, Secondary `#B8BEC8`, Muted `#858D99`
- **CTA & Active Highlights**: Elevated warm alabaster (`--ea-cta-bg` `#F5F2EB`) with deep obsidian ink (`--ea-cta-ink` `#111214`) in Dark Mode and deep obsidian (`#141517` → `#1E2024`) with ivory ink (`#FAF8F4`) in Light Mode, paired with restrained champagne focus rings (`--ea-gold-glow`, `--ea-primary-glow`, `--ea-focus-spread`).

---

## 2. Visual Composition & Hierarchy

1. **One Unmistakable Hero per View**: Every route opens with a primary hero surface (`.ea-surface-hero`) carrying the lead metric in tabular numerals and foil-accented elevation.
2. **Proportional Bento Rhythm**: Combine asymmetric grid columns (`8/4`, `7/5`, `6/3/3`, `5/7`) and visibly recessed sunken utility wells (`ea-surface-sunken`) so primary metrics, supporting context, and compact KPI summaries read as distinct depth planes rather than uniform flat tiles.
3. **Zero Dead Voids**: Recompose spans or use `sticky` anchors beside long forms to prevent `> 120px` orphaned whitespace.

---

## 3. Documented Material System

| Class | Specification | Allowed Scope |
|---|---|---|
| `.ea-paper` | White-Gold `#FFFBF0` / Obsidian `#17140F` card surface with top inner specular highlight and sculpted warm elevation shadow (`--ea-elev-1`) | Standard content cards, tables, panels |
| `.ea-glass` | `72%` surface opacity (`--ea-glass`) + `backdrop-filter: blur(18px) saturate(140%)` + `--ea-gold-border` | **Strictly** topbar, desktop sidebar, Command Palette, popovers (`Dropdown`, `HoverCard`), and sticky headers. **Max `3` blurred layers simultaneously on screen.** |
| `.ea-foil-border` | `1px` gradient perimeter rendered via CSS `mask-composite: exclude` so upper edges and corners catch metallic light | Cards, elevated panels, interactive containers |
| `.ea-spotlight` | Pointer-tracked radial glow driven by CSS variables `--mx` and `--my` (`340px` circle) | Interactive cards (`Card`, `StatCard`, capability tiles) via `useSpotlight()` |
| `.ea-grain` | Single `fixed` shell pseudo-element (`opacity: 0.045` light / `0.055` dark) | Root `<body>` shell in `src/app/layout.tsx` **only** — never per card |

---

## 4. Typography & Multilingual Fidelity

- **Fluid Scale (`clamp()`)**:
  - **Display (`--text-display`)**: `clamp(3.5rem, 3.8vw + 2.1rem, 7rem)` (`56px` → `112px`) for landing centerpiece copy.
  - **Page Title (`--text-title`)**: `clamp(1.75rem, 1.1vw + 1.45rem, 2.5rem)` (`28px` → `40px`) for route H1 titles (`PageHeader`, `login`, `register`).
  - **Section Heading (`--text-heading`)**: `clamp(1.2rem, 0.35vw + 1.1rem, 1.45rem)` (`19.2px` → `23.2px`).
  - **Body / Small**: `15px` (`0.9375rem`, `1.6` line-height) and `13px` (`0.8125rem`).
- **Tabular Currency & Taka (`৳`)**:
  - All numeric figures, KPIs, and tables enforce `font-variant-numeric: tabular-nums` with explicit fallback through `--font-bengali` (`Noto Sans Bengali`) so the U+09F3 Taka glyph (`৳`) renders crisply at optical cap height across platforms.
- **Gradient Text Cap (`.ea-text-gradient`)**:
  - Limited to **at most one phrase per page** (the landing hero display accent in `src/app/page.tsx`). Never applied to section headings or the navbar wordmark.
- **Playfair Display (`font-display`) Scope**:
  - Restricted strictly to editorial accents on the landing page (`src/app/page.tsx`) and the standalone month word in `My Month` (`src/app/(app)/my-month/page.tsx`).
- **Bangla (`html[lang="bn"]`) Typography**:
  - Preserves expanded body (`line-height: 1.8`), heading (`1.38`), and zeroed uppercase/letter-spacing transforms (`letter-spacing: 0`) so conjunct glyphs never clip.
- **Unified Eyebrow (`.ea-eyebrow`)**:
  - Invariant `11px` (`--text-micro`), `uppercase`, `letter-spacing: 0.14em`, `font-weight: 600` (with `--font-bengali` override resetting tracking in Bangla mode).

---

## 5. Color Restraint, Contrast & Radii

- Every text token enforces `>= 4.5:1` WCAG AA contrast against `--ea-bg`, `--ea-surface`, `--ea-surface-2`, and `--ea-surface-sunken` (and `--ea-primary-ink` `#1B1409` achieves `>= 7:1` across metallic foil button fills), verified automatically in `accessibility-contrast.test.ts`.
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
