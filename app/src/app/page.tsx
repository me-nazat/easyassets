"use client";

import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useApp } from "@/contexts/AppContext";
import {
  blurIn,
  MOTION,
  resolveMotionVariant,
  riseIn,
  staggerContainer,
} from "@/lib/motion";
import { EasyAssetsLogo } from "@/components/brand/EasyAssetsLogo";
import { FeatureCard3D } from "@/components/landing/FeatureCard3D";
import { FinancialLineGraph } from "@/components/landing/FinancialLineGraph";
import { InteractiveMockup } from "@/components/landing/InteractiveMockup";
import { ScrollProgress } from "@/components/landing/ScrollProgress";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { MaterialIcon } from "@/components/ui/Icon";
import { SmoothScroll } from "@/components/ui/SmoothScroll";

const PROCESS_STEPS = [
  {
    step: "01",
    title: "Capture in seconds",
    detail:
      "Log BDT or foreign-currency entries by typing naturally, scanning a receipt with Gemini Vision, or importing a bank CSV.",
  },
  {
    step: "02",
    title: "Track the full month",
    detail:
      "Open My Month to inspect daily inflows and outflows on one calendar grid, then stress-test budgets and FIRE targets.",
  },
  {
    step: "03",
    title: "Settle and compound",
    detail:
      "Split household bills, run live group trip budgets, and act on concrete savings opportunities surfaced by your AI coach.",
  },
];

const BENTO_CAPABILITIES = [
  {
    span: "lg:col-span-7",
    elevated: true,
    icon: "account_balance_wallet",
    tone: "primary" as const,
    eyebrow: "Multi-Currency Balance Sheet",
    title: "Net Worth & BDT (৳) Ledger",
    body: "BDT default across bank accounts, bKash/Nagad wallets, cash reserves, and investments, with hourly open.er-api.com conversions across USD, EUR, GBP, INR, CAD, and AUD.",
    metric: "9 live FX corridors · Original amount preserved",
  },
  {
    span: "lg:col-span-5",
    elevated: false,
    icon: "auto_awesome",
    tone: "emerald" as const,
    eyebrow: "Grounded AI Coaching",
    title: "Streaming Coach & Silent Capture",
    body: "Token-by-token coaching built directly from your active category limits, emergency runway, and 5-pillar Health Score — plus one-tap confirmation before writing to your ledger.",
    metric: "Interactive & Silent Storage modes",
  },
  {
    span: "lg:col-span-4",
    elevated: false,
    icon: "calendar_month",
    tone: "primary" as const,
    eyebrow: "Daily Control",
    title: "My Month Calendar",
    body: "Every calendar cell summarizes daily earnings, spending, and net delta, opening an instant day drawer for full create, edit, duplicate, and delete control.",
    metric: "365-day & monthly intensity heatmaps",
  },
  {
    span: "lg:col-span-8",
    elevated: false,
    icon: "local_fire_department",
    tone: "emerald" as const,
    eyebrow: "Long-Horizon Planning",
    title: "What-If Scenarios & FIRE Modeling",
    body: "Adjust income shifts, category spending, and extra monthly deposits client-side with zero latency, then compare Lean, Regular, and Fat FIRE compounding horizons and SWR tables.",
    metric: "12-month delta + Safe Withdrawal Rate sensitivity",
  },
  {
    span: "lg:col-span-6",
    elevated: false,
    icon: "group",
    tone: "primary" as const,
    eyebrow: "Shared Ledgers",
    title: "Bill Splits & Live Trip Budgets",
    body: "Split shared meals equally, by percentage, or by exact Taka amounts, and coordinate group itineraries, packing checklists, and minimal settlement transfers over live SSE.",
    metric: "Real-time group sync · Minimal transfer solver",
  },
  {
    span: "lg:col-span-6",
    elevated: false,
    icon: "verified_user",
    tone: "emerald" as const,
    eyebrow: "Hardened Vault",
    title: "Passkeys, TOTP 2FA & Field Encryption",
    body: "Sign in with biometric WebAuthn passkeys or 6-digit TOTP authenticators, revoke individual device sessions, and store sensitive values behind AES-256-GCM field encryption.",
    metric: "bcrypt cost 12 · Immutable audit log",
  },
];

