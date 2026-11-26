"use client";

import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRightIcon,
  CalendarDaysIcon,
  ChartBarIcon,
  ChatBubbleLeftRightIcon,
  CheckIcon,
  FireIcon,
  GlobeAltIcon,
  MoonIcon,
  ShieldCheckIcon,
  SparklesIcon,
  SunIcon,
} from "@heroicons/react/24/outline";
import { useApp } from "@/contexts/AppContext";
import {
  EA_EASE,
  EA_VIEWPORT,
  fadeUpVariants,
  staggerParentVariants,
} from "@/lib/motion";
import { EasyAssetsLogo } from "@/components/brand/EasyAssetsLogo";
import { FeatureCard3D } from "@/components/landing/FeatureCard3D";
import { FinancialLineGraph } from "@/components/landing/FinancialLineGraph";
import { InteractiveMockup } from "@/components/landing/InteractiveMockup";
import { ScrollProgress } from "@/components/landing/ScrollProgress";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { SmoothScroll } from "@/components/ui/SmoothScroll";

const PROCESS_STEPS = [
  {
    step: "01",
    title: "Capture in seconds",
    detail:
      "Log in BDT or any ISO-4217 currency with natural language, Gemini Vision receipt scanning, or CSV bank import.",
  },
  {
    step: "02",
    title: "Model every decision",
    detail:
      "Inspect your My Month calendar, test What-If scenarios in real time, and stress-test your FIRE horizon.",
  },
  {
    step: "03",
    title: "Collaborate & compound",
    detail:
      "Split shared bills, run live SSE trip budgets, and let EasyAssets Coach surface savings opportunities.",
  },
];

const FEATURE_CARDS = [
  {
    icon: ChartBarIcon,
    title: "Net Worth & Multi-Currency",
    body: "BDT (৳) default with hourly open.er-api.com conversions across USD, EUR, GBP, INR, CAD, and AUD.",
  },
  {
    icon: ChatBubbleLeftRightIcon,
    title: "Streaming AI Coach",
    body: "Token-by-token coaching grounded in your live budgets, cash buffer, and top spending categories.",
  },
  {
    icon: CalendarDaysIcon,
    title: "My Month Control Room",
    body: "Every calendar cell shows daily income, expenses, and net delta with instant day-drawer editing.",
  },
  {
    icon: FireIcon,
    title: "What-If & FIRE Simulators",
    body: "Client-side 12-month trajectory sliders plus Lean, Regular, and Fat FIRE compounding curves.",
  },
  {
    icon: GlobeAltIcon,
    title: "Bill Splits & Trip Manager",
    body: "Real-time SSE trip ledgers, itinerary planner, packing checklists, and minimal-transfer settlements.",
  },
  {
    icon: ShieldCheckIcon,
    title: "Passkeys, 2FA & Encryption",
    body: "WebAuthn biometric passkeys, TOTP 2FA, session revocation, bcrypt cost 12, and AES-256-GCM fields.",
  },
];

const TRUST_PARTNERS = [
  "Turso Edge SQL",
  "Gemini Vision AI",
  "OpenRouter Pro",
  "WebAuthn FIDO2",
  "BDT + 9 Currencies",
  "Google Drive Vault",
];

