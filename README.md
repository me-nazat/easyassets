<div align="center">

<img src="app/public/easyassets-logo.png" alt="EasyAssets Logo" width="84" height="84" />

# EasyAssets

### *Every asset. Every decision. One intelligent platform.*

[![Next.js](https://img.shields.io/badge/Next.js-16.2.6-136dec?style=flat-square)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19.2.3-10b981?style=flat-square)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-136dec?style=flat-square)](https://typescriptlang.org)
[![Database](https://img.shields.io/badge/Turso-libSQL-10b981?style=flat-square)](https://turso.tech)

</div>

EasyAssets is a full-stack personal-finance platform engineered with **Next.js 16.2.6 (App Router)**, **React 19.2.3**, **Tailwind CSS v4**, and **Turso/libSQL**. It unifies net-worth tracking, budgets, an interactive monthly command center, AI financial coaching, client-side What-If & FIRE planners, bill splitting, and real-time SSE trip budget management — with **BDT (৳)** as the default currency, full multi-currency support, and **English + বাংলা** localization.

---

## Architecture

```text
app/src/
├── app/
│   ├── (app)/          # 33 authenticated application routes
│   ├── api/            # Thin Zod-validated API route handlers
│   ├── login/          # Sign-in + TOTP 2FA + WebAuthn passkeys + Guest preview
│   ├── register/       # Account & default BDT wallet creation
│   ├── globals.css     # Tailwind v4 @theme inline design tokens
│   ├── layout.tsx      # Geist, Outfit, Playfair fonts + SW + theme boot
│   └── page.tsx        # Animated marketing landing page
├── components/
│   ├── brand/          # EasyAssets geometric logo mark
│   ├── charts/         # Recharts 3 & Chart.js 4 data visualizations
│   ├── landing/        # Parallax, 3D tilt, interactive mockup & SVG draw loop
│   ├── layout/         # AppShell, CommandPalette (⌘K), QuickAddModal, GuestGuard
│   └── ui/             # 20+ token-driven UI primitives & shimmer skeletons
├── contexts/           # AppContext (theme, BDT/multi-currency, en/bn locale)
├── db/
│   └── schema/         # Drizzle ORM schema (Turso dialect, minor-unit integers)
├── repositories/       # Parameterized SQL DAOs scoped by user_id
├── services/           # Business logic, auth, reporting & dashboard aggregation
├── lib/                # Env validation, AES-256-GCM crypto, AI, TOTP, rate limiting
└── locales/            # en.json & bn.json dictionaries
```

---

## Tech Stack

| Layer | Technology |
|:---|:---|
| Framework | Next.js 16.2.6 (App Router) · React 19.2.3 · TypeScript 5 (strict) |
| Styling & Motion | Tailwind CSS v4 (`@theme inline`) · Framer Motion 12 · Lenis 1.3 |
| Charts | Recharts 3 · Chart.js 4 + react-chartjs-2 5 |
| Database | Turso / libSQL (`@libsql/client` 0.17) · Drizzle ORM 0.45 (`drizzle-kit` 0.31) |
| Auth & Security | `jose` 6 · `bcryptjs` 3 (cost 12) · `@simplewebauthn` 13 · `otpauth` 9 · `@upstash/redis` 1.38 |
| AI & Sync | `@google/generative-ai` 0.24 · OpenRouter · `googleapis` 171 · `@heyputer/puter.js` 2.2 |
| Exports & PWA | `jspdf` 4 + `jspdf-autotable` 5 · `exceljs` 4.4 · Self-healing Service Worker + `idb` 8 |
| Testing | Vitest 4.1 · Playwright 1.60 · ESLint 9 |

---

## Getting Started

```bash
cd app
npm install
cp .env.example .env.local
npx drizzle-kit migrate
npm run db:seed    # populates 12-month demo dataset (demo@easyassets.app)
npm run dev
```

### Verification Commands

```bash
cd app
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

---

<div align="center">
<sub>© 2026 EasyAssets · Every asset. Every decision. One intelligent platform.</sub>
</div>