const INFRASTRUCTURE_BADGES = [
  {
    icon: "lock",
    label: "AES-256-GCM Vault",
    detail: "Field-level encryption for sensitive amounts & tokens",
  },
  {
    icon: "fingerprint",
    label: "WebAuthn FIDO2",
    detail: "Biometric passkeys & TOTP recovery codes",
  },
  {
    icon: "currency_exchange",
    label: "BDT + 9 Currencies",
    detail: "Hourly FX sync with original currency preserved",
  },
  {
    icon: "description",
    label: "PDF & Excel Export",
    detail: "Branded multi-sheet workbooks & audit statements",
  },
  {
    icon: "offline_pin",
    label: "Installable PWA",
    detail: "Offline recovery shell & mobile-first gestures",
  },
  {
    icon: "neurology",
    label: "BYOK AI Engine",
    detail: "Supports Gemini Vision & OpenRouter coaching",
  },
];

export default function LandingPage() {
  const { user, theme, toggleTheme } = useApp();
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const auroraY = useTransform(scrollYProgress, [0, 1], [0, -72]);

  return (
    <SmoothScroll enabled>
      <div className="relative min-h-dvh bg-[var(--ea-bg)] text-[var(--ea-ink)] overflow-x-hidden">
        <ScrollProgress />

        {/* Ambient Aurora Mesh (subtle background depth, <= 0.12 opacity) */}
        <motion.div
          aria-hidden="true"
          style={reduced ? undefined : { y: auroraY }}
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        >
          <div className="absolute -top-44 left-[-10%] h-[420px] w-[420px] rounded-full bg-primary/[0.10] blur-[120px] ea-aurora" />
          <div className="absolute bottom-[-10%] right-[-8%] h-[380px] w-[380px] rounded-full bg-accent-emerald/[0.08] blur-[120px] ea-aurora" />
        </motion.div>

        {/* 1. Sticky Glass Header */}
        <header className="sticky top-0 z-40 ea-glass border-b border-[var(--ea-divider)]">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
            <Link href="/" aria-label="EasyAssets Home">
              <EasyAssetsLogo />
            </Link>

            <nav
              aria-label="Marketing sections"
              className="hidden md:flex items-center gap-8 text-sm font-medium text-[var(--ea-ink-secondary)]"
            >
              <a href="#features" className="hover:text-[var(--ea-ink)] transition-colors">
                Capabilities
              </a>
              <a href="#how-it-works" className="hover:text-[var(--ea-ink)] transition-colors">
                Workflow
              </a>
              <a href="#pricing" className="hover:text-[var(--ea-ink)] transition-colors">
                Architecture
              </a>
              <a href="#security" className="hover:text-[var(--ea-ink)] transition-colors">
                Security
              </a>
            </nav>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={(e) => toggleTheme(e)}
                aria-label="Toggle theme"
                className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] hover:border-[var(--ea-border-strong)] active:scale-[0.97] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] transition-colors cursor-pointer"
              >
                <MaterialIcon
                  name={theme === "dark" ? "light_mode" : "dark_mode"}
                  size={20}
                  className={theme === "dark" ? "text-[var(--ea-amber-text)]" : ""}
                />
              </button>
              {user ? (
                <Link href="/dashboard">
                  <Button size="sm" sheen>
                    Go to Dashboard
                  </Button>
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="hidden sm:inline-flex h-10 items-center px-3 text-xs font-semibold text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] rounded-[var(--radius-control)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]"
                  >
                    Sign In
                  </Link>
                  <Link href="/register">
                    <Button size="sm" sheen>
                      Open Free Vault
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="relative z-10">
          {/* 2. Hero with Noise Texture Overlay */}
          <section className="ea-noise mx-auto max-w-7xl px-4 py-[var(--ea-section-y)] sm:px-6">
            <div className="relative z-10 grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
              <motion.div
                variants={resolveMotionVariant(staggerContainer, reduced, "opacity")}
                initial="hidden"
                animate="visible"
                className="lg:col-span-6 space-y-6"
              >
                <motion.div variants={resolveMotionVariant(riseIn, reduced, "opacity")}>
                  <Badge tone="primary" dot>
                    Every asset. Every decision. One intelligent platform.
                  </Badge>
                </motion.div>

                <motion.h1
                  variants={resolveMotionVariant(blurIn, reduced, "opacity")}
                  className="font-heading ea-type-display font-semibold text-[var(--ea-ink)]"
                >
                  Account for every Taka, balance, and{" "}
                  <span className="font-display italic font-medium ea-text-gradient">
                    tomorrow.
                  </span>
                </motion.h1>

                <motion.p
                  variants={resolveMotionVariant(riseIn, reduced, "opacity")}
                  className="max-w-[60ch] text-base sm:text-lg leading-relaxed text-[var(--ea-ink-secondary)]"
                >
                  EasyAssets brings BDT and multi-currency accounts, category budgets, your My Month daily calendar, FIRE projections, and group trip splits into one private, encrypted ledger.
                </motion.p>

                <motion.div
                  variants={resolveMotionVariant(riseIn, reduced, "opacity")}
                  className="flex flex-wrap items-center gap-3 pt-1"
                >
                  <Link href={user ? "/dashboard" : "/register"}>
                    <Button
                      size="lg"
                      sheen
                      rightIcon={<MaterialIcon name="arrow_forward" size={20} />}
                    >
                      {user ? "Open Dashboard" : "Create Free Vault"}
                    </Button>
                  </Link>
                  <a href="#how-it-works">
                    <Button size="lg" variant="secondary">
                      See How It Works
                    </Button>
                  </a>
                </motion.div>

                {/* Honest Product & Household Strip (opposing gentle float loops <= 6px) */}
                <motion.div
                  variants={resolveMotionVariant(riseIn, reduced, "opacity")}
                  className="flex flex-wrap items-center gap-4 pt-5 border-t border-[var(--ea-divider)]"
                >
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    {["৳", "$", "€", "£"].map((sym, idx) => (
                      <motion.span
                        key={sym}
                        animate={
                          reduced
                            ? undefined
                            : { y: idx % 2 === 0 ? [-3, 3, -3] : [3, -3, 3] }
                        }
                        transition={
                          reduced
                            ? undefined
                            : {
                              duration: 6 + idx * 0.65,
                              repeat: Infinity,
                              ease: MOTION.easings.standard,
                            }
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-[var(--ea-radius-sm)] border border-[var(--ea-border)] bg-[var(--ea-surface)] font-heading text-xs font-semibold text-[var(--ea-ink)] tabular-nums"
                      >
                        {sym}
                      </motion.span>
                    ))}
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-[var(--ea-ink)]">
                      Built for BDT (৳) &amp; multi-currency households
                    </p>
                    <p className="text-xs text-[var(--ea-ink-muted)]">
                      English &amp; বাংলা interfaces · Live FX conversion · Zero third-party ads
                    </p>
                  </div>
                </motion.div>
              </motion.div>

              <div className="lg:col-span-6">
                <InteractiveMockup />
              </div>
            </div>
          </section>

          {/* 3. Process Workflow */}
          <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-[var(--ea-section-y)] sm:px-6 border-t border-[var(--ea-divider)]">
            <motion.div
              variants={resolveMotionVariant(blurIn, reduced, "opacity")}
              initial="hidden"
              whileInView="visible"
              viewport={MOTION.viewport.standard}
              className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end mb-10"
            >
              <div className="lg:col-span-7 space-y-2">
                <p className="ea-type-caption font-semibold text-[var(--ea-primary-text)]">
                  Daily Workflow
                </p>
                <h2 className="font-heading text-2xl sm:text-4xl font-semibold tracking-tight text-[var(--ea-ink)]">
                  Three steps from scattered spreadsheets to{" "}
                  <span className="font-display italic font-medium text-[var(--ea-primary-text)]">
                    ordered
                  </span>{" "}
                  finances.
                </h2>
              </div>
              <p className="lg:col-span-5 text-sm leading-relaxed text-[var(--ea-ink-muted)] max-w-[56ch]">
                Every transaction feeds your budgets, My Month calendar, 5-pillar Health Score, and 12-month projections automatically without duplicate manual entry.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {PROCESS_STEPS.map((item, idx) => (
                <FeatureCard3D
                  key={item.step}
                  delay={idx * 0.06}
                  elevated={idx === 1}
                  className={
                    idx === 0
                      ? "lg:col-span-3"
                      : idx === 1
                        ? "lg:col-span-5"
                        : "lg:col-span-4"
                  }
                >
                  <div className="flex items-center justify-between">
                    <span className="font-heading text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ea-primary-text)] tabular-nums">
                      Step {item.step}
                    </span>
                    <span className="h-px flex-1 mx-3 bg-[var(--ea-divider)]" />
                  </div>
                  <h3 className="font-heading text-lg font-semibold text-[var(--ea-ink)] mt-4">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[var(--ea-ink-secondary)] leading-relaxed mt-2">
                    {item.detail}
                  </p>
                </FeatureCard3D>
              ))}
            </div>
          </section>

          {/* 4. Quieter Security & Infrastructure Strip */}
          <section id="security" className="border-y border-[var(--ea-divider)] bg-[var(--ea-surface)]/50 py-10">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
              <p className="text-center ea-type-caption font-semibold text-[var(--ea-ink-muted)]">
                Security &amp; infrastructure
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {INFRASTRUCTURE_BADGES.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-start gap-3 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-bg)]/70 px-4 py-3.5"
                  >
                    <MaterialIcon
                      name={item.icon}
                      size={20}
                      className="text-[var(--ea-ink-muted)] mt-0.5"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--ea-ink)]">{item.label}</p>
                      <p className="text-xs text-[var(--ea-ink-muted)] leading-snug mt-0.5">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 5. Asymmetric Bento Capabilities */}
          <section id="features" className="mx-auto max-w-7xl px-4 py-[var(--ea-section-y)] sm:px-6">
            <motion.div
              variants={resolveMotionVariant(blurIn, reduced, "opacity")}
              initial="hidden"
              whileInView="visible"
              viewport={MOTION.viewport.standard}
              className="max-w-2xl space-y-2 mb-10"
            >
              <p className="ea-type-caption font-semibold text-[var(--ea-primary-text)]">
                Capabilities
              </p>
              <h2 className="font-heading text-2xl sm:text-4xl font-semibold tracking-tight text-[var(--ea-ink)]">
                Thirty-three modules under one{" "}
                <span className="font-display italic font-medium text-[var(--ea-primary-text)]">
                  coherent
                </span>{" "}
                roof.
              </h2>
              <p className="text-sm text-[var(--ea-ink-secondary)] leading-relaxed max-w-[62ch]">
                Every workspace shares the same encrypted ledger, base currency rates, and deterministic math engine so numbers never contradict each other across screens.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {BENTO_CAPABILITIES.map((card, idx) => (
                <FeatureCard3D
                  key={card.title}
                  delay={idx * 0.04}
                  elevated={card.elevated}
                  className={card.span}
                >
                  <div className="flex h-full flex-col justify-between gap-5">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <span className="ea-type-caption font-semibold text-[var(--ea-ink-muted)]">
                          {card.eyebrow}
                        </span>
                        <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] text-[var(--ea-primary-text)]">
                          <MaterialIcon name={card.icon} size={20} />
                        </span>
                      </div>
                      <h3 className="font-heading text-lg font-semibold text-[var(--ea-ink)]">
                        {card.title}
                      </h3>
                      <p className="text-sm text-[var(--ea-ink-secondary)] leading-relaxed max-w-[64ch]">
                        {card.body}
                      </p>
                    </div>
                    <div className="border-t border-[var(--ea-divider)] pt-3 text-xs font-medium text-[var(--ea-ink-muted)]">
                      {card.metric}
                    </div>
                  </div>
                </FeatureCard3D>
              ))}
            </div>
          </section>

          {/* 6. Trajectory Visualization + Transparent Vault Tier */}
          <section id="pricing" className="mx-auto max-w-7xl px-4 py-[var(--ea-section-y)] sm:px-6 border-t border-[var(--ea-divider)]">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-7 ea-surface rounded-[var(--ea-radius-lg)] p-6 sm:p-8 flex flex-col justify-between gap-6">
                <motion.div
                  variants={resolveMotionVariant(blurIn, reduced, "opacity")}
                  initial="hidden"
                  whileInView="visible"
                  viewport={MOTION.viewport.standard}
                  className="flex flex-wrap items-start justify-between gap-3"
                >
                  <div>
                    <Badge tone="emerald">Live Trajectory Loop</Badge>
                    <h2 className="font-heading text-2xl font-semibold text-[var(--ea-ink)] mt-2.5">
                      Watch monthly surplus build real{" "}
                      <span className="font-display italic font-medium text-[var(--ea-emerald-text)]">
                        clarity.
                      </span>
                    </h2>
                    <p className="text-xs text-[var(--ea-ink-muted)] mt-1 max-w-[54ch]">
                      Historical net worth paired with deterministic 6-month surplus projections in your chosen currency.
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
                      Unified Modules
                    </span>
                    <AnimatedCounter
                      value={33}
                      suffix=" routes"
                      className="block font-heading text-xl font-bold text-[var(--ea-primary-text)]"
                    />
                  </div>
                </motion.div>
                <FinancialLineGraph />
              </div>

              <div className="lg:col-span-5">
                <div className="ea-surface-elevated rounded-[var(--ea-radius-lg)] p-6 sm:p-8 h-full flex flex-col justify-between gap-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-heading text-lg font-semibold text-[var(--ea-ink)]">
                        EasyAssets Personal Vault
                      </span>
                      <Badge tone="emerald">No Subscription</Badge>
                    </div>
                    <p className="font-heading text-3xl font-bold tabular-nums text-[var(--ea-ink)]">
                      ৳0{" "}
                      <span className="text-sm font-normal text-[var(--ea-ink-muted)]">
                        / month
                      </span>
                    </p>
                    <ul className="space-y-2.5 text-sm text-[var(--ea-ink-secondary)] pt-2 border-t border-[var(--ea-divider)]">
                      {[
                        "Unlimited BDT and foreign-currency accounts",
                        "My Month interactive calendar, budgets, and FIRE curve",
                        "Passkeys, TOTP 2FA, and AES-256-GCM field encryption",
                        "Bill Splitter and live SSE Trip Budget workspaces",
                        "Bring your own Gemini or OpenRouter API key",
                      ].map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5">
                          <MaterialIcon
                            name="check"
                            size={20}
                            className="text-[var(--ea-emerald-text)] mt-0.5"
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link href={user ? "/dashboard" : "/register"} className="block">
                    <Button className="w-full" size="lg" sheen>
                      {user ? "Go to Dashboard" : "Launch Your Vault"}
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </section>

          {/* 7. Bottom CTA with Noise Texture Overlay */}
          <section className="mx-auto max-w-7xl px-4 pb-[var(--ea-section-y)] sm:px-6">
            <div className="ea-noise relative overflow-hidden rounded-[var(--ea-radius-lg)] ea-surface-elevated p-8 sm:p-14 text-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-primary/10 via-transparent to-accent-emerald/10"
              />
              <motion.div
                variants={resolveMotionVariant(blurIn, reduced, "opacity")}
                initial="hidden"
                whileInView="visible"
                viewport={MOTION.viewport.standard}
                className="relative z-10 max-w-2xl mx-auto space-y-5"
              >
                <p className="ea-type-caption font-semibold text-[var(--ea-primary-text)]">
                  Ready when you are
                </p>
                <h2 className="font-heading text-2xl sm:text-4xl font-semibold text-[var(--ea-ink)]">
                  A financial ledger that stays strictly{" "}
                  <span className="font-display italic font-medium ea-text-gradient">
                    yours.
                  </span>
                </h2>
                <p className="text-sm sm:text-base text-[var(--ea-ink-secondary)] max-w-[58ch] mx-auto leading-relaxed">
                  Start in English or বাংলা with BDT (৳) defaults, passkey security, and instant PDF or multi-sheet Excel statements.
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <Link href={user ? "/dashboard" : "/register"}>
                    <Button size="lg" sheen>
                      Create Free Vault
                    </Button>
                  </Link>
                  <Link href="/login">
                    <Button size="lg" variant="secondary">
                      Sign In
                    </Button>
                  </Link>
                </div>
              </motion.div>
            </div>
          </section>
        </main>

        {/* 8. Footer */}
        <footer className="border-t border-[var(--ea-divider)] bg-[var(--ea-surface)] py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-10">
            <div className="grid grid-cols-2 gap-8 md:grid-cols-5">
              <div className="col-span-2 md:col-span-1 space-y-3">
                <EasyAssetsLogo />
                <p className="text-xs text-[var(--ea-ink-muted)] leading-relaxed">
                  Every asset. Every decision. One intelligent platform.
                </p>
              </div>
              {[
                {
                  heading: "Platform",
                  links: [
                    { label: "Dashboard", href: "/dashboard" },
                    { label: "Transactions", href: "/transactions" },
                    { label: "My Month", href: "/my-month" },
                    { label: "Budgets", href: "/budget" },
                  ],
                },
                {
                  heading: "Planning",
                  links: [
                    { label: "What-If Simulator", href: "/forecast" },
                    { label: "FIRE Planner", href: "/fire" },
                    { label: "Net Worth", href: "/networth" },
                    { label: "Debt Payoff", href: "/debts" },
                  ],
                },
                {
                  heading: "Collaboration",
                  links: [
                    { label: "Bill Splitter", href: "/bill-split" },
                    { label: "Trip Budgets", href: "/tours" },
                    { label: "Household", href: "/household" },
                    { label: "AI Coach", href: "/chat" },
                  ],
                },
                {
                  heading: "Security",
                  links: [
                    { label: "Settings & 2FA", href: "/settings" },
                    { label: "Audit History", href: "/history" },
                    { label: "Sign In", href: "/login" },
                    { label: "Create Vault", href: "/register" },
                  ],
                },
              ].map((col) => (
                <div key={col.heading} className="space-y-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink)]">
                    {col.heading}
                  </p>
                  <ul className="space-y-2 text-xs text-[var(--ea-ink-secondary)]">
                    {col.links.map((link) => (
                      <li key={link.href}>
                        <Link href={link.href} className="hover:text-[var(--ea-primary-text)] transition-colors">
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--ea-divider)] pt-6 text-xs text-[var(--ea-ink-muted)]">
              <span>© 2026 EasyAssets. Every asset. Every decision.</span>
              <span>Default currency BDT (৳) · English &amp; বাংলা</span>
            </div>
          </div>
        </footer>
      </div>
    </SmoothScroll>
  );
}
