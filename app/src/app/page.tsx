"use client";

import { useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRightIcon,
  LockClosedIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import { useLandingPage } from "@/hooks/useLandingPage";
import { useActiveSection } from "@/hooks/useActiveSection";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";
import { driftIn, fadeDown, MOTION, scaleIn, slideInLeft, useMotionSafe } from "@/lib/motion";
import { BlockRenderer } from "@/components/blocks/BlockRenderer";
import { TrustSchematicMark } from "@/components/illustrations/FeatureDiagram";
import type { ProcessStepItem } from "@/components/illustrations/ProcessDiagram";
import { CursorGoldLight } from "@/components/landing/CursorGoldLight";
import { InteractiveMockup } from "@/components/landing/InteractiveMockup";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { ScrollProgress } from "@/components/landing/ScrollProgress";
import { SplitRevealHeading } from "@/components/landing/SplitRevealHeading";
import { useInViewOnce } from "@/components/motion/useInViewOnce";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { MotionList, MotionListItem } from "@/components/ui/MotionList";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tooltip } from "@/components/ui/Tooltip";

const PricingSection = dynamic(
  () => import("@/components/landing/PricingSection").then((m) => m.PricingSection),
  {
    loading: () => <Skeleton className="ea-delayed-skeleton h-[420px] w-full rounded-[var(--ea-radius-lg)]" />,
  }
);

// Below-the-fold sections & diagrams are split into lazy chunks so the hero paints first.
const BentoCapabilities = dynamic(
  () => import("@/components/landing/BentoCapabilities").then((m) => m.BentoCapabilities),
  {
    loading: () => <Skeleton className="ea-delayed-skeleton h-80 w-full rounded-[var(--ea-radius-lg)]" />,
  }
);

const PinnedStory = dynamic(
  () => import("@/components/landing/PinnedStory").then((m) => m.PinnedStory),
  {
    loading: () => <div aria-hidden="true" className="hidden h-[420vh] lg:block" />,
  }
);

const StackedStory = dynamic(
  () => import("@/components/landing/PinnedStory").then((m) => m.StackedStory),
  {
    loading: () => <Skeleton className="ea-delayed-skeleton mx-4 mt-10 h-96 rounded-[var(--ea-radius-lg)] lg:hidden" />,
  }
);

const ProcessDiagram = dynamic(
  () => import("@/components/illustrations/ProcessDiagram").then((m) => m.ProcessDiagram),
  {
    loading: () => <Skeleton className="ea-delayed-skeleton h-[220px] w-full rounded-[var(--ea-radius-lg)]" />,
  }
);

const FeatureDiagram = dynamic(
  () => import("@/components/illustrations/FeatureDiagram").then((m) => m.FeatureDiagram),
  {
    loading: () => <Skeleton className="ea-delayed-skeleton h-[260px] w-full rounded-[var(--ea-radius-lg)]" />,
  }
);

