"use client";

import { Fragment, useEffect, useRef, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  LayoutGroup,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowRightIcon, CheckIcon, MoonIcon, SunIcon } from "@heroicons/react/24/outline";
import { useApp } from "@/contexts/AppContext";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";
import { fadeUp, INSTANT_TRANSITION, MOTION, SPRINGS, useHydrated, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { EasyAssetsLogo } from "@/components/brand/EasyAssetsLogo";
import type { ProcessStepItem } from "@/components/illustrations/ProcessDiagram";
import { ScrollProgress } from "@/components/landing/ScrollProgress";
import { SplitRevealHeading } from "@/components/landing/SplitRevealHeading";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useTactileProps } from "@/components/ui/motion-primitives";
import { MotionList, MotionListItem } from "@/components/ui/MotionList";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tooltip } from "@/components/ui/Tooltip";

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
  { ssr: false, loading: () => <Skeleton className="h-[460px] w-full rounded-[var(--ea-radius-lg)]" /> }
);
const ProcessDiagram = dynamic(
  () => import("@/components/illustrations/ProcessDiagram").then((m) => m.ProcessDiagram),
  { ssr: false, loading: () => <Skeleton className="h-[220px] w-full rounded-[var(--ea-radius-lg)]" /> }
);
const FeatureDiagram = dynamic(
  () => import("@/components/illustrations/FeatureDiagram").then((m) => m.FeatureDiagram),
  { ssr: false, loading: () => <Skeleton className="h-[280px] w-full rounded-[var(--ea-radius-lg)]" /> }
);
const ScrollPinnedTour = dynamic(
  () => import("@/components/landing/ScrollPinnedTour").then((m) => m.ScrollPinnedTour),
  { ssr: false, loading: () => <Skeleton className="h-[420px] w-full rounded-[var(--ea-radius-lg)]" /> }
);
const PricingSection = dynamic(
  () => import("@/components/landing/PricingSection").then((m) => m.PricingSection),
  { ssr: false, loading: () => <Skeleton className="h-[420px] w-full rounded-[var(--ea-radius-lg)]" /> }
);

const INFRASTRUCTURE_MARKS = [
  {
    kind: "taka" as const,
    name: "BDT Native Ledger",
    detail: "Minor-unit Taka accounting without floating-point drift",
  },
  {
    kind: "fx" as const,
    name: "Multi-FX Engine",
    detail: "Live hourly conversion across 10 household corridors",
  },
  {
    kind: "vault" as const,
    name: "Private Encrypted Vault",
    detail: "Field-level encryption safeguarding sensitive balances",
  },
  {
    kind: "fido" as const,
    name: "Biometric Passkeys",
    detail: "Hardware passkeys and 6-digit TOTP protection",
  },
  {
    kind: "ai" as const,
    name: "BYOK AI Gateway",
    detail: "Direct Gemini & OpenRouter coaching using your own key",
  },
  {
    kind: "local" as const,
    name: "Audit-Ready Vault",
    detail: "Zero third-party trackers with PDF and Excel exports",
  },
];

const HOW_IT_WORKS_STEPS: ProcessStepItem[] = [
  {
    id: "connect",
    step: "01",
    title: "Capture & Reconcile",
    description: "Record Taka entries, scan receipts with Vision OCR, or ingest bank CSVs through automated deduplication.",
    metricLabel: "BDT + 9 FX",
  },
  {
    id: "budget",
    step: "02",
    title: "Track Flow & Guardrails",
    description: "Inspect 365-day calendar rhythms, bullet budget pacing alerts, and 5-pillar Financial Health scoring.",
    metricLabel: "5 Health Pillars",
  },
  {
    id: "forecast",
    step: "03",
    title: "Simulate Tomorrow",
    description: "Test What-If confidence bands, Debt Avalanche schedules, and FIRE timelines instantaneously with PDF/Excel exports.",
    metricLabel: "100% Private",
  },
];