export default function LandingPage() {
  const { user, theme, toggleTheme } = useApp();
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const auroraY = useTransform(scrollYProgress, [0, 1], [0, -90]);

  return (
    <SmoothScroll enabled>
      <div className="relative min-h-dvh bg-[var(--ea-bg)] text-[var(--ea-ink)] overflow-x-hidden">
        <ScrollProgress />

        {/* Parallax Ambient Aurora Mesh */}
        <motion.div
          aria-hidden="true"
          style={reduced ? undefined : { y: auroraY }}
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        >
          <div className="absolute -top-44 left-[-10%] h-[420px] w-[420px] rounded-full bg-primary/14 blur-[120px] ea-aurora" />
          <div className="absolute bottom-[-10%] right-[-8%] h-[380px] w-[380px] rounded-full bg-accent-emerald/12 blur-[120px] ea-aurora" />
        </motion.div>

        {/* 1. Header */}
        <header className="sticky top-0 z-40 ea-glass border-b border-[var(--ea-border)]">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
            <Link href="/" aria-label="EasyAssets Home">
              <EasyAssetsLogo />
            </Link>

            <nav aria-label="Marketing sections" className="hidden md:flex items-center gap-8 text-sm font-medium text-[var(--ea-ink-secondary)]">
              <a href="#features" className="hover:text-[var(--ea-ink)] transition-colors">
                Features
              </a>
              <a href="#how-it-works" className="hover:text-[var(--ea-ink)] transition-colors">
                How it works
              </a>
              <a href="#pricing" className="hover:text-[var(--ea-ink)] transition-colors">
                Pricing
              </a>
              <a href="#about" className="hover:text-[var(--ea-ink)] transition-colors">
                About
              </a>
            </nav>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--ea-border)] bg-[var(--ea-surface)] text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] cursor-pointer"
              >
                {theme === "dark" ? (
                  <SunIcon className="h-4 w-4 text-accent-amber" />
                ) : (
                  <MoonIcon className="h-4 w-4" />
                )}
              </button>
              {user ? (
                <Link href="/dashboard">
                  <Button size="sm">Go to Dashboard</Button>
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="hidden sm:inline-flex px-3 py-2 text-xs font-semibold text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)]"
                  >
                    Sign In
                  </Link>
                  <Link href="/register">
                    <Button size="sm">Go to Dashboard</Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="relative z-10">
          {/* 2. Hero */}
          <section className="mx-auto max-w-7xl px-4 pt-16 pb-20 sm:px-6 lg:pt-24 lg:pb-28">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
              <motion.div
                variants={reduced ? undefined : staggerParentVariants}
                initial={reduced ? undefined : "hidden"}
                animate={reduced ? undefined : "visible"}
                className="lg:col-span-6 space-y-6"
              >
                <motion.div variants={reduced ? undefined : fadeUpVariants}>
                  <Badge tone="primary" dot>
                    Every asset. Every decision. One intelligent platform.
                  </Badge>
                </motion.div>

                <motion.h1
                  variants={reduced ? undefined : fadeUpVariants}
                  className="font-display text-4xl font-semibold tracking-tight text-[var(--ea-ink)] sm:text-5xl lg:text-6xl leading-[1.08]"
                >
                  Clarity over every Taka, account, and{" "}
                  <span className="italic ea-text-gradient">tomorrow.</span>
                </motion.h1>

                <motion.p
                  variants={reduced ? undefined : fadeUpVariants}
                  className="max-w-xl text-base sm:text-lg leading-relaxed text-[var(--ea-ink-secondary)]"
                >
                  EasyAssets brings net-worth tracking, budgets, interactive monthly calendars, AI financial coaching, FIRE modeling, and group trip ledgers into one calm, encrypted workspace.
                </motion.p>

                <motion.div
                  variants={reduced ? undefined : fadeUpVariants}
                  className="flex flex-wrap items-center gap-3 pt-1"
                >
                  <Link href={user ? "/dashboard" : "/register"}>
                    <Button size="lg" rightIcon={<ArrowRightIcon className="h-4 w-4" />}>
                      {user ? "Open Dashboard" : "Create Free Vault"}
                    </Button>
                  </Link>
                  <a href="#how-it-works">
                    <Button size="lg" variant="secondary">
                      See How It Works
                    </Button>
                  </a>
                </motion.div>

                {/* Social Proof */}
                <motion.div
                  variants={reduced ? undefined : fadeUpVariants}
                  className="flex items-center gap-4 pt-4 border-t border-[var(--ea-border)]"
                >
                  <div className="flex -space-x-2.5">
                    {["AR", "NF", "SK", "TH"].map((initials, idx) => (
                      <span
                        key={initials}
                        className={`flex h-9 w-9 items-center justify-center rounded-full border-2 border-[var(--ea-bg)] text-[11px] font-bold text-white ${
                          idx % 2 === 0 ? "bg-primary" : "bg-accent-emerald"
                        }`}
                      >
                        {initials}
                      </span>
                    ))}
                  </div>
                  <div>
                    <div className="flex items-center gap-0.5 text-accent-amber text-xs" aria-label="5 out of 5 stars">
                      {"★★★★★"}
                    </div>
                    <p className="text-xs text-[var(--ea-ink-secondary)]">
                      Built for <strong className="text-[var(--ea-ink)]">BDT &amp; multi-currency</strong> households
                    </p>
                  </div>
                </motion.div>
              </motion.div>

              <div className="lg:col-span-6">
                <InteractiveMockup />
              </div>
            </div>
          </section>

          {/* 3. ProcessFlow */}
          <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
            <motion.div
              initial={reduced ? undefined : { opacity: 0, y: 18 }}
              whileInView={reduced ? undefined : { opacity: 1, y: 0 }}
              viewport={EA_VIEWPORT}
              transition={{ duration: 0.48, ease: EA_EASE }}
              className="max-w-2xl space-y-2 mb-10"
            >
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">How it works</p>
              <h2 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-[var(--ea-ink)]">
                Three steps from scattered accounts to calm control.
              </h2>
            </motion.div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {PROCESS_STEPS.map((item, idx) => (
                <FeatureCard3D key={item.step} delay={idx * 0.06}>
                  <span className="font-heading text-xs font-bold tracking-widest text-primary">
                    STEP {item.step}
                  </span>
                  <h3 className="font-heading text-xl font-bold text-[var(--ea-ink)] mt-2">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[var(--ea-ink-secondary)] leading-relaxed mt-2">
                    {item.detail}
                  </p>
                </FeatureCard3D>
              ))}
            </div>
          </section>

          {/* 4. PartnerLogos */}
          <section id="about" className="border-y border-[var(--ea-border)] bg-[var(--ea-surface)]/60 py-10">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <p className="text-center text-xs font-semibold uppercase tracking-[0.2em] text-[var(--ea-ink-muted)] mb-6">
                Engineered on verifiable financial &amp; security infrastructure
              </p>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6 text-center">
                {TRUST_PARTNERS.map((partner) => (
                  <div
                    key={partner}
                    className="rounded-xl border border-[var(--ea-border)] bg-[var(--ea-surface)] px-3 py-3 text-xs font-semibold text-[var(--ea-ink-secondary)]"
                  >
                    {partner}
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 5. FeaturesSection */}
          <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
            <motion.div
              initial={reduced ? undefined : { opacity: 0, y: 18 }}
              whileInView={reduced ? undefined : { opacity: 1, y: 0 }}
              viewport={EA_VIEWPORT}
              transition={{ duration: 0.48, ease: EA_EASE }}
              className="max-w-2xl space-y-2 mb-10"
            >
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Capabilities</p>
              <h2 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-[var(--ea-ink)]">
                Every personal-finance tool in one coherent architecture.
              </h2>
            </motion.div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {FEATURE_CARDS.map((card, idx) => {
                const Icon = card.icon;
                return (
                  <FeatureCard3D key={card.title} delay={idx * 0.05}>
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/12 text-primary">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="font-heading text-lg font-bold text-[var(--ea-ink)] mt-4">
                      {card.title}
                    </h3>
                    <p className="text-sm text-[var(--ea-ink-secondary)] leading-relaxed mt-2">
                      {card.body}
                    </p>
                  </FeatureCard3D>
                );
              })}
            </div>
          </section>

          {/* 6. DataVizSection + Pricing */}
          <section id="pricing" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
              <div className="lg:col-span-7 ea-surface rounded-3xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <Badge tone="emerald">Live Trajectory Loop</Badge>
                    <h2 className="font-heading text-2xl font-bold text-[var(--ea-ink)] mt-2">
                      Watch surplus compound in real time
                    </h2>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-[var(--ea-ink-muted)]">Tracked Insights</span>
                    <AnimatedCounter
                      value={33}
                      suffix=" modules"
                      className="block font-heading text-xl font-bold text-primary"
                    />
                  </div>
                </div>
                <FinancialLineGraph />
              </div>

              <div className="lg:col-span-5 space-y-4">
                <div className="ea-surface-elevated rounded-3xl p-6 sm:p-8 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-heading text-lg font-bold text-[var(--ea-ink)]">
                      EasyAssets Personal Vault
                    </span>
                    <Badge tone="emerald">Free Forever</Badge>
                  </div>
                  <p className="font-heading text-3xl font-bold tabular-nums text-[var(--ea-ink)]">
                    ৳0 <span className="text-sm font-normal text-[var(--ea-ink-muted)]">/ month</span>
                  </p>
                  <ul className="space-y-2.5 text-sm text-[var(--ea-ink-secondary)]">
                    {[
                      "Unlimited BDT & multi-currency accounts",
                      "My Month calendar, budgets & FIRE simulator",
                      "Passkeys, TOTP 2FA & field-level AES-256-GCM",
                      "Bill Splitter & live SSE Trip Budget Manager",
                      "Bring-your-own Gemini or OpenRouter AI keys",
                    ].map((feat) => (
                      <li key={feat} className="flex items-center gap-2">
                        <CheckIcon className="h-4 w-4 shrink-0 text-accent-emerald" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href={user ? "/dashboard" : "/register"} className="block pt-2">
                    <Button className="w-full" size="lg">
                      {user ? "Go to Dashboard" : "Launch Your Vault"}
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </section>

          {/* 7. TestimonialSection */}
          <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
            <motion.blockquote
              initial={reduced ? undefined : { opacity: 0, y: 18 }}
              whileInView={reduced ? undefined : { opacity: 1, y: 0 }}
              viewport={EA_VIEWPORT}
              transition={{ duration: 0.5, ease: EA_EASE }}
              className="ea-surface rounded-3xl p-8 sm:p-12 text-center space-y-5"
            >
              <SparklesIcon className="h-7 w-7 mx-auto text-primary" />
              <p className="font-display text-xl sm:text-2xl italic text-[var(--ea-ink)] leading-relaxed">
                &ldquo;EasyAssets replaced three spreadsheets and two budgeting apps for our Dhaka household. Seeing Taka balances, trip splits, and our 10-year FIRE curve in one calm screen changed how we decide every purchase.&rdquo;
              </p>
              <footer className="text-xs font-semibold uppercase tracking-widest text-[var(--ea-ink-muted)]">
                Farhana Chowdhury · Product Lead &amp; EasyAssets Member
              </footer>
            </motion.blockquote>
          </section>

          {/* 8. CTASection */}
          <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
            <div className="relative overflow-hidden rounded-3xl ea-surface-elevated p-8 sm:p-14 text-center space-y-5">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-primary/14 via-transparent to-accent-emerald/14"
              />
              <div className="relative z-10 max-w-2xl mx-auto space-y-4">
                <h2 className="font-heading text-3xl sm:text-4xl font-bold text-[var(--ea-ink)]">
                  Ready to command every asset with precision?
                </h2>
                <p className="text-sm sm:text-base text-[var(--ea-ink-secondary)]">
                  Start in English or বাংলা with BDT (৳) defaults, passkey security, and instant PDF/Excel reporting.
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <Link href={user ? "/dashboard" : "/register"}>
                    <Button size="lg">Get Started Free</Button>
                  </Link>
                  <Link href="/login">
                    <Button size="lg" variant="secondary">
                      Sign In
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </main>

        {/* 9. FooterSection (4 columns + copyright) */}
        <footer className="border-t border-[var(--ea-border)] bg-[var(--ea-surface)] py-12">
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
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--ea-ink)]">
                    {col.heading}
                  </p>
                  <ul className="space-y-2 text-xs text-[var(--ea-ink-secondary)]">
                    {col.links.map((link) => (
                      <li key={link.href}>
                        <Link href={link.href} className="hover:text-primary transition-colors">
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--ea-border)] pt-6 text-xs text-[var(--ea-ink-muted)]">
              <span>© 2026 EasyAssets. Every asset. Every decision.</span>
              <span>Default currency BDT (৳) · English &amp; বাংলা</span>
            </div>
          </div>
        </footer>
      </div>
    </SmoothScroll>
  );
}
