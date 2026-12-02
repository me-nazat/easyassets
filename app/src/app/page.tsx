"use client";

import { Fragment, useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRightIcon,
  LockClosedIcon,
  MoonIcon,
  ShieldCheckIcon,
  SparklesIcon,
  SunIcon,
} from "@heroicons/react/24/outline";
import { useLandingPage } from "@/hooks/useLandingPage";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";
import { fadeUp, INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { BlockRenderer } from "@/components/blocks/BlockRenderer";
import { EasyAssetsLogo } from "@/components/brand/EasyAssetsLogo";
import { SplitRevealHeading } from "@/components/landing/SplitRevealHeading";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { MotionList, MotionListItem } from "@/components/ui/MotionList";
import { Skeleton } from "@/components/ui/Skeleton";
import { SmoothScroll } from "@/components/ui/SmoothScroll";
import { Tooltip } from "@/components/ui/Tooltip";
import type { ProcessStepItem } from "@/components/illustrations/ProcessDiagram";

const ScrollProgress = dynamic(
  () => import("@/components/landing/ScrollProgress").then((m) => m.ScrollProgress),
  { ssr: false }
);
const PeakCompletionBanner = dynamic(
  () => import("@/components/ui/PeakSuccess").then((m) => m.PeakCompletionBanner),
  { ssr: false }
);

const TrustSchematicMark = dynamic(
  () => import("@/components/illustrations/FeatureDiagram").then((m) => m.TrustSchematicMark),
  { ssr: false }
);
const InteractiveMockup = dynamic(
  () => import("@/components/landing/InteractiveMockup").then((m) => m.InteractiveMockup),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[640px] lg:h-[686px] w-full rounded-[var(--ea-radius-lg)]" />,
  }
);
const BentoCapabilities = dynamic(
  () => import("@/components/landing/BentoCapabilities").then((m) => m.BentoCapabilities),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[460px] w-full rounded-[var(--ea-radius-lg)]" />,
  }
);
const ProcessDiagram = dynamic(
  () => import("@/components/illustrations/ProcessDiagram").then((m) => m.ProcessDiagram),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[220px] w-full rounded-[var(--ea-radius-lg)]" />,
  }
);
const FeatureDiagram = dynamic(
  () => import("@/components/illustrations/FeatureDiagram").then((m) => m.FeatureDiagram),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[280px] w-full rounded-[var(--ea-radius-lg)]" />,
  }
);
const ScrollPinnedTour = dynamic(
  () => import("@/components/landing/ScrollPinnedTour").then((m) => m.ScrollPinnedTour),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[420px] w-full rounded-[var(--ea-radius-lg)]" />,
  }
);
const PricingSection = dynamic(
  () => import("@/components/landing/PricingSection").then((m) => m.PricingSection),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[420px] w-full rounded-[var(--ea-radius-lg)]" />,
  }
);

const INFRASTRUCTURE_MARKS = [
  { kind: "taka" as const, name: "BDT Native Ledger", detail: "Minor-unit Taka accounting without floating-point drift" },
  { kind: "fx" as const, name: "Multi-FX Engine", detail: "Live hourly conversion across 10 household corridors" },
  { kind: "vault" as const, name: "Private Encrypted Vault", detail: "Field-level encryption safeguarding sensitive balances" },
  { kind: "fido" as const, name: "Biometric Passkeys", detail: "Hardware passkeys and 6-digit TOTP protection" },
  { kind: "ai" as const, name: "BYOK AI Gateway", detail: "Direct Gemini & OpenRouter coaching using your own key" },
  { kind: "local" as const, name: "Audit-Ready Vault", detail: "Zero third-party trackers with PDF and Excel exports" },
];