const SECURITY_BADGES = [
  {
    kind: "vault" as const,
    name: "AES-256-GCM Vault",
    phrase: "Authenticated field encryption",
  },
  {
    kind: "fido" as const,
    name: "WebAuthn FIDO2",
    phrase: "Passkeys & TOTP 2FA",
  },
  {
    kind: "fx" as const,
    name: "10 FX Corridors",
    phrase: "Hourly live conversion rates",
  },
  {
    kind: "ai" as const,
    name: "Bring Your Own Key",
    phrase: "Gemini & OpenRouter support",
  },
];

const SECTION_LINKS = [
  { id: "features", href: "#features", labelKey: "landing.navCapabilities" },
  { id: "how-it-works", href: "#how-it-works", labelKey: "landing.navWorkflow" },
  { id: "tour", href: "#tour", labelKey: "landing.navTour" },
  { id: "pricing", href: "#pricing", labelKey: "landing.navPricing" },
  { id: "numbers", href: "#numbers", labelKey: "landing.navNumbers" },
];

function RatingStars({ count = 5 }: { count?: number }) {
  return (
    <div
      role="img"
      aria-label={`Rated ${count} out of ${count}`}
      className="inline-flex items-center gap-1 text-accent-amber"
    >
      {Array.from({ length: count }, (_, idx) => (
        <svg
          key={idx}
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
          className="h-4 w-4 shrink-0"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.17 3.6a1 1 0 0 0 .95.69h3.786c.969 0 1.371 1.24.588 1.81l-3.063 2.225a1 1 0 0 0-.364 1.118l1.17 3.6c.3.921-.755 1.688-1.54 1.118L10.585 14.86a1 1 0 0 0-1.17 0l-3.063 2.225c-.784.57-1.838-.197-1.539-1.118l1.17-3.6a1 1 0 0 0-.364-1.118L2.556 9.027c-.783-.57-.38-1.81.588-1.81h3.786a1 1 0 0 0 .95-.69l1.17-3.6Z" />
        </svg>
      ))}
    </div>
  );
}

