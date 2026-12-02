"use client";

import { Fragment, useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRightIcon, MoonIcon, SunIcon } from "@heroicons/react/24/outline";
import { useLandingPage } from "@/hooks/useLandingPage";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";
import { fadeUp, INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { BlockRenderer } from "@/components/blocks/BlockRenderer";
import { EasyAssetsLogo } from "@/components/brand/EasyAssetsLogo";
import { ScrollProgress } from "@/components/landing/ScrollProgress";
import { SplitRevealHeading } from "@/components/landing/SplitRevealHeading";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { MotionList, MotionListItem } from "@/components/ui/MotionList";
import { PeakCompletionBanner } from "@/components/ui/PeakSuccess";
import { Skeleton } from "@/components/ui/Skeleton";
import { SmoothScroll } from "@/components/ui/SmoothScroll";
import { Tooltip } from "@/components/ui/Tooltip";
import type { ProcessStepItem } from "@/components/illustrations/ProcessDiagram";

const TrustSchematicMark = dynamic(() => import("@/components/illustrations/FeatureDiagram").then((m) => m.TrustSchematicMark), { ssr: false });
const InteractiveMockup = dynamic(() => import("@/components/landing/InteractiveMockup").then((m) => m.InteractiveMockup), {
  ssr: false,
  loading: () => <Skeleton className="h-[640px] lg:h-[686px] w-full rounded-[var(--ea-radius-lg)]" />,
});
const BentoCapabilities = dynamic(() => import("@/components/landing/BentoCapabilities").then((m) => m.BentoCapabilities), {
  ssr: false,
  loading: () => <Skeleton className="h-[460px] w-full rounded-[var(--ea-radius-lg)]" />,
});
const ProcessDiagram = dynamic(() => import("@/components/illustrations/ProcessDiagram").then((m) => m.ProcessDiagram), {
  ssr: false,
  loading: () => <Skeleton className="h-[220px] w-full rounded-[var(--ea-radius-lg)]" />,
});
const FeatureDiagram = dynamic(() => import("@/components/illustrations/FeatureDiagram").then((m) => m.FeatureDiagram), {
  ssr: false,
  loading: () => <Skeleton className="h-[280px] w-full rounded-[var(--ea-radius-lg)]" />,
});
const ScrollPinnedTour = dynamic(() => import("@/components/landing/ScrollPinnedTour").then((m) => m.ScrollPinnedTour), {
  ssr: false,
  loading: () => <Skeleton className="h-[420px] w-full rounded-[var(--ea-radius-lg)]" />,
});
const PricingSection = dynamic(() => import("@/components/landing/PricingSection").then((m) => m.PricingSection), {
  ssr: false,
  loading: () => <Skeleton className="h-[420px] w-full rounded-[var(--ea-radius-lg)]" />,
});

const INFRASTRUCTURE_MARKS = [
  { kind: "taka" as const, name: "BDT Native Ledger", detail: "Minor-unit Taka accounting without floating-point drift" },
  { kind: "fx" as const, name: "Multi-FX Engine", detail: "Live hourly conversion across 10 household corridors" },
  { kind: "vault" as const, name: "Private Encrypted Vault", detail: "Field-level encryption safeguarding sensitive balances" },
  { kind: "fido" as const, name: "Biometric Passkeys", detail: "Hardware passkeys and 6-digit TOTP protection" },
  { kind: "ai" as const, name: "BYOK AI Gateway", detail: "Direct Gemini & OpenRouter coaching using your own key" },
  { kind: "local" as const, name: "Audit-Ready Vault", detail: "Zero third-party trackers with PDF and Excel exports" },
];

const HOW_IT_WORKS_STEPS: ProcessStepItem[] = [
  { id: "connect", step: "01", title: "Capture & Reconcile", description: "Record Taka entries, scan receipts with Vision OCR, or ingest bank CSVs through automated deduplication.", metricLabel: "BDT + 9 FX" },
  { id: "budget", step: "02", title: "Track Flow & Guardrails", description: "Inspect 365-day calendar rhythms, bullet budget pacing alerts, and 5-pillar Financial Health scoring.", metricLabel: "5 Health Pillars" },
  { id: "forecast", step: "03", title: "Simulate Tomorrow", description: "Test What-If confidence bands, Debt Avalanche schedules, and FIRE timelines instantaneously with PDF/Excel exports.", metricLabel: "100% Private" },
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
    ribbonBlock,
    wordRelayBlock,
    ctaButtonBlock,
    heroBadgeBlock,
    trailBlock,
    marqueeBlock,
    carouselBlock,
    reverbBlock,
    melodyBlock,
    cornersBlock,
    accordionBlock,
    blocksLinkBlock,
  ] = vm.descriptors;

  const heroWords = t("landing.heroLeadWords").split(" ").filter(Boolean);
  const heroAccent = t("landing.heroAccentWord");

  return (
    <SmoothScroll strategy="lenis" enabled={enabled}>
      <div className="relative min-h-dvh bg-[var(--ea-bg)] text-[var(--ea-ink)] overflow-x-clip">
        <ScrollProgress />

        <motion.div aria-hidden="true" style={enabled ? { y: vm.auroraY } : undefined} className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          <div className="absolute -top-44 left-[-10%] h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(19,109,236,0.08)_0%,transparent_70%)]" />
          <div className="absolute bottom-[-10%] right-[-8%] h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.07)_0%,transparent_70%)]" />
        </motion.div>

        {/* Scroll-linked Sticky Header */}
        <header
          ref={headerRef}
          data-app-header="true"
          data-scrolled="false"
          className="sticky top-0 z-40 border-b border-transparent bg-transparent shadow-none transition-[background-color,border-color] duration-[var(--duration-small)] data-[scrolled=true]:bg-[var(--ea-surface)] data-[scrolled=true]:border-[var(--ea-divider)] data-[scrolled=true]:shadow-[var(--ea-elev-3)]"
        >
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
            <Link href="/" aria-label="EasyAssets Home" className="rounded-[var(--ea-radius-sm)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]">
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
                className="ea-focus-outline hidden sm:inline-flex h-9 items-center rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-2.5 text-xs font-semibold text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] cursor-pointer"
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
                className="ea-focus-outline ea-hit-expand flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] cursor-pointer"
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  {vm.theme === "dark" ? (
                    <motion.span key="sun" initial={enabled ? { opacity: 0, rotate: -48, scale: 0.72 } : false} animate={{ opacity: 1, rotate: 0, scale: 1 }} exit={enabled ? { opacity: 0, rotate: 48, scale: 0.72 } : undefined} transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION} className="inline-flex">
                      <SunIcon className="h-4 w-4 text-[var(--ea-amber-text)]" strokeWidth={1.5} aria-hidden="true" />
                    </motion.span>
                  ) : (
                    <motion.span key="moon" initial={enabled ? { opacity: 0, rotate: -48, scale: 0.72 } : false} animate={{ opacity: 1, rotate: 0, scale: 1 }} exit={enabled ? { opacity: 0, rotate: 48, scale: 0.72 } : undefined} transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION} className="inline-flex">
                      <MoonIcon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
              {user ? (
                <Link href="/dashboard"><Button size="sm" sheen>{t("landing.goDashboard")}</Button></Link>
              ) : (
                <>
                  <Link href="/login" className="hidden sm:inline-flex h-9 items-center px-3 text-xs font-semibold text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)]">{t("landing.signIn")}</Link>
                  <Link href="/register"><Button size="sm" sheen>{t("landing.openVault")}</Button></Link>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="relative z-10">
          {/* Split Hero */}
          <section className="ea-noise mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
            <div className="relative z-10 grid grid-cols-1 items-center gap-10 lg:gap-12 lg:grid-cols-12">
              <div className="lg:col-span-6 space-y-[var(--space-6)]">
                <BlockRenderer descriptor={heroBadgeBlock} />
                <h1 className="font-heading ea-type-display font-semibold text-[var(--ea-ink)]">
                  {heroWords.map((word, idx) => (
                    <Fragment key={`${word}-${idx}`}>
                      <span className="inline-block overflow-hidden align-bottom">
                        <motion.span className="inline-block" initial={enabled ? { y: 20, opacity: 0 } : false} animate={{ y: 0, opacity: 1 }} transition={enabled ? { ...SPRINGS.smooth, delay: idx * MOTION.stagger.divergingBar } : INSTANT_TRANSITION}>
                          {word}
                        </motion.span>
                      </span>{" "}
                    </Fragment>
                  ))}
                  <span className="inline-block overflow-hidden align-bottom">
                    <motion.span className="inline-block font-display italic font-medium ea-text-gradient" initial={enabled ? { y: 20, opacity: 0 } : false} animate={{ y: 0, opacity: 1 }} transition={enabled ? { ...SPRINGS.smooth, delay: Math.min(heroWords.length, MOTION.stagger.maxCellStagger) * MOTION.stagger.divergingBar } : INSTANT_TRANSITION}>
                      {heroAccent}
                    </motion.span>
                  </span>
                </h1>
                <p className="max-w-[58ch] text-[length:var(--text-subheading)] sm:text-lg leading-relaxed text-[var(--ea-ink-secondary)]">{t("landing.heroSubheadline")}</p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link href={user ? "/dashboard" : "/register"}>
                    <BlockRenderer descriptor={ctaButtonBlock} runtimeProps={{ rightIcon: <ArrowRightIcon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" /> }} />
                  </Link>
                  <a href="#tour"><Button size="lg" variant="secondary">{t("landing.heroSecondaryCta")}</Button></a>
                </div>
                <p className="text-[length:var(--text-small)] font-medium text-[var(--ea-ink-muted)] pt-3 border-t border-[var(--ea-divider)]">{t("landing.heroProofLine")}</p>
              </div>
              <div className="lg:col-span-6"><InteractiveMockup /></div>
            </div>
          </section>

          {/* Marquee & Proof Strip */}
          <section ref={proofStripRef} className="border-y border-[var(--ea-divider)] bg-[var(--ea-surface)]/45 py-8 overflow-hidden space-y-6">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col lg:flex-row items-center justify-between gap-6">
              <motion.p style={enabled ? { y: vm.stripSlowY } : undefined} className="text-[length:var(--text-small)] text-[var(--ea-ink-muted)] text-center lg:text-left max-w-md">{t("landing.proofLabel")}</motion.p>
              <motion.div style={enabled ? { y: vm.stripFastY } : undefined} className="flex flex-wrap items-center justify-center lg:justify-end gap-x-7 gap-y-3">
                {INFRASTRUCTURE_MARKS.map((mark) => (
                  <Tooltip key={mark.name} content={mark.detail}>
                    <span tabIndex={0} role="img" aria-label={`${mark.name}: ${mark.detail}`} className="ea-focus-outline inline-flex items-center gap-2 text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)] rounded-[var(--ea-radius-sm)] px-1 py-1 cursor-default">
                      <TrustSchematicMark kind={mark.kind} monochrome className="h-6 w-6" />
                      <span className="font-heading text-[length:var(--text-small)] font-semibold whitespace-nowrap">{mark.name}</span>
                    </span>
                  </Tooltip>
                ))}
              </motion.div>
            </div>
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <BlockRenderer descriptor={marqueeBlock} />
            </div>
          </section>

          {/* Features & Bento */}
          <section id="features" className="mx-auto max-w-7xl px-4 py-[var(--ea-section-y)] sm:px-6 space-y-[var(--space-10)]">
            <motion.div variants={variants(fadeUp)} initial={enabled ? "hidden" : false} whileInView={enabled ? "visible" : undefined} viewport={MOTION.viewport.standard} className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-end border-b border-[var(--ea-divider)] pb-[var(--space-6)]">
              <div className="lg:col-span-7 space-y-2">
                <p className="ea-eyebrow text-[var(--ea-primary-text)]">{t("landing.bentoEyebrow")}</p>
                <h2 className="font-heading text-[length:var(--text-title)] sm:text-[2.25rem] font-bold tracking-tight text-[var(--ea-ink)]">
                  <SplitRevealHeading as="span" text={t("landing.bentoHeadlinePrefix")} className="inline" />{" "}
                  <span className="font-display italic font-medium text-[var(--ea-primary-text)]">{t("landing.bentoHeadlineAccent")}</span>
                </h2>
              </div>
              <p className="lg:col-span-5 text-[length:var(--text-body)] text-[var(--ea-ink-secondary)] leading-relaxed">{t("landing.bentoSub")}</p>
            </motion.div>
            <BlockRenderer descriptor={ribbonBlock} />
            <BentoCapabilities />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-7"><BlockRenderer descriptor={carouselBlock} /></div>
              <div className="lg:col-span-5"><BlockRenderer descriptor={cornersBlock} /></div>
            </div>
          </section>

          {/* Workflow & Cadence */}
          <section id="how-it-works" className="border-t border-[var(--ea-divider)] bg-[var(--ea-surface)]/30 mx-auto max-w-7xl px-4 py-[var(--ea-section-y)] sm:px-6 space-y-[var(--space-10)]">
            <BlockRenderer descriptor={trailBlock} />
            <div className="max-w-2xl mx-auto text-center space-y-3">
              <p className="ea-eyebrow text-[var(--ea-primary-text)]">{t("landing.howEyebrow")}</p>
              <h2 className="font-heading text-[length:var(--text-title)] sm:text-[2.25rem] font-bold tracking-tight text-[var(--ea-ink)]">
                <SplitRevealHeading as="span" text={t("landing.howHeadlinePrefix")} className="inline" />{" "}
                <span className="font-display italic font-medium text-[var(--ea-primary-text)]">{t("landing.howHeadlineAccent")}</span>
              </h2>
              <p className="text-[length:var(--text-body)] text-[var(--ea-ink-secondary)] leading-relaxed">{t("landing.howSub")}</p>
            </div>
            <ProcessDiagram steps={HOW_IT_WORKS_STEPS} />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
              <div className="lg:col-span-8"><BlockRenderer descriptor={melodyBlock} /></div>
              <div className="lg:col-span-4"><BlockRenderer descriptor={reverbBlock} /></div>
            </div>
            <FeatureDiagram />
          </section>

          <ScrollPinnedTour />
          <PricingSection userSignedIn={Boolean(user)} />

          {/* Architecture Numbers & Word Relay */}
          <section id="numbers" className="border-t border-[var(--ea-divider)] mx-auto max-w-7xl px-4 py-[var(--ea-section-y)] sm:px-6 space-y-8">
            <BlockRenderer descriptor={wordRelayBlock} />
            <div className="grid grid-cols-1 gap-[var(--space-8)] lg:grid-cols-12 items-start">
              <div className="lg:col-span-4 space-y-3">
                <p className="ea-eyebrow text-[var(--ea-primary-text)]">{t("landing.numbersEyebrow")}</p>
                <h2 className="font-heading text-[length:var(--text-title)] font-bold text-[var(--ea-ink)]">Engineered as one verifiable system.</h2>
                <BlockRenderer descriptor={blocksLinkBlock} />
              </div>
              <MotionList className="lg:col-span-8 grid grid-cols-1 gap-[var(--space-4)] sm:grid-cols-12" stagger={MOTION.stagger.cards}>
                <MotionListItem index={0} className="sm:col-span-6">
                  <Card tier="hero" className="space-y-2 h-full">
                    <AnimatedCounter value={27} className="font-heading text-4xl font-bold text-[var(--ea-ink)] block" />
                    <p className="font-heading text-[length:var(--text-subheading)] font-semibold text-[var(--ea-ink)]">{t("landing.numbersModulesLabel")}</p>
                    <p className="text-[length:var(--text-small)] text-[var(--ea-ink-muted)] leading-relaxed">{t("landing.numbersModulesHint")}</p>
                  </Card>
                </MotionListItem>
                <MotionListItem index={1} className="sm:col-span-3">
                  <Card tier="sunken" className="space-y-2 h-full">
                    <AnimatedCounter value={SUPPORTED_CURRENCIES.length} className="font-heading text-4xl font-bold text-[var(--ea-primary-text)] block" />
                    <p className="font-heading text-[length:var(--text-subheading)] font-semibold text-[var(--ea-ink)]">{t("landing.numbersCurrenciesLabel")}</p>
                    <p className="text-[length:var(--text-small)] text-[var(--ea-ink-muted)]">{t("landing.numbersCurrenciesHint")}</p>
                  </Card>
                </MotionListItem>
                <MotionListItem index={2} className="sm:col-span-3">
                  <Card tier="sunken" className="space-y-2 h-full">
                    <AnimatedCounter value={100} suffix="%" className="font-heading text-4xl font-bold text-[var(--ea-emerald-text)] block" />
                    <p className="font-heading text-[length:var(--text-subheading)] font-semibold text-[var(--ea-ink)]">{t("landing.numbersFreeLabel")}</p>
                    <p className="text-[length:var(--text-small)] text-[var(--ea-ink-muted)]">{t("landing.numbersFreeHint")}</p>
                  </Card>
                </MotionListItem>
              </MotionList>
            </div>
          </section>

          {/* Customer Testimonial + FAQ Accordion */}
          <section className="mx-auto max-w-5xl px-4 pb-[var(--ea-section-y)] sm:px-6 space-y-8">
            <Card tier="hero" tilt padding="none" className="p-8 sm:p-12">
              <blockquote className="relative space-y-6">
                <p className="font-heading text-xl sm:text-2xl font-medium leading-relaxed text-[var(--ea-ink)] text-balance">“{t("landing.quoteText")}”</p>
                <footer className="flex items-center gap-3.5 pt-2 border-t border-[var(--ea-divider)]">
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

          {/* Security CTA Band */}
          <section id="security" className="ea-cv-section mx-auto max-w-7xl px-4 pb-[var(--ea-section-y)] sm:px-6">
            <div className="ea-noise relative overflow-hidden rounded-[var(--ea-radius-hero)] border border-white/10 bg-[var(--color-bg-dark)] text-[var(--color-text-main)] p-8 sm:p-14 shadow-[var(--shadow-elevated)]">
              <div className="relative z-10 max-w-3xl mx-auto text-center space-y-5">
                <p className="ea-eyebrow text-[var(--color-primary-hover)]">{t("landing.ctaEyebrow")}</p>
                <h2 className="font-heading text-[length:var(--text-title)] sm:text-[2.25rem] font-bold">
                  {t("landing.ctaHeadlinePrefix")}{" "}
                  <span className="font-display italic font-medium ea-text-gradient">{t("landing.ctaHeadlineAccent")}</span>
                </h2>
                <p className="text-[length:var(--text-body)] sm:text-base text-[var(--color-text-secondary)] max-w-[58ch] mx-auto leading-relaxed">{t("landing.ctaSub")}</p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <Link href={user ? "/dashboard" : "/register"}><Button size="lg" sheen>{user ? t("landing.goDashboard") : t("landing.heroPrimaryCta")}</Button></Link>
                  <Link href="/login"><Button size="lg" variant="ghost" className="text-[var(--color-text-main)] border border-white/15 hover:bg-white/10">{t("landing.signIn")}</Button></Link>
                </div>
                <p className="text-xs text-[var(--color-text-muted)] pt-1">{t("landing.ctaSecurityNote")}</p>
              </div>
              <div className="relative z-10 mt-10 pt-8 border-t border-white/10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {SECURITY_BADGES.map((badge, idx) => (
                  <MotionListItem key={badge.name} index={idx} stagger={MOTION.stagger.cards}>
                    <div className="flex items-start gap-2.5 rounded-[var(--ea-radius-md)] border border-white/10 bg-white/[0.03] px-3.5 py-3 h-full">
                      <TrustSchematicMark kind={badge.kind} className="text-[var(--color-text-secondary)] mt-0.5 shrink-0" />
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

        {/* Footer */}
        <footer className="ea-cv-section border-t border-[var(--ea-divider)] bg-[var(--ea-surface)] py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-10">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-4 space-y-4">
                <EasyAssetsLogo />
                <p className="text-[length:var(--text-small)] text-[var(--ea-ink-secondary)] leading-relaxed max-w-sm">{t("tagline")}</p>
                <form onSubmit={vm.handleDigestSubmit} className="space-y-2 max-w-sm">
                  <p className="ea-eyebrow text-[var(--ea-ink-muted)]">Release Notes &amp; Product Updates</p>
                  {vm.digestSubscribed ? (
                    <PeakCompletionBanner show={vm.digestSubscribed} title={`Subscribed ${vm.digestEmail}`} subtitle="Release notes & changelog dispatches active." />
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
                      <Button type="submit" size="sm" variant="secondary" className="h-10 shrink-0">Subscribe</Button>
                    </div>
                  )}
                </form>
              </div>
              <div className="lg:col-span-8 grid grid-cols-2 gap-6 sm:grid-cols-4">
                {[
                  { heading: "Platform", links: [{ label: "Dashboard", href: "/dashboard" }, { label: "Transactions", href: "/transactions" }, { label: "My Month", href: "/my-month" }, { label: "Budgets", href: "/budget" }] },
                  { heading: "Planning", links: [{ label: "What-If Forecast", href: "/forecast" }, { label: "FIRE Planner", href: "/fire" }, { label: "Net Worth", href: "/networth" }, { label: "Debt Payoff", href: "/debts" }] },
                  { heading: "Collaboration", links: [{ label: "Bill Splitter", href: "/bill-split" }, { label: "Trip Budgets", href: "/tours" }, { label: "Household", href: "/household" }, { label: "AI Coach", href: "/chat" }] },
                  { heading: "Security & Craft", links: [{ label: "Settings & 2FA", href: "/settings" }, { label: "Motion Lab", href: "/motion-lab" }, { label: "Block Catalogue", href: "/blocks" }, { label: "Create Vault", href: "/register" }] },
                ].map((col) => (
                  <div key={col.heading} className="space-y-2.5">
                    <p className="ea-eyebrow text-[var(--ea-ink)]">{col.heading}</p>
                    <ul className="space-y-2 text-[length:var(--text-small)] text-[var(--ea-ink-secondary)]">
                      {col.links.map((link) => (
                        <li key={link.href}><Link href={link.href} className="ea-focus-outline hover:text-[var(--ea-primary-text)]">{link.label}</Link></li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--ea-divider)] pt-6 text-xs text-[var(--ea-ink-muted)]">
              <span>{t("landing.footerCopy")}</span>
              <a href="/api/health" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--ea-border)] bg-[var(--ea-bg)] px-3 py-1 text-[11px] font-medium">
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