const HOW_IT_WORKS_STEPS: ProcessStepItem[] = [
  {
    id: "connect",
    step: "01",
    title: "Capture & Reconcile",
    description:
      "Record Taka entries, scan receipts with Vision OCR, or ingest bank CSVs through automated deduplication.",
    metricLabel: "BDT + 9 FX",
  },
  {
    id: "budget",
    step: "02",
    title: "Track Flow & Guardrails",
    description:
      "Inspect 365-day calendar rhythms, bullet budget pacing alerts, and 5-pillar Financial Health scoring.",
    metricLabel: "5 Health Pillars",
  },
  {
    id: "forecast",
    step: "03",
    title: "Simulate Tomorrow",
    description:
      "Test What-If confidence bands, Debt Avalanche schedules, and FIRE timelines instantaneously with PDF/Excel exports.",
    metricLabel: "100% Private",
  },
];

const SECURITY_BADGES = [
  { kind: "vault" as const, name: "AES-256-GCM Vault", phrase: "Authenticated field encryption" },
  { kind: "fido" as const, name: "WebAuthn FIDO2", phrase: "Passkeys & TOTP 2FA" },
  { kind: "fx" as const, name: "10 FX Corridors", phrase: "Hourly live conversion rates" },
  { kind: "ai" as const, name: "Bring Your Own Key", phrase: "Gemini & OpenRouter support" },
];

