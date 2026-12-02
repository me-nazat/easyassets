# EasyAssets State-Completeness Matrix

Every route in `app/src/app` mapped across the four lifecycle states (**loading**, **empty**, **error**, **success**) plus assistive status announcement coverage.  
Last verified: **2026-12-02** · **Zero MISSING cells across all 39 routes.**

| Route | Loading | Empty | Error | Success | Live / A11y |
|---|---|---|---|---|---|
| `/` | `app/loading.tsx` · `Skeleton` inside dynamic slots | Authenticated/public hero fallback with real preview metrics | `app/error.tsx` + `global-error.tsx` | Full landing page via `BlockRenderer` + `InteractiveMockup` | Accessible links, landmarks, `useMotionSafe` |
| `/blocks` | `blocks/loading.tsx` | Search empty state (`No blocks match ...`) | `BlockRenderer` error boundary + `error.tsx` | Single active block workbench + props playground | `aria-pressed`, `aria-current`, live filter feedback |
| `/motion-lab` | `motion-lab/loading.tsx` | Principle fallback cards | `app/error.tsx` | 19-principle live sandbox | Reduced motion parity via `useMotionSafe` |
| `/login` | `login/loading.tsx` | Unfilled auth form with clear hints | Inline field + passkey/TOTP error banner | Redirects to `/dashboard` | Labelled inputs, `InputOtp` / WebAuthn errors |
| `/register` | `register/loading.tsx` | Empty vault creation prompt | Inline validation & duplicate email banner | Redirects to `/dashboard` onboarding | Explicit form labels & submit state |
| `/snapshot/[uuid]` | `snapshot/[uuid]/loading.tsx` | Expired / 30-day window notice | `snapshot/[uuid]/error.tsx` + `notFound()` decode guard | Relative/unmasked read-only snapshot card | Safe semantic hierarchy & print rules |
| `/accounts` | `(app)/accounts/loading.tsx` | `EmptyState` (`"Add Account"` CTA) | `SurfaceState` / `(app)/error.tsx` | Account balance tiles + sparklines | `SurfaceState` built-in `aria-live="polite"` |
| `/achievements` | `(app)/achievements/loading.tsx` | Unlocked 0/15 starter habit cards | `SurfaceState` + `(app)/error.tsx` | 15 badges & 5 habit counters | `SurfaceState` built-in `aria-live="polite"` |
| `/analytics` | `(app)/analytics/loading.tsx` | `EmptyState` + `GuestGuard` | `SurfaceErrorState` + `(app)/error.tsx` | Spending trends, radar, and personal benchmarks | `SurfaceState` built-in `aria-live="polite"` |
| `/automation-rules` | `(app)/automation-rules/loading.tsx` | `EmptyState` (`Create Rule` CTA) | `SurfaceState` + `(app)/error.tsx` | Rule execution table & matcher editor | `SurfaceState` built-in `aria-live="polite"` |
| `/bank-import` | `(app)/bank-import/loading.tsx` | Upload dropzone onboarding state | Inline CSV parser error + toast + retry | Batch deduplication preview & commit | Accessible file input + upload status |
| `/benchmarks` | `(app)/benchmarks/loading.tsx` | Server redirect to `/analytics#benchmarks` | `(app)/error.tsx` | Renders `/analytics#benchmarks` | Server redirect |
| `/bill-split` | `(app)/bill-split/loading.tsx` | `EmptyState` (`Split a Bill` CTA) | `SurfaceState` + `(app)/error.tsx` | Custom BDT share settlement cards | `SurfaceState` built-in `aria-live="polite"` |
| `/budget` | `(app)/budget/loading.tsx` + `RouteSkeleton` | `EmptyState` (`"Create First Budget"`) | `SurfaceErrorState` + `budget/error.tsx` | Health gauge, waterfall, `BlockRenderer` controls & bullet cards | Explicit `aria-live="polite"` count strip |
| `/chat` | `(app)/chat/loading.tsx` | Prompt starter cards | `SurfaceErrorState` for missing key (`503`) + `chat/error.tsx` | Streaming / confirmed AI actions | `chat/page.tsx` `aria-live="polite"` transcript region |
| `/dashboard` | `(app)/dashboard/loading.tsx` + `DashboardSkeleton` | `ZeroDataOnboardingCard` + `EmptyState` | `SurfaceState` retry + `(app)/error.tsx` | Multi-FX hero, `BlockRenderer`, reorderable widgets | `SurfaceState` `aria-live="polite"` + Focusable `<main>` |
| `/debts` | `(app)/debts/loading.tsx` | `EmptyState` (`Add Debt` CTA) | `SurfaceState` + `(app)/error.tsx` | Avalanche vs Snowball payoff timeline | `SurfaceState` built-in `aria-live="polite"` |
| `/documents` | `(app)/documents/loading.tsx` | `EmptyState` (`Upload Proof` CTA) | `SurfaceState` + `documents/error.tsx` | Receipt/document gallery & AI search | `SurfaceState` built-in `aria-live="polite"` |
| `/fire` | `(app)/fire/loading.tsx` | Simulator baseline default series | `SurfaceState` + `(app)/error.tsx` | Interactive corpus projection curves | Labelled range controls & contrast badges |
| `/forecast` | `(app)/forecast/loading.tsx` | Baseline guest/user series (`Matches baseline`) | `SurfaceState` + `(app)/error.tsx` | What-If scenario confidence fan | Readable delta badges & sliders |
| `/goals` | `(app)/goals/loading.tsx` | `EmptyState` (`"Create First Goal"`) | `SurfaceState` + `goals/error.tsx` | Radial readiness rings, `BlockRenderer` & milestone cards | `SurfaceState` `aria-live="polite"` + celebration feedback |
| `/history` | `(app)/history/loading.tsx` | `EmptyState` (`No audit events yet`) | `SurfaceState` + `(app)/error.tsx` | Chronological activity log | `SurfaceState` built-in `aria-live="polite"` |
| `/household` | `(app)/household/loading.tsx` | `EmptyState` (`Invite member` CTA) | `SurfaceState` + `(app)/error.tsx` | Shared family space & split summary | `SurfaceState` built-in `aria-live="polite"` |
| `/investments` | `(app)/investments/loading.tsx` | `EmptyState` (`Add Holding` CTA) | `SurfaceState` + `(app)/error.tsx` | Portfolio holdings & yield ledger | `SurfaceState` built-in `aria-live="polite"` |
| `/my-month` | `(app)/my-month/loading.tsx` + `RouteSkeleton` | Empty day drawer note (`No entries logged on ...`) | `SurfaceState` + `(app)/error.tsx` | 7-col matrix, `BlockRenderer` views, heatmap & drawer | `SurfaceState` `aria-live="polite"` + Print clean rules |
| `/networth` | `(app)/networth/loading.tsx` | `EmptyState` (`Add Asset / Liability`) | `SurfaceState` + `networth/error.tsx` | Balance sheet trajectory, assets vs liabilities | `SurfaceState` `aria-live="polite"` + Print table |
| `/notifications` | `(app)/notifications/loading.tsx` | `EmptyState` (`All caught up`) | `SurfaceState` + `(app)/error.tsx` | Alert filterable stream & mark-read triggers | `SurfaceState` built-in `aria-live="polite"` |
| `/overview` | `(app)/overview/loading.tsx` | Guest/zero summary fallback | `SurfaceState` + `(app)/error.tsx` | 5-pillar score, Sankey flow, top actions | `SurfaceState` built-in `aria-live="polite"` |
| `/recurring-subscriptions` | `(app)/recurring-subscriptions/loading.tsx` | `EmptyState` (`Add Mandate` CTA) | `SurfaceState` + `(app)/error.tsx` | Active monthly bills & cadence totals | `SurfaceState` built-in `aria-live="polite"` |
| `/reports` | `(app)/reports/loading.tsx` | Report prompt state before running | `SurfaceErrorState` + `reports/error.tsx` | Live report, 2x PNG Snapshot Card, unified PDF/Excel download | `reports/page.tsx` explicit `aria-live="polite"` + A4 Print |
| `/settings` | `(app)/settings/loading.tsx` | Default profile/security preferences | Toast & inline API validation errors + `settings/error.tsx` | Profile, `InputOtp` 2FA, WebAuthn Passkeys, `downloadExport` | Accessible `Tabs`, `InputOtp`, `Toggle` |
| `/tax-center` | `(app)/tax-center/loading.tsx` | `EmptyState` (`Log Deduction` CTA) | `SurfaceState` + `(app)/error.tsx` | Deductible queue & unified PDF schedule download | `SurfaceState` built-in `aria-live="polite"` |
| `/tours` | `(app)/tours/loading.tsx` | `EmptyState` (`Create Group Trip`) | `SurfaceState` + `(app)/error.tsx` | Active trip cards & participant balances | `SurfaceState` built-in `aria-live="polite"` |
| `/tours/new` | `(app)/tours/new/loading.tsx` | Blank validated form with realistic defaults | Toast error feedback + `(app)/error.tsx` | Redirects to created trip workspace | Labelled inputs & submit spinner |
| `/tours/join/[code]` | `Skeleton` + `(app)/tours/join/[code]/loading.tsx` | Code fallback state if no participants loaded | `SurfaceErrorState` + retry | Seat picker & account link CTA | Labelled `<Select>` & focus ring |
| `/tours/[id]` | `(app)/tours/[id]/loading.tsx` | `EmptyState` inside expense & checklist tabs | `SurfaceErrorState` + `(app)/error.tsx` | Expense splits, itinerary, invite copy & settlement | `SurfaceState` built-in `aria-live="polite"` |
| `/transactions` | `TableSkeleton` + `(app)/transactions/loading.tsx` | `EmptyState` (`"Quick Add Entry"`) | `SurfaceState` + `transactions/error.tsx` | Table/mobile swipe stream, scan OCR, bulk bar & CSV export | `SurfaceState` `aria-live="polite"` + Print A4 rules |
| `/transactions/[slug]/file/[token]` | `(app)/transactions/.../loading.tsx` | `EmptyState` if missing preview | Inline error + `notFound()` | Receipt/PDF attachment viewer | Safe fallback download link |
| `/wealth-goals` | `(app)/wealth-goals/loading.tsx` | Server redirect to `/goals` | `(app)/error.tsx` | Redirects cleanly to `/goals` | Server redirect |