export default function LandingPage() {
  const { user, theme, toggleTheme, locale, setLocale, t } = useApp();
  const { enabled, variants } = useMotionSafe();
  const mounted = useHydrated();
  const chipMotion = useTactileProps("chip");
  const iconMotion = useTactileProps("iconButton");
  const proofStripRef = useRef<HTMLElement>(null);

  const { scrollY, scrollYProgress } = useScroll();
  const auroraY = useTransform(scrollYProgress, [0, 1], [0, -72]);

  const { scrollYProgress: proofProgress } = useScroll({
    target: proofStripRef,
    offset: ["start end", "end start"],
  });
  const stripSlowY = useSpring(
    useTransform(proofProgress, [0, 1], [12, -20]),
    SPRINGS.parallax
  );
  const stripFastY = useSpring(
    useTransform(proofProgress, [0, 1], [22, -56]),
    SPRINGS.parallax
  );

  const [scrolledPastHeader, setScrolledPastHeader] = useState(false);
  const [activeSection, setActiveSection] = useState("features");

  const [digestEmail, setDigestEmail] = useState("");
  const [digestSubscribed, setDigestSubscribed] = useState(false);
  const [digestError, setDigestError] = useState<string | undefined>(undefined);

  useMotionValueEvent(scrollY, "change", (y) => {
    setScrolledPastHeader(y > 24);
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      setScrolledPastHeader(y > 24);
    };
    syncScroll();
    window.addEventListener("scroll", syncScroll, { passive: true });
    return () => window.removeEventListener("scroll", syncScroll);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !("IntersectionObserver" in window)) return;
    const observers: IntersectionObserver[] = [];
    for (const item of SECTION_LINKS) {
      const el = document.getElementById(item.id);
      if (!el) continue;
      const obs = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) setActiveSection(item.id);
          }
        },
        { rootMargin: "-35% 0px -45% 0px" }
      );
      obs.observe(el);
      observers.push(obs);
    }
    return () => observers.forEach((o) => o.disconnect());
  }, []);

  function handleDigestSubmit(e: FormEvent) {
    e.preventDefault();
    const cleaned = digestEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setDigestError("Enter a valid email address");
      return;
    }
    setDigestError(undefined);
    setDigestSubscribed(true);
    void import("@/components/ui/Toast").then((m) =>
      m.toast.success("Subscribed to EasyAssets release notes")
    );
  }

  const heroWords = t("landing.heroLeadWords").split(" ").filter(Boolean);
  const heroAccent = t("landing.heroAccentWord");

  return (
    <div className="relative min-h-dvh bg-[var(--ea-bg)] text-[var(--ea-ink)] overflow-x-clip">
      <ScrollProgress />

      {/* Subtle Ambient Aurora Mesh */}
      <motion.div
        aria-hidden="true"
        style={enabled ? { y: auroraY } : undefined}
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="absolute -top-44 left-[-10%] h-[420px] w-[420px] rounded-full bg-primary/[0.08] blur-[120px] ea-aurora" />
        <div className="absolute bottom-[-10%] right-[-8%] h-[380px] w-[380px] rounded-full bg-accent-emerald/[0.07] blur-[120px] ea-aurora" />
      </motion.div>

      {/* 1. Scroll-Linked Header: transparent at top, settles with blur + border + shadow past 24px */}
      <header
        data-scrolled={scrolledPastHeader ? "true" : "false"}
        className={cn(
          "sticky top-0 z-40 border-b transition-[background-color,border-color] duration-[var(--duration-small)]",
          scrolledPastHeader
            ? "bg-[var(--ea-glass)] border-[var(--ea-divider)] shadow-[var(--ea-elev-3)] backdrop-blur-xl"
            : "bg-transparent border-transparent shadow-none"
        )}
      >
        <div
          className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6"
        >
          <Link
            href="/"
            aria-label="EasyAssets Home"
            className="rounded-[var(--ea-radius-sm)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]"
          >
            <EasyAssetsLogo animated />
          </Link>

          <LayoutGroup id="landing-nav">
            <nav
              aria-label="Marketing sections"
              className="hidden md:flex items-center gap-7 text-[length:var(--text-small)] font-medium text-[var(--ea-ink-secondary)]"
            >
              {SECTION_LINKS.map((link) => {
                const isActive = activeSection === link.id;
                return (
                  <a
                    key={link.id}
                    href={link.href}
                    onClick={() => setActiveSection(link.id)}
                    className={cn(
                      "ea-focus-outline relative py-1.5 transition-colors duration-[var(--duration-hover)] hover:text-[var(--ea-ink)]",
                      isActive && "text-[var(--ea-ink)] font-semibold"
                    )}
                  >
                    <span>{t(link.labelKey)}</span>
                    {isActive ? (
                      <motion.span
                        layoutId={enabled ? "landing-nav-underline" : undefined}
                        transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                        className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-primary"
                      />
                    ) : null}
                  </a>
                );
              })}
            </nav>
          </LayoutGroup>

          <div className="flex items-center gap-2">
            <motion.button
              type="button"
              {...chipMotion}
              onClick={() => setLocale(locale === "en" ? "bn" : "en")}
              aria-label="Switch language"
              className="ea-focus-outline hidden sm:inline-flex h-9 items-center rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-2.5 text-xs font-semibold text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] hover:border-[var(--ea-border-strong)] transition-colors duration-[var(--duration-hover)] cursor-pointer"
            >
              {locale === "en" ? "EN" : "বাং"}
            </motion.button>
            <motion.button
              type="button"
              data-theme-toggle-trigger="true"
              whileTap={iconMotion.whileTap}
              whileHover={enabled ? { y: -1, transition: SPRINGS.snappy } : undefined}
              onClick={(e) => toggleTheme(e)}
              aria-label="Toggle theme"
              className="ea-focus-outline group flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] hover:border-[var(--ea-border-strong)] transition-colors duration-[var(--duration-hover)] cursor-pointer"
            >
              <motion.span
                whileHover={enabled ? { rotate: 9, scale: 1.08, transition: SPRINGS.snappy } : undefined}
                className="inline-flex items-center justify-center"
              >
                {theme === "dark" ? (
                  <SunIcon className="h-4 w-4 text-[var(--ea-amber-text)]" strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <MoonIcon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                )}
              </motion.span>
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
                  className="hidden sm:inline-flex h-9 items-center px-3 text-xs font-semibold text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] rounded-[var(--radius-control)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]"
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
        {/* 2. Editorial Split Hero */}
        <section className="ea-noise mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
          <div className="relative z-10 grid grid-cols-1 items-center gap-10 lg:gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-[var(--space-6)]">
              <motion.div
                variants={variants(fadeUp)}
                initial={enabled ? "hidden" : false}
                animate={enabled ? "visible" : { opacity: 1, y: 0 }}
              >
                <Badge tone="primary" dot>
                  {t("landing.heroEyebrow")}
                </Badge>
              </motion.div>

              <h1 className="font-heading ea-type-display font-semibold text-[var(--ea-ink)]">
                {heroWords.map((word, idx) => (
                  <Fragment key={`${word}-${idx}`}>
                    <span className="inline-block overflow-hidden align-bottom">
                      <motion.span
                        className="inline-block"
                        initial={enabled ? { y: 20, opacity: 0 } : false}
                        animate={{ y: 0, opacity: 1 }}
                        transition={
                          enabled
                            ? {
                              ...SPRINGS.smooth,
                              delay: idx * MOTION.stagger.divergingBar,
                            }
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
                    className="inline-block font-display italic font-medium ea-text-gradient"
                    initial={enabled ? { y: 20, opacity: 0 } : false}
                    animate={{ y: 0, opacity: 1 }}
                    transition={
                      enabled
                        ? {
                          ...SPRINGS.smooth,
                          delay: Math.min(heroWords.length, MOTION.stagger.maxCellStagger) * MOTION.stagger.divergingBar,
                        }
                        : INSTANT_TRANSITION
                    }
                  >
                    {heroAccent}
                  </motion.span>
                </span>
              </h1>

              <p className="max-w-[58ch] text-[length:var(--text-subheading)] sm:text-lg leading-relaxed text-[var(--ea-ink-secondary)]">
                {t("landing.heroSubheadline")}
              </p>

              <motion.div
                variants={variants(fadeUp)}
                initial={enabled ? "hidden" : false}
                animate={enabled ? "visible" : { opacity: 1, y: 0 }}
                className="flex flex-wrap items-center gap-3 pt-1"
              >
                <Link href={user ? "/dashboard" : "/register"}>
                  <Button
                    size="lg"
                    sheen
                    rightIcon={<ArrowRightIcon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />}
                  >
                    {user ? t("landing.heroPrimaryAuthCta") : t("landing.heroPrimaryCta")}
                  </Button>
                </Link>
                <a href="#tour">
                  <Button size="lg" variant="secondary">
                    {t("landing.heroSecondaryCta")}
                  </Button>
                </a>
              </motion.div>

              <p className="text-[length:var(--text-small)] font-medium text-[var(--ea-ink-muted)] pt-3 border-t border-[var(--ea-divider)]">
                {t("landing.heroProofLine")}
              </p>
            </div>

            <div className="lg:col-span-6">
              <InteractiveMockup />
            </div>
          </div>
        </section>

        {/* 3. Pure Monochrome Infrastructure Marks Trust Strip (zero bordered button pills) */}
        <section ref={proofStripRef} className="border-y border-[var(--ea-divider)] bg-[var(--ea-surface)]/45 py-8 overflow-hidden">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col lg:flex-row items-center justify-between gap-6">
            <motion.p
              style={enabled ? { y: stripSlowY } : undefined}
              className="text-[length:var(--text-small)] text-[var(--ea-ink-muted)] text-center lg:text-left max-w-md will-change-transform"
            >
              {t("landing.proofLabel")}
            </motion.p>
            <motion.div
              style={enabled ? { y: stripFastY } : undefined}
              className="flex flex-wrap items-center justify-center lg:justify-end gap-x-7 gap-y-3 will-change-transform"
            >
              {INFRASTRUCTURE_MARKS.map((mark) => (
                <Tooltip key={mark.name} content={mark.detail}>
                  <span
                    tabIndex={0}
                    role="img"
                    aria-label={`${mark.name}: ${mark.detail}`}
                    className="ea-focus-outline group inline-flex items-center gap-2 text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)] focus-visible:text-[var(--ea-ink)] rounded-[var(--ea-radius-sm)] px-1 py-1 transition-colors duration-[var(--duration-hover)] cursor-default"
                  >
                    <TrustSchematicMark
                      kind={mark.kind}
                      monochrome
                      className="h-6 w-6"
                    />
                    <span className="font-heading text-[length:var(--text-small)] font-semibold tracking-tight whitespace-nowrap">
                      {mark.name}
                    </span>
                  </span>
                </Tooltip>
              ))}
            </motion.div>
          </div>
        </section>

        {/* 4. Asymmetric Split Header + True Bento Capabilities Grid */}
        <section id="features" className="mx-auto max-w-7xl px-4 py-[var(--ea-section-y)] sm:px-6 space-y-[var(--space-10)]">
          <motion.div
            variants={variants(fadeUp)}
            initial={enabled ? "hidden" : false}
            whileInView={enabled ? "visible" : undefined}
            animate={!enabled ? { opacity: 1, y: 0 } : undefined}
            viewport={MOTION.viewport.standard}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-end border-b border-[var(--ea-divider)] pb-[var(--space-6)]"
          >
            <div className="lg:col-span-7 space-y-2">
              <p className="ea-eyebrow text-[var(--ea-primary-text)]">
                {t("landing.bentoEyebrow")}
              </p>
              <h2 className="font-heading text-[length:var(--text-title)] sm:text-[2.25rem] font-bold tracking-tight text-[var(--ea-ink)]">
                <SplitRevealHeading
                  as="span"
                  text={t("landing.bentoHeadlinePrefix")}
                  className="inline"
                />{" "}
                <span className="font-display italic font-medium text-[var(--ea-primary-text)]">
                  {t("landing.bentoHeadlineAccent")}
                </span>
              </h2>
            </div>
            <p className="lg:col-span-5 text-[length:var(--text-body)] text-[var(--ea-ink-secondary)] leading-relaxed">
              {t("landing.bentoSub")}
            </p>
          </motion.div>

          <BentoCapabilities />
        </section>

        {/* 4b. Centered Rule-Framed Workflow Section */}
        <section id="how-it-works" className="border-t border-[var(--ea-divider)] bg-[var(--ea-surface)]/30 mx-auto max-w-7xl px-4 py-[var(--ea-section-y)] sm:px-6 space-y-[var(--space-10)]">
          <div className="max-w-2xl mx-auto text-center space-y-3">
            <div className="flex items-center justify-center gap-4">
              <span className="h-px w-12 bg-[var(--ea-border-strong)]" aria-hidden="true" />
              <p className="ea-eyebrow text-[var(--ea-primary-text)]">
                {t("landing.howEyebrow")}
              </p>
              <span className="h-px w-12 bg-[var(--ea-border-strong)]" aria-hidden="true" />
            </div>
            <h2 className="font-heading text-[length:var(--text-title)] sm:text-[2.25rem] font-bold tracking-tight text-[var(--ea-ink)]">
              <SplitRevealHeading
                as="span"
                text={t("landing.howHeadlinePrefix")}
                className="inline"
              />{" "}
              <span className="font-display italic font-medium text-[var(--ea-primary-text)]">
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

        {/* 5. Scroll-Pinned Product Tour */}
        <ScrollPinnedTour />

        {/* 6. Real BDT Pricing Tiers with Billing Roll */}
        <PricingSection userSignedIn={Boolean(user)} />

        {/* 7. 2:1 Asymmetric Architecture Scope Band */}
        <section id="numbers" className="border-t border-[var(--ea-divider)] mx-auto max-w-7xl px-4 py-[var(--ea-section-y)] sm:px-6">
          <div className="grid grid-cols-1 gap-[var(--space-8)] lg:grid-cols-12 items-start">
            <div className="lg:col-span-4 space-y-3">
              <p className="ea-eyebrow text-[var(--ea-primary-text)]">
                {t("landing.numbersEyebrow")}
              </p>
              <h2 className="font-heading text-[length:var(--text-title)] font-bold text-[var(--ea-ink)]">
                Engineered as one verifiable system.
              </h2>
              <p className="text-[length:var(--text-body)] text-[var(--ea-ink-secondary)] leading-relaxed">
                Zero external spreadsheets or disconnected budgeting plugins — every balance sheet module shares the same deterministic kernel.
              </p>
            </div>

            <MotionList className="lg:col-span-8 grid grid-cols-1 gap-[var(--space-4)] sm:grid-cols-12" stagger={MOTION.stagger.cards}>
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
                  <p className="text-[length:var(--text-small)] text-[var(--ea-ink-muted)] leading-relaxed">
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
                  <p className="text-[length:var(--text-small)] text-[var(--ea-ink-muted)] leading-relaxed">
                    {t("landing.numbersFreeHint")}
                  </p>
                </Card>
              </MotionListItem>
            </MotionList>
          </div>
        </section>

        {/* 8. Single Crafted Customer Quote Card with SVG 5-Star Rating */}
        <section className="mx-auto max-w-5xl px-4 pb-[var(--ea-section-y)] sm:px-6">
          <motion.blockquote
            variants={variants(fadeUp)}
            initial={enabled ? "hidden" : false}
            whileInView={enabled ? "visible" : undefined}
            animate={!enabled ? { opacity: 1, y: 0 } : undefined}
            viewport={MOTION.viewport.standard}
            className="relative overflow-hidden ea-surface-hero p-8 sm:p-12 space-y-6"
          >
            <div className="flex items-center justify-between gap-4">
              <RatingStars count={5} />
              <span className="ea-eyebrow text-[var(--ea-ink-muted)]">Dhaka Household Review</span>
            </div>
            <p className="font-heading text-xl sm:text-2xl font-medium leading-relaxed text-[var(--ea-ink)] text-balance">
              “{t("landing.quoteText")}”
            </p>
            <footer className="flex items-center gap-3.5 pt-2 border-t border-[var(--ea-divider)]">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-primary/12 font-heading text-xs font-bold text-[var(--ea-primary-text)]">
                TN
              </span>
              <div>
                <p className="text-sm font-semibold text-[var(--ea-ink)]">
                  {t("landing.quoteAuthor")}
                </p>
                <p className="text-xs text-[var(--ea-ink-muted)]">
                  {t("landing.quoteMeta")}
                </p>
              </div>
            </footer>
          </motion.blockquote>
        </section>

        {/* 9. Final CTA Dark Vault Band */}
        <section id="security" className="mx-auto max-w-7xl px-4 pb-[var(--ea-section-y)] sm:px-6">
          <div className="ea-noise relative overflow-hidden rounded-[var(--ea-radius-hero)] border border-white/10 bg-[var(--color-bg-dark)] text-[var(--color-text-main)] p-8 sm:p-14 shadow-[var(--shadow-elevated)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/15 via-transparent to-accent-emerald/12"
            />
            <div className="relative z-10 max-w-3xl mx-auto text-center space-y-5">
              <p className="ea-eyebrow text-[var(--color-primary-hover)]">
                {t("landing.ctaEyebrow")}
              </p>
              <h2 className="font-heading text-[length:var(--text-title)] sm:text-[2.25rem] font-bold">
                {t("landing.ctaHeadlinePrefix")}{" "}
                <span className="font-display italic font-medium ea-text-gradient">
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
                    className="text-[var(--color-text-main)] border border-white/15 hover:bg-white/10"
                  >
                    {t("landing.signIn")}
                  </Button>
                </Link>
              </div>
              <p className="text-xs text-[var(--color-text-muted)] pt-1">
                {t("landing.ctaSecurityNote")}
              </p>
            </div>

            <div className="relative z-10 mt-10 pt-8 border-t border-white/10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {SECURITY_BADGES.map((badge, idx) => (
                <MotionListItem key={badge.name} index={idx} stagger={MOTION.stagger.cards}>
                  <div className="flex items-start gap-2.5 rounded-[var(--ea-radius-md)] border border-white/10 bg-white/[0.03] px-3.5 py-3 h-full">
                    <TrustSchematicMark
                      kind={badge.kind}
                      className="text-[var(--color-text-secondary)] mt-0.5 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--color-text-main)]">
                        {badge.name}
                      </p>
                      <p className="text-[11px] text-[var(--color-text-muted)] leading-snug">
                        {badge.phrase}
                      </p>
                    </div>
                  </div>
                </MotionListItem>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* 10. Footer with Wordmark Lockup, Newsletter Updates, 4 Navigation Columns & Live Status */}
      <footer className="border-t border-[var(--ea-divider)] bg-[var(--ea-surface)] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-10">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4 space-y-4">
              <EasyAssetsLogo />
              <p className="text-[length:var(--text-small)] text-[var(--ea-ink-secondary)] leading-relaxed max-w-sm">
                {t("tagline")}
              </p>
              <form onSubmit={handleDigestSubmit} className="space-y-2 max-w-sm">
                <p className="ea-eyebrow text-[var(--ea-ink-muted)]">Release Notes &amp; Product Updates</p>
                {digestSubscribed ? (
                  <p className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--ea-emerald-text)]">
                    <CheckIcon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    <span>Added {digestEmail} to changelog dispatches.</span>
                  </p>
                ) : (
                  <div className="flex gap-2 items-start">
                    <div className="flex-1 min-w-0">
                      <Input
                        type="email"
                        aria-label="Email for changelog updates"
                        value={digestEmail}
                        onChange={(e) => {
                          setDigestEmail(e.target.value);
                          if (digestError) setDigestError(undefined);
                        }}
                        error={digestError}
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
                  <p className="ea-eyebrow text-[var(--ea-ink)]">
                    {col.heading}
                  </p>
                  <ul className="space-y-2 text-[length:var(--text-small)] text-[var(--ea-ink-secondary)]">
                    {col.links.map((link) => (
                      <li key={link.href}>
                        <Link href={link.href} className="ea-focus-outline hover:text-[var(--ea-primary-text)] transition-colors duration-[var(--duration-hover)]">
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
              className="ea-focus-outline inline-flex items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--ea-border)] bg-[var(--ea-bg)] px-3 py-1 text-[11px] font-medium text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] hover:border-[var(--ea-border-strong)] transition-colors duration-[var(--duration-hover)]"
            >
              <span className="relative flex h-2 w-2" aria-hidden="true">
                {mounted && enabled ? (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent-emerald opacity-75" />
                ) : null}
                <span className="relative inline-flex h-2 w-2 rounded-full bg-accent-emerald" />
              </span>
              <span>{t("landing.footerStatus")}</span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