export default function LandingPage() {
  const { enabled, variants } = useMotionSafe();
  const proofStripRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const vm = useLandingPage({ proofStripRef, headerRef });
  const { t, user } = vm;
  const [
    navMenuBlock,
    ctaButtonBlock,
    heroBadgeBlock,
    marqueeBlock,
    carouselBlock,
    accordionBlock,
    blocksLinkBlock,
  ] = vm.descriptors;

  const heroWords = t("landing.heroLeadWords").split(" ").filter(Boolean);
  const heroAccent = t("landing.heroAccentWord");

  return (
    <SmoothScroll strategy="lenis" enabled={enabled}>
      <div className="relative min-h-dvh bg-[var(--ea-bg)] text-[var(--ea-ink)] overflow-x-clip">
        <ScrollProgress />

        {/* Architectural Drafting Grid & Scroll-Linked Champagne Gold Atmosphere */}
        <div
          aria-hidden="true"
          className="ea-drafting-grid pointer-events-none fixed inset-0 z-0 opacity-70"
        />
        <motion.div
          aria-hidden="true"
          style={enabled ? { y: vm.auroraY } : undefined}
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        >
          <div className="absolute -top-48 left-[-8%] h-[480px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(218,168,62,0.16)_0%,rgba(246,226,168,0.06)_48%,transparent_72%)]" />
          <div className="absolute top-[12%] right-[-10%] h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(14,159,114,0.09)_0%,transparent_70%)]" />
          <div className="absolute bottom-[-12%] left-[22%] h-[360px] w-[560px] rounded-full bg-[radial-gradient(circle,rgba(201,150,44,0.10)_0%,transparent_70%)]" />
        </motion.div>

        {/* Scroll-linked Floating Gilded Header */}
        <header
          ref={headerRef}
          data-app-header="true"
          data-scrolled="false"
          className="sticky top-0 z-40 border-b border-transparent bg-transparent shadow-none transition-[background-color,border-color,box-shadow] duration-[var(--duration-small)] data-[scrolled=true]:bg-[var(--ea-topbar-bg)] data-[scrolled=true]:border-[var(--ea-gold-border)] data-[scrolled=true]:shadow-[var(--ea-elev-2)]"
        >
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
            <Link
              href="/"
              aria-label="EasyAssets Home"
              className="rounded-[var(--ea-radius-sm)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]"
            >
              <EasyAssetsLogo animated />
            </Link>

            <div className="hidden md:block">
              <BlockRenderer descriptor={navMenuBlock} />
            </div>

            <div className="flex items-center gap-2">
              <motion.button
                type="button"
                {...vm.chipMotion}
                onClick={() => vm.setLocale(vm.locale === "en" ? "bn" : "en")}
                aria-label="Switch language"
                className="ea-focus-outline hidden sm:inline-flex h-9 items-center rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-2.5 text-xs font-semibold text-[var(--ea-ink-secondary)] hover:border-[var(--ea-border-interactive)] hover:text-[var(--ea-ink)] cursor-pointer transition-colors"
              >
                {vm.locale === "en" ? "EN" : "বাং"}
              </motion.button>
              <motion.button
                type="button"
                data-theme-toggle-trigger="true"
                whileTap={vm.iconMotion.whileTap}
                whileHover={enabled ? { y: -1, transition: SPRINGS.snappy } : undefined}
                onClick={(e) => vm.toggleTheme(e)}
                aria-label="Toggle theme"
                className="ea-focus-outline ea-hit-expand flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] text-[var(--ea-ink-secondary)] hover:border-[var(--ea-border-interactive)] hover:text-[var(--ea-ink)] cursor-pointer transition-colors"
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  {vm.theme === "dark" ? (
                    <motion.span
                      key="sun"
                      initial={enabled ? { opacity: 0, rotate: -48, scale: 0.72 } : false}
                      animate={{ opacity: 1, rotate: 0, scale: 1 }}
                      exit={enabled ? { opacity: 0, rotate: 48, scale: 0.72 } : undefined}
                      transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                      className="inline-flex"
                    >
                      <SunIcon className="h-4 w-4 text-[var(--ea-gold)]" strokeWidth={1.5} aria-hidden="true" />
                    </motion.span>
                  ) : (
                    <motion.span
                      key="moon"
                      initial={enabled ? { opacity: 0, rotate: -48, scale: 0.72 } : false}
                      animate={{ opacity: 1, rotate: 0, scale: 1 }}
                      exit={enabled ? { opacity: 0, rotate: 48, scale: 0.72 } : undefined}
                      transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                      className="inline-flex"
                    >
                      <MoonIcon className="h-4 w-4 text-[var(--ea-primary-text)]" strokeWidth={1.5} aria-hidden="true" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
              {user ? (
                <Link href="/dashboard">
                  <Button size="sm" sheen>
                    {t("landing.goDashboard")}
                  </Button>
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="hidden sm:inline-flex h-9 items-center rounded-[var(--radius-control)] px-3 text-xs font-semibold text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] hover:bg-[var(--ea-gold-soft)] transition-colors"
                  >
                    {t("landing.signIn")}
                  </Link>
                  <Link href="/register">
                    <Button size="sm" sheen>
                      {t("landing.openVault")}
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="relative z-10">
          {/* Split Editorial Hero */}
          <section className="ea-noise relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-20">
            <div className="relative z-10 grid grid-cols-1 items-center gap-10 lg:gap-12 lg:grid-cols-12">
              <div className="lg:col-span-6 space-y-[var(--space-6)]">
                <motion.div
                  initial={enabled ? { opacity: 0, y: 10 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                >
                  <BlockRenderer descriptor={heroBadgeBlock} />
                </motion.div>

                <h1 className="font-heading ea-type-display font-semibold text-[var(--ea-ink)]">
                  {heroWords.map((word, idx) => (
                    <Fragment key={`${word}-${idx}`}>
                      <span className="inline-block overflow-hidden align-bottom">
                        <motion.span
                          className="inline-block"
                          initial={enabled ? { y: 24, opacity: 0 } : false}
                          animate={{ y: 0, opacity: 1 }}
                          transition={
                            enabled
                              ? { ...SPRINGS.liquid, delay: idx * MOTION.stagger.divergingBar }
                              : INSTANT_TRANSITION
                          }
                        >
                          {word}
                        </motion.span>
                      </span>{" "}
                    </Fragment>
                  ))}
                  <span className="inline-block overflow-hidden align-bottom">
                    <motion.span
                      className="inline-block font-display italic font-medium ea-text-gradient pr-1"
                      initial={enabled ? { y: 24, opacity: 0 } : false}
                      animate={{ y: 0, opacity: 1 }}
                      transition={
                        enabled
                          ? {
                            ...SPRINGS.liquid,
                            delay:
                              Math.min(heroWords.length, MOTION.stagger.maxCellStagger) *
                              MOTION.stagger.divergingBar,
                          }
                          : INSTANT_TRANSITION
                      }
                    >
                      {heroAccent}
                    </motion.span>
                  </span>
                </h1>

                <motion.p
                  initial={enabled ? { opacity: 0, y: 10 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={enabled ? { ...SPRINGS.smooth, delay: 0.14 } : INSTANT_TRANSITION}
                  className="max-w-[56ch] text-[length:var(--text-subheading)] sm:text-lg leading-relaxed text-[var(--ea-ink-secondary)]"
                >
                  {t("landing.heroSubheadline")}
                </motion.p>

                <motion.div
                  initial={enabled ? { opacity: 0, y: 10 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={enabled ? { ...SPRINGS.smooth, delay: 0.2 } : INSTANT_TRANSITION}
                  className="flex flex-wrap items-center gap-3 pt-1"
                >
                  <Link href={user ? "/dashboard" : "/register"}>
                    <BlockRenderer
                      descriptor={ctaButtonBlock}
                      runtimeProps={{
                        rightIcon: (
                          <ArrowRightIcon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                        ),
                      }}
                    />
                  </Link>
                  <a href="#tour">
                    <Button size="lg" variant="secondary">
                      {t("landing.heroSecondaryCta")}
                    </Button>
                  </a>
                </motion.div>

                {/* Sculpted Gilded Telemetry Proof Bar */}
                <motion.div
                  initial={enabled ? { opacity: 0, y: 12 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={enabled ? { ...SPRINGS.smooth, delay: 0.24 } : INSTANT_TRANSITION}
                  className="pt-4 space-y-3"
                >
                  <div className="ea-hairline-gold" aria-hidden="true" />
                  <div className="grid grid-cols-3 gap-3 pt-1">
                    <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)]/75 px-3 py-2.5">
                      <p className="ea-eyebrow text-[var(--ea-primary-text)]">Settlement</p>
                      <p className="mt-0.5 text-xs font-semibold text-[var(--ea-ink)] tabular-nums">
                        BDT + 9 FX
                      </p>
                    </div>
                    <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)]/75 px-3 py-2.5">
                      <p className="ea-eyebrow text-[var(--ea-emerald-text)]">Custody</p>
                      <p className="mt-0.5 text-xs font-semibold text-[var(--ea-ink)]">
                        Zero Trackers
                      </p>
                    </div>
                    <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)]/75 px-3 py-2.5">
                      <p className="ea-eyebrow text-[var(--ea-ink-muted)]">Access</p>
                      <p className="mt-0.5 text-xs font-semibold text-[var(--ea-ink)]">
                        Passkeys + 2FA
                      </p>
                    </div>
                  </div>
                  <p className="text-[length:var(--text-small)] font-medium text-[var(--ea-ink-muted)]">
                    {t("landing.heroProofLine")}
                  </p>
                </motion.div>
              </div>

              <div className="lg:col-span-6">
                <InteractiveMockup />
              </div>
            </div>
          </section>

          {/* Marquee & Proof Strip */}
          <section
            ref={proofStripRef}
            className="border-y border-[var(--ea-gold-border)] bg-[var(--ea-surface)]/65 py-8 overflow-hidden space-y-6"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col lg:flex-row items-center justify-between gap-6">
              <motion.p
                style={enabled ? { y: vm.stripSlowY } : undefined}
                className="text-[length:var(--text-small)] font-medium text-[var(--ea-ink-secondary)] text-center lg:text-left max-w-md"
              >
                {t("landing.proofLabel")}
              </motion.p>
              <motion.div
                style={enabled ? { y: vm.stripFastY } : undefined}
                className="flex flex-wrap items-center justify-center lg:justify-end gap-x-7 gap-y-3"
              >
                {INFRASTRUCTURE_MARKS.map((mark) => (
                  <Tooltip key={mark.name} content={mark.detail}>
                    <span
                      tabIndex={0}
                      role="img"
                      aria-label={`${mark.name}: ${mark.detail}`}
                      className="ea-focus-outline inline-flex items-center gap-2 text-[var(--ea-ink-muted)] hover:text-[var(--ea-primary-text)] rounded-[var(--ea-radius-sm)] px-1.5 py-1 cursor-default transition-colors"
                    >
                      <TrustSchematicMark kind={mark.kind} monochrome className="h-6 w-6" />
                      <span className="font-heading text-[length:var(--text-small)] font-semibold whitespace-nowrap">
                        {mark.name}
                      </span>
                    </span>
                  </Tooltip>
                ))}
              </motion.div>
            </div>
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <BlockRenderer descriptor={marqueeBlock} />
            </div>
          </section>

          {/* Features & Bento Atelier */}
          <section
            id="features"
            className="mx-auto max-w-7xl px-4 py-[var(--ea-section-y)] sm:px-6 space-y-[var(--space-10)]"
          >
            <motion.div
              variants={variants(fadeUp)}
              initial={enabled ? "hidden" : false}
              whileInView={enabled ? "visible" : undefined}
              viewport={MOTION.viewport.standard}
              className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-end border-b border-[var(--ea-divider)] pb-[var(--space-6)]"
            >
              <div className="lg:col-span-7 space-y-2">
                <p className="ea-eyebrow text-[var(--ea-primary-text)]">{t("landing.bentoEyebrow")}</p>
                <h2 className="font-heading text-[length:var(--text-title)] sm:text-[2.25rem] font-bold tracking-tight text-[var(--ea-ink)]">
                  <SplitRevealHeading as="span" text={t("landing.bentoHeadlinePrefix")} className="inline" />{" "}
                  <span className="font-display italic font-medium ea-text-gradient pr-1">
                    {t("landing.bentoHeadlineAccent")}
                  </span>
                </h2>
              </div>
              <p className="lg:col-span-5 text-[length:var(--text-body)] text-[var(--ea-ink-secondary)] leading-relaxed">
                {t("landing.bentoSub")}
              </p>
            </motion.div>

            <BentoCapabilities />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-7">
                <BlockRenderer descriptor={carouselBlock} />
              </div>
              <div className="lg:col-span-5">
                <Card tier="hero" tilt className="h-full flex flex-col justify-between gap-5">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="primary" dot>
                        Privacy Guarantee
                      </Badge>
                      <span className="font-heading text-xl font-bold tabular-nums text-[var(--ea-emerald-text)]">
                        100%
                      </span>
                    </div>
                    <h3 className="font-heading text-[length:var(--text-heading)] font-semibold text-[var(--ea-ink)]">
                      Zero External Data Brokers
                    </h3>
                    <p className="text-[length:var(--text-small)] text-[var(--ea-ink-secondary)] leading-relaxed">
                      Every transaction, balance, and document vault remains isolated inside your tenant perimeter with single-tap privacy masking and read-only snapshots.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[var(--ea-divider)]">
                    <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)]/80 p-3 flex items-center gap-2.5">
                      <LockClosedIcon className="h-4 w-4 text-[var(--ea-primary-text)] shrink-0" strokeWidth={1.5} aria-hidden="true" />
                      <span className="text-xs font-semibold text-[var(--ea-ink)]">AES-256-GCM</span>
                    </div>
                    <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)]/80 p-3 flex items-center gap-2.5">
                      <ShieldCheckIcon className="h-4 w-4 text-[var(--ea-emerald-text)] shrink-0" strokeWidth={1.5} aria-hidden="true" />
                      <span className="text-xs font-semibold text-[var(--ea-ink)]">FIDO2 Passkey</span>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          </section>

          {/* Workflow & System Architecture */}
          <section
            id="how-it-works"
            className="border-t border-[var(--ea-divider)] bg-[var(--ea-surface)]/45 mx-auto max-w-7xl px-4 py-[var(--ea-section-y)] sm:px-6 space-y-[var(--space-10)]"
          >
            <div className="max-w-2xl mx-auto text-center space-y-3">
              <p className="ea-eyebrow text-[var(--ea-primary-text)]">{t("landing.howEyebrow")}</p>
              <h2 className="font-heading text-[length:var(--text-title)] sm:text-[2.25rem] font-bold tracking-tight text-[var(--ea-ink)]">
                <SplitRevealHeading as="span" text={t("landing.howHeadlinePrefix")} className="inline" />{" "}
                <span className="font-display italic font-medium ea-text-gradient pr-1">
                  {t("landing.howHeadlineAccent")}
                </span>
              </h2>
              <p className="text-[length:var(--text-body)] text-[var(--ea-ink-secondary)] leading-relaxed">
                {t("landing.howSub")}
              </p>
            </div>
            <ProcessDiagram steps={HOW_IT_WORKS_STEPS} />
            <FeatureDiagram />
          </section>

          <ScrollPinnedTour />
          <PricingSection userSignedIn={Boolean(user)} />

          {/* Architecture Numbers */}
          <section
            id="numbers"
            className="border-t border-[var(--ea-divider)] mx-auto max-w-7xl px-4 py-[var(--ea-section-y)] sm:px-6 space-y-8"
          >
            <div className="grid grid-cols-1 gap-[var(--space-8)] lg:grid-cols-12 items-start">
              <div className="lg:col-span-4 space-y-4">
                <p className="ea-eyebrow text-[var(--ea-primary-text)]">{t("landing.numbersEyebrow")}</p>
                <h2 className="font-heading text-[length:var(--text-title)] font-bold text-[var(--ea-ink)]">
                  Engineered as one verifiable system.
                </h2>
                <p className="text-[length:var(--text-small)] text-[var(--ea-ink-secondary)] leading-relaxed">
                  Every chart, forecast band, and settlement equation is backed by deterministic minor-unit arithmetic.
                </p>
                <BlockRenderer descriptor={blocksLinkBlock} />
              </div>
              <MotionList
                className="lg:col-span-8 grid grid-cols-1 gap-[var(--space-4)] sm:grid-cols-12"
                stagger={MOTION.stagger.cards}
              >
                <MotionListItem index={0} className="sm:col-span-6">
                  <Card tier="hero" className="space-y-2 h-full">
                    <AnimatedCounter
                      value={27}
                      className="font-heading text-4xl font-bold text-[var(--ea-ink)] block"
                    />
                    <p className="font-heading text-[length:var(--text-subheading)] font-semibold text-[var(--ea-ink)]">
                      {t("landing.numbersModulesLabel")}
                    </p>
                    <p className="text-[length:var(--text-small)] text-[var(--ea-ink-muted)] leading-relaxed">
                      {t("landing.numbersModulesHint")}
                    </p>
                  </Card>
                </MotionListItem>
                <MotionListItem index={1} className="sm:col-span-3">
                  <Card tier="sunken" className="space-y-2 h-full">
                    <AnimatedCounter
                      value={SUPPORTED_CURRENCIES.length}
                      className="font-heading text-4xl font-bold text-[var(--ea-primary-text)] block"
                    />
                    <p className="font-heading text-[length:var(--text-subheading)] font-semibold text-[var(--ea-ink)]">
                      {t("landing.numbersCurrenciesLabel")}
                    </p>
                    <p className="text-[length:var(--text-small)] text-[var(--ea-ink-muted)]">
                      {t("landing.numbersCurrenciesHint")}
                    </p>
                  </Card>
                </MotionListItem>
                <MotionListItem index={2} className="sm:col-span-3">
                  <Card tier="sunken" className="space-y-2 h-full">
                    <AnimatedCounter
                      value={100}
                      suffix="%"
                      className="font-heading text-4xl font-bold text-[var(--ea-emerald-text)] block"
                    />
                    <p className="font-heading text-[length:var(--text-subheading)] font-semibold text-[var(--ea-ink)]">
                      {t("landing.numbersFreeLabel")}
                    </p>
                    <p className="text-[length:var(--text-small)] text-[var(--ea-ink-muted)]">
                      {t("landing.numbersFreeHint")}
                    </p>
                  </Card>
                </MotionListItem>
              </MotionList>
            </div>
          </section>

          {/* Customer Testimonial + FAQ Accordion */}
          <section className="mx-auto max-w-5xl px-4 pb-[var(--ea-section-y)] sm:px-6 space-y-8">
            <Card tier="hero" tilt padding="none" className="p-8 sm:p-12">
              <blockquote className="relative space-y-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="ea-eyebrow inline-flex items-center gap-1.5 text-[var(--ea-primary-text)]">
                    <SparklesIcon className="h-3.5 w-3.5 text-[var(--ea-gold)]" strokeWidth={1.5} aria-hidden="true" />
                    Member Perspective
                  </span>
                  <span className="font-display italic text-3xl leading-none text-[var(--ea-gold)] select-none" aria-hidden="true">
                    “
                  </span>
                </div>
                <p className="font-heading text-xl sm:text-2xl font-medium leading-relaxed text-[var(--ea-ink)] text-balance">
                  “{t("landing.quoteText")}”
                </p>
                <footer className="flex items-center gap-3.5 pt-3 border-t border-[var(--ea-divider)]">
                  <Avatar name={t("landing.quoteAuthor")} size="md" status="online" />
                  <div>
                    <p className="text-sm font-semibold text-[var(--ea-ink)]">{t("landing.quoteAuthor")}</p>
                    <p className="text-xs text-[var(--ea-ink-muted)]">{t("landing.quoteMeta")}</p>
                  </div>
                </footer>
              </blockquote>
            </Card>
            <BlockRenderer descriptor={accordionBlock} />
          </section>

          {/* Smoked Obsidian & Champagne Gold Final Security CTA Band */}
          <section id="security" className="ea-cv-section mx-auto max-w-7xl px-4 pb-[var(--ea-section-y)] sm:px-6">
            <div className="ea-noise relative overflow-hidden rounded-[var(--ea-radius-hero)] border border-[var(--ea-gold-border)] bg-[var(--color-bg-dark)] text-[var(--color-text-main)] p-8 sm:p-14 shadow-[var(--ea-elev-4)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 h-64 w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(232,193,102,0.22)_0%,transparent_72%)]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-16 top-0 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[var(--ea-gold-bright)] to-transparent"
              />
              <div className="relative z-10 max-w-3xl mx-auto text-center space-y-5">
                <p className="ea-eyebrow text-[#E8C166]">{t("landing.ctaEyebrow")}</p>
                <h2 className="font-heading text-[length:var(--text-title)] sm:text-[2.25rem] font-bold">
                  {t("landing.ctaHeadlinePrefix")}{" "}
                  <span className="font-display italic font-medium bg-[linear-gradient(135deg,#FAEAAD_0%,#E2B653_48%,#47D6A0_100%)] bg-clip-text text-transparent pr-1">
                    {t("landing.ctaHeadlineAccent")}
                  </span>
                </h2>
                <p className="text-[length:var(--text-body)] sm:text-base text-[var(--color-text-secondary)] max-w-[58ch] mx-auto leading-relaxed">
                  {t("landing.ctaSub")}
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <Link href={user ? "/dashboard" : "/register"}>
                    <Button size="lg" sheen>
                      {user ? t("landing.goDashboard") : t("landing.heroPrimaryCta")}
                    </Button>
                  </Link>
                  <Link href="/login">
                    <Button
                      size="lg"
                      variant="ghost"
                      className="text-[var(--color-text-main)] border border-[rgba(232,193,102,0.28)] hover:bg-[rgba(232,193,102,0.12)]"
                    >
                      {t("landing.signIn")}
                    </Button>
                  </Link>
                </div>
                <p className="text-xs text-[var(--color-text-muted)] pt-1">{t("landing.ctaSecurityNote")}</p>
              </div>
              <div className="relative z-10 mt-10 pt-8 border-t border-[rgba(232,193,102,0.16)] grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {SECURITY_BADGES.map((badge, idx) => (
                  <MotionListItem key={badge.name} index={idx} stagger={MOTION.stagger.cards}>
                    <div className="flex items-start gap-2.5 rounded-[var(--ea-radius-md)] border border-[rgba(232,193,102,0.18)] bg-white/[0.03] px-3.5 py-3 h-full">
                      <TrustSchematicMark kind={badge.kind} className="text-[#E8C166] mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--color-text-main)]">{badge.name}</p>
                        <p className="text-[11px] text-[var(--color-text-muted)] leading-snug">{badge.phrase}</p>
                      </div>
                    </div>
                  </MotionListItem>
                ))}
              </div>
            </div>
          </section>
        </main>

        {/* Grounded Editorial Footer */}
        <footer className="ea-cv-section border-t border-[var(--ea-gold-border)] bg-[var(--ea-surface)] py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-10">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-4 space-y-4">
                <EasyAssetsLogo />
                <p className="text-[length:var(--text-small)] text-[var(--ea-ink-secondary)] leading-relaxed max-w-sm">
                  {t("tagline")}
                </p>
                <form onSubmit={vm.handleDigestSubmit} className="space-y-2 max-w-sm">
                  <p className="ea-eyebrow text-[var(--ea-ink-muted)]">
                    Release Notes &amp; Product Updates
                  </p>
                  {vm.digestSubscribed ? (
                    <PeakCompletionBanner
                      show={vm.digestSubscribed}
                      title={`Subscribed ${vm.digestEmail}`}
                      subtitle="Release notes & changelog dispatches active."
                    />
                  ) : (
                    <div className="flex gap-2 items-start">
                      <div className="flex-1 min-w-0">
                        <Input
                          type="email"
                          aria-label="Email for changelog updates"
                          value={vm.digestEmail}
                          onChange={(e) => {
                            vm.setDigestEmail(e.target.value);
                            if (vm.digestError) vm.setDigestError(undefined);
                          }}
                          error={vm.digestError}
                          placeholder="you@domain.com"
                          className="h-10 text-xs"
                        />
                      </div>
                      <Button type="submit" size="sm" variant="secondary" className="h-10 shrink-0">
                        Subscribe
                      </Button>
                    </div>
                  )}
                </form>
              </div>
              <div className="lg:col-span-8 grid grid-cols-2 gap-6 sm:grid-cols-4">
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
                      { label: "What-If Forecast", href: "/forecast" },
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
                    heading: "Security & Craft",
                    links: [
                      { label: "Settings & 2FA", href: "/settings" },
                      { label: "Motion Lab", href: "/motion-lab" },
                      { label: "Block Catalogue", href: "/blocks" },
                      { label: "Create Vault", href: "/register" },
                    ],
                  },
                ].map((col) => (
                  <div key={col.heading} className="space-y-2.5">
                    <p className="ea-eyebrow text-[var(--ea-ink)]">{col.heading}</p>
                    <ul className="space-y-2 text-[length:var(--text-small)] text-[var(--ea-ink-secondary)]">
                      {col.links.map((link) => (
                        <li key={link.href}>
                          <Link
                            href={link.href}
                            className="ea-focus-outline hover:text-[var(--ea-primary-text)] transition-colors"
                          >
                            {link.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--ea-divider)] pt-6 text-xs text-[var(--ea-ink-muted)]">
              <span>{t("landing.footerCopy")}</span>
              <a
                href="/api/health"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--ea-gold-border)] bg-[var(--ea-bg)] px-3 py-1 text-[11px] font-medium hover:border-[var(--ea-border-interactive)] transition-colors"
              >
                <span className="inline-flex h-2 w-2 rounded-full bg-accent-emerald" aria-hidden="true" />
                <span>{t("landing.footerStatus")}</span>
              </a>
            </div>
          </div>
        </footer>
      </div>
    </SmoothScroll>
  );
}