const LandingFooter = dynamic(
  () => import("@/components/landing/LandingFooter").then((m) => m.LandingFooter),
  {
    loading: () => <footer aria-hidden="true" className="h-[320px] border-t border-[var(--ea-divider)] bg-[var(--ea-surface)]" />,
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

const LANDING_NAV_SECTIONS = ["story", "features", "how-it-works", "pricing", "numbers", "security"] as const;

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
  const { ref: heroAtmosphereRef, inView: heroInView } = useInViewOnce<HTMLElement>({
    threshold: 0.01,
    rootMargin: "120px 0px",
  });
  const vm = useLandingPage({ proofStripRef, headerRef });
  const activeHref = useActiveSection(LANDING_NAV_SECTIONS);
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

  const rawLead = t("landing.heroLeadWords");
  const heroLeadLines = rawLead.includes("—")
    ? rawLead
        .split("—")
        .map((part, idx) => (idx === 0 ? `${part.trim()}—` : part.trim()))
        .filter(Boolean)
    : [rawLead];
  const heroAccent = t("landing.heroAccentWord");

  return (
    <div className="relative min-h-dvh bg-[var(--ea-bg)] text-[var(--ea-ink)] overflow-x-clip">
      <ScrollProgress />
      <CursorGoldLight />

      {/* Architectural Drafting Grid & Top Champagne Gold Atmosphere (Parallax Layer 1) */}
      <div
        aria-hidden="true"
        className="ea-drafting-grid pointer-events-none absolute inset-0 z-0 opacity-70"
      />
      <motion.div
        aria-hidden="true"
        data-ambient="aurora-ambient"
        data-visible={heroInView ? "true" : "false"}
        style={enabled ? { y: vm.auroraY } : undefined}
        className="ea-aurora pointer-events-none absolute inset-x-0 top-0 z-0 h-[920px] overflow-hidden dark:opacity-45"
      >
        <div className="absolute -top-48 left-[-8%] h-[480px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(194,155,75,0.14)_0%,rgba(232,211,160,0.06)_48%,transparent_72%)]" />
        <div className="absolute top-[12%] right-[-10%] h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(46,107,79,0.06)_0%,transparent_70%)]" />
        <div className="absolute bottom-[-12%] left-[22%] h-[360px] w-[560px] rounded-full bg-[radial-gradient(circle,rgba(194,155,75,0.09)_0%,transparent_70%)]" />
      </motion.div>

      <LandingHeader
        vm={vm}
        headerRef={headerRef}
        navMenuBlock={navMenuBlock}
        navItems={vm.navItems}
        activeHref={activeHref}
      />

      <main className="relative z-10">
        {/* Split Editorial Hero */}
        <section ref={heroAtmosphereRef} className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-20">
          <div className="relative z-10 grid grid-cols-1 items-center gap-10 lg:gap-12 xl:grid-cols-12">
            <div className="xl:col-span-6 space-y-[var(--space-6)]">
              <div className="ea-enter-fade" style={{ ["--i" as string]: 0 }}>
                <BlockRenderer descriptor={heroBadgeBlock} />
              </div>

              <h1 className="font-heading text-[clamp(2.55rem,3.4vw+1.45rem,4.75rem)] leading-[1.06] tracking-[-0.032em] font-semibold text-[var(--ea-ink)]">
                {heroLeadLines.map((line, idx) => (
                  <span key={`${line}-${idx}`} className="block overflow-hidden">
                    <span
                      className="ea-enter-mask block"
                      style={{ ["--i" as string]: idx + 1 }}
                    >
                      {line}
                    </span>
                  </span>
                ))}
                <span className="block overflow-hidden">
                  <span
                    className="ea-enter-mask block font-display italic font-medium ea-text-gradient tracking-[-0.01em]"
                    style={{ ["--i" as string]: heroLeadLines.length + 1 }}
                  >
                    {heroAccent}
                  </span>
                </span>
              </h1>

              <p
                className="ea-enter-rise max-w-[46ch] text-[length:var(--text-subheading)] sm:text-[1.0625rem] font-normal leading-[1.6] text-[var(--ea-ink-secondary)]"
                style={{ ["--i" as string]: 2 }}
              >
                {t("landing.heroSubheadline")}
              </p>

              <div
                className="ea-enter-rise flex flex-wrap items-center gap-3 pt-1"
                style={{ ["--i" as string]: 3 }}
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
                <a href="#how-it-works">
                  <Button size="lg" variant="secondary">
                    {t("landing.heroSecondaryCta")}
                  </Button>
                </a>
              </div>

              {/* Sculpted Gilded Telemetry Proof Bar */}
              <div className="ea-enter-rise pt-4 space-y-3" style={{ ["--i" as string]: 4 }}>
                <div className="ea-hairline-gold" aria-hidden="true" />
                <div className="grid grid-cols-3 gap-3 pt-1">
                  <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)]/75 px-3 py-2.5">
                    <p className="ea-eyebrow text-[var(--ea-primary-text)]">
                      {t("landing.heroSettlement")}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-[var(--ea-ink)] tabular-nums">
                      {t("landing.heroSettlementValue")}
                    </p>
                  </div>
                  <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)]/75 px-3 py-2.5">
                    <p className="ea-eyebrow text-[var(--ea-emerald-text)]">
                      {t("landing.heroCustody")}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-[var(--ea-ink)]">
                      {t("landing.heroCustodyValue")}
                    </p>
                  </div>
                  <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)]/75 px-3 py-2.5">
                    <p className="ea-eyebrow text-[var(--ea-ink-muted)]">
                      {t("landing.heroAccess")}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-[var(--ea-ink)]">
                      {t("landing.heroAccessValue")}
                    </p>
                  </div>
                </div>
                <p className="text-[length:var(--text-small)] font-medium text-[var(--ea-ink-muted)]">
                  {t("landing.heroProofLine")}
                </p>
              </div>
            </div>

            <div className="mx-auto w-full max-w-[720px] xl:col-span-6 xl:min-h-[640px] xl:max-w-none">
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
            <p className="text-[length:var(--text-small)] font-medium text-[var(--ea-ink-secondary)] text-center lg:text-left max-w-md">
              {t("landing.proofLabel")}
            </p>
            <div className="flex flex-wrap items-center justify-center lg:justify-end gap-x-7 gap-y-3">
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
            </div>
          </div>
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <BlockRenderer descriptor={marqueeBlock} />
          </div>
        </section>

        <PinnedStory />
        <StackedStory />

        {/* Features & Bento Atelier */}
        <section
          id="features"
          className="mx-auto max-w-7xl px-4 py-[var(--ea-section-y)] sm:px-6 space-y-[var(--space-10)]"
        >
          <motion.div
            variants={variants(scaleIn)}
            initial={enabled ? "hidden" : false}
            whileInView={enabled ? "visible" : undefined}
            viewport={MOTION.viewport.standard}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-end border-b border-[var(--ea-divider)] pb-[var(--space-6)]"
          >
            <div className="lg:col-span-7 space-y-2">
              <p className="ea-eyebrow text-[var(--ea-primary-text)]">{t("landing.bentoEyebrow")}</p>
              <h2 className="font-heading text-[length:var(--text-title)] font-bold tracking-tight text-[var(--ea-ink)]">
                <SplitRevealHeading as="span" text={t("landing.bentoHeadlinePrefix")} className="inline" />{" "}
                <span className="text-[var(--ea-primary-text)] pr-1">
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
          className="border-t border-[var(--ea-divider)] bg-[var(--ea-surface)]/40"
        >
          <div className="mx-auto max-w-7xl px-4 py-[var(--ea-section-y)] sm:px-6 space-y-[var(--space-10)]">
            <motion.div
              variants={variants(fadeDown)}
              initial={enabled ? "hidden" : false}
              whileInView={enabled ? "visible" : undefined}
              viewport={MOTION.viewport.standard}
              className="max-w-2xl mx-auto text-center space-y-3"
            >
              <p className="ea-eyebrow text-[var(--ea-primary-text)]">{t("landing.howEyebrow")}</p>
              <h2 className="font-heading text-[length:var(--text-title)] font-bold tracking-tight text-[var(--ea-ink)]">
                <SplitRevealHeading as="span" text={t("landing.howHeadlinePrefix")} className="inline" />{" "}
                <span className="text-[var(--ea-primary-text)] pr-1">
                  {t("landing.howHeadlineAccent")}
                </span>
              </h2>
              <p className="text-[length:var(--text-body)] text-[var(--ea-ink-secondary)] leading-relaxed">
                {t("landing.howSub")}
              </p>
            </motion.div>
            <ProcessDiagram steps={HOW_IT_WORKS_STEPS} />
            <FeatureDiagram />
          </div>
        </section>

        <PricingSection userSignedIn={Boolean(user)} />

        {/* Architecture Numbers */}
        <section
          id="numbers"
          className="border-t border-[var(--ea-divider)] mx-auto max-w-7xl px-4 py-[var(--ea-section-y)] sm:px-6 space-y-8"
        >
          <div className="grid grid-cols-1 gap-[var(--space-8)] lg:grid-cols-12 items-start">
            <motion.div
              variants={variants(slideInLeft)}
              initial={enabled ? "hidden" : false}
              whileInView={enabled ? "visible" : undefined}
              viewport={MOTION.viewport.standard}
              className="lg:col-span-4 space-y-4"
            >
              <p className="ea-eyebrow text-[var(--ea-primary-text)]">{t("landing.numbersEyebrow")}</p>
              <h2 className="font-heading text-[length:var(--text-title)] font-bold text-[var(--ea-ink)]">
                {t("landing.numbersHeadline")}
              </h2>
              <p className="text-[length:var(--text-small)] text-[var(--ea-ink-secondary)] leading-relaxed">
                {t("landing.numbersBody")}
              </p>
              <BlockRenderer descriptor={blocksLinkBlock} />
            </motion.div>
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
          <motion.div
            variants={variants(driftIn)}
            initial={enabled ? "hidden" : false}
            whileInView={enabled ? "visible" : undefined}
            viewport={MOTION.viewport.standard}
          >
          <Card tier="hero" tilt padding="none" className="p-8 sm:p-12">
            <blockquote className="relative space-y-6">
              <div className="flex items-center justify-between gap-2">
                <span className="ea-eyebrow inline-flex items-center gap-1.5 text-[var(--ea-primary-text)]">
                  <SparklesIcon className="h-3.5 w-3.5 text-[var(--ea-primary-text)]" strokeWidth={1.5} aria-hidden="true" />
                  Member Perspective
                </span>
                <span
                  className="ea-editorial-serif italic text-4xl sm:text-5xl leading-none text-[var(--ea-primary-text)]/65 select-none"
                  aria-hidden="true"
                >
                  “
                </span>
              </div>
              <p className="ea-editorial-serif text-[1.45rem] sm:text-[1.85rem] lg:text-[2.05rem] font-normal leading-[1.4] tracking-[-0.014em] text-[var(--ea-ink)] text-balance">
                “{t("landing.quoteText")}”
              </p>
              <footer className="flex items-center gap-3.5 pt-4 border-t border-[var(--ea-divider)]">
                <Avatar name={t("landing.quoteAuthor")} size="md" status="online" />
                <div>
                  <p className="text-sm font-semibold text-[var(--ea-ink)]">{t("landing.quoteAuthor")}</p>
                  <p className="text-xs text-[var(--ea-ink-muted)]">{t("landing.quoteMeta")}</p>
                </div>
              </footer>
            </blockquote>
          </Card>
          </motion.div>
          <BlockRenderer descriptor={accordionBlock} />
        </section>

        {/* Smoked Obsidian & Champagne Final Security CTA Band */}
        <section id="security" className="ea-cv-section mx-auto max-w-7xl px-4 pb-[var(--ea-section-y)] sm:px-6">
          <motion.div
            variants={variants(scaleIn)}
            initial={enabled ? "hidden" : false}
            whileInView={enabled ? "visible" : undefined}
            viewport={MOTION.viewport.standard}
            className="dark relative overflow-hidden rounded-[var(--ea-radius-hero)] border border-[var(--ea-border)] bg-[var(--ea-bg)] text-[var(--ea-ink)] p-8 sm:p-14 shadow-[var(--ea-elev-4)]"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 h-64 w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(232,211,160,0.12)_0%,transparent_72%)]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-16 top-0 h-px rounded-full bg-gradient-to-r from-transparent via-[var(--ea-champagne-border)] to-transparent"
            />
            <div className="relative z-10 max-w-3xl mx-auto text-center space-y-5">
              <p className="ea-eyebrow text-[var(--ea-primary-text)]">{t("landing.ctaEyebrow")}</p>
              <h2 className="font-heading text-[length:var(--text-title)] font-bold text-[var(--ea-ink)]">
                {t("landing.ctaHeadlinePrefix")}{" "}
                <span className="text-[var(--ea-primary-text)] pr-1">
                  {t("landing.ctaHeadlineAccent")}
                </span>
              </h2>
              <p className="text-[length:var(--text-body)] sm:text-base text-[var(--ea-ink-secondary)] max-w-[58ch] mx-auto leading-relaxed">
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
                    variant="secondary"
                  >
                    {t("landing.signIn")}
                  </Button>
                </Link>
              </div>
              <p className="text-xs text-[var(--ea-ink-muted)] pt-1">{t("landing.ctaSecurityNote")}</p>
            </div>
            <MotionList
              className="relative z-10 mt-10 pt-8 border-t border-[var(--ea-border)] grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
              stagger={MOTION.stagger.cards}
            >
              {SECURITY_BADGES.map((badge, idx) => (
                <MotionListItem key={badge.name} index={idx} stagger={MOTION.stagger.cards}>
                  <div className="flex items-start gap-2.5 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)]/40 px-3.5 py-3 h-full">
                    <TrustSchematicMark kind={badge.kind} className="text-[var(--ea-primary-text)] mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--ea-ink)]">{badge.name}</p>
                      <p className="text-[11px] text-[var(--ea-ink-muted)] leading-snug">{badge.phrase}</p>
                    </div>
                  </div>
                </MotionListItem>
              ))}
            </MotionList>
          </motion.div>
        </section>
      </main>

      <LandingFooter vm={vm} />
    </div>
  );
}
