"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useId } from "react";
import { MoonIcon, SunIcon } from "@heroicons/react/24/outline";
import { INSTANT_TRANSITION, SPRINGS, riseIn, useMotionSafe } from "@/lib/motion";
import { useApp } from "@/contexts/AppContext";
import { EasyAssetsLogo } from "@/components/brand/EasyAssetsLogo";

function AuthGoldArt({ tagline }: { tagline: string }) {
  const uid = useId();
  const { t } = useApp();
  const { enabled } = useMotionSafe();
  const washId = `${uid}-wash`;
  const edgeId = `${uid}-edge`;

  const draw = (delay: number) => ({
    initial: enabled ? { pathLength: 0, opacity: 0 } : false,
    animate: { pathLength: 1, opacity: 1 },
    transition: enabled ? { duration: 0.42, delay, ease: [0.22, 1, 0.36, 1] as const } : { duration: 0 },
  });

  return (
    <div className="relative flex h-[min(720px,82vh)] w-full items-center justify-center overflow-hidden rounded-[var(--ea-radius-hero)] border border-[var(--ea-border)] bg-[var(--ea-surface)] shadow-[var(--ea-elev-3)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px] rounded-full bg-gradient-to-r from-transparent via-[var(--ea-gold)]/55 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 70% 55% at 50% 38%, var(--ea-spotlight-color) 0%, transparent 66%)",
        }}
      />
      <svg viewBox="0 0 420 520" className="relative z-10 h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id={washId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--ea-gold-300)" stopOpacity="0.28" />
            <stop offset="55%" stopColor="var(--ea-gold-500)" stopOpacity="0.10" />
            <stop offset="100%" stopColor="var(--ea-positive)" stopOpacity="0.06" />
          </linearGradient>
          <linearGradient id={edgeId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="var(--ea-gold)" />
            <stop offset="70%" stopColor="var(--ea-gold-700)" />
            <stop offset="100%" stopColor="var(--ea-positive)" />
          </linearGradient>
        </defs>

        <motion.circle
          cx="210"
          cy="238"
          r="168"
          fill="none"
          stroke="var(--ea-border)"
          strokeWidth="1"
          {...draw(0)}
        />
        <motion.circle
          cx="210"
          cy="238"
          r="132"
          fill={`url(#${washId})`}
          stroke="var(--ea-gold-border)"
          strokeWidth="1"
          {...draw(0.1)}
        />
        <motion.path
          d="M 210 74 L 322 134 L 322 254 L 210 314 L 98 254 L 98 134 Z"
          fill="none"
          stroke={`url(#${edgeId})`}
          strokeWidth="1.6"
          strokeLinejoin="round"
          {...draw(0.2)}
        />
        <motion.path
          d="M 210 104 L 294 149 L 294 240 L 210 285 L 126 240 L 126 149 Z"
          fill="none"
          stroke="var(--ea-gold-border)"
          strokeWidth="1"
          strokeLinejoin="round"
          {...draw(0.34)}
        />
        <motion.path
          d="M 138 232 L 182 206 L 210 218 L 238 178 L 282 154"
          fill="none"
          stroke={`url(#${edgeId})`}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          {...draw(0.48)}
        />
        <motion.path
          d="M 138 232 L 182 206 L 210 218 L 238 178 L 282 154 L 282 208 L 210 250 L 138 208 Z"
          fill="var(--ea-gold-soft)"
          stroke="none"
          initial={enabled ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          transition={enabled ? { duration: 0.3, delay: 0.34 } : { duration: 0 }}
        />
        {[
          [182, 206],
          [210, 218],
          [238, 178],
          [282, 154],
        ].map(([cx, cy], idx) => (
          <motion.circle
            key={`${cx}-${cy}`}
            cx={cx}
            cy={cy}
            r="3.6"
            fill="var(--ea-surface)"
            stroke="var(--ea-gold)"
            strokeWidth="1.8"
            initial={enabled ? { opacity: 0, scale: 0 } : false}
            animate={{ opacity: 1, scale: 1 }}
            transition={enabled ? { duration: 0.28, delay: 0.9 + idx * 0.1 } : { duration: 0 }}
            style={{ transformOrigin: `${cx}px ${cy}px` }}
          />
        ))}

        <motion.path
          d="M 74 362 C 132 340, 172 348, 210 332 C 248 316, 294 322, 346 298"
          fill="none"
          stroke="var(--ea-gold-border)"
          strokeWidth="1"
          strokeDasharray="3 7"
          {...draw(0.6)}
        />
        <motion.path
          d="M 74 398 C 132 376, 172 384, 210 368 C 248 352, 294 358, 346 334"
          fill="none"
          stroke="var(--ea-positive)"
          strokeWidth="1"
          strokeDasharray="2 8"
          {...draw(0.72)}
        />

        <g fill="var(--ea-ink-muted)" fontFamily="var(--font-geist), system-ui, sans-serif" fontSize="8.5" fontWeight="600" letterSpacing="0.08em">
          <text x="210" y="420" textAnchor="middle">
            AES-256-GCM · WEBAUTHN · BDT NATIVE
          </text>
        </g>
      </svg>

      <div className="absolute inset-x-8 bottom-8 z-20 space-y-3">
        <div className="ea-hairline-gold" aria-hidden="true" />
        <p className="ea-display text-center text-[1.15rem] italic leading-snug text-[var(--ea-ink-secondary)]">
          {tagline}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {["auth.chipEncryption", "auth.chipPasskeys", "auth.chipZeroTrackers"].map((key) => (
            <span
              key={key}
              className="rounded-[var(--radius-pill)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] px-2.5 py-1 text-[10px] font-semibold text-[var(--ea-ink-secondary)]"
            >
              {t(key)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AuthShell({
  title,
  subtitle,
  tagline,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  tagline: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const { enabled } = useMotionSafe();
  const { locale, setLocale, theme, toggleTheme, t } = useApp();

  return (
    <main className="relative min-h-dvh overflow-hidden bg-[var(--ea-bg)] px-4 py-8 sm:px-6 lg:py-10">
      <div aria-hidden="true" className="ea-drafting-grid pointer-events-none absolute inset-0 z-0 opacity-60" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 z-0 h-96 w-[44rem] -translate-x-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(circle, var(--ea-spotlight-color) 0%, var(--ea-gold-soft) 54%, transparent 76%)",
        }}
      />

      <div className="relative z-10 mx-auto grid min-h-[calc(100dvh-4rem)] w-full max-w-6xl items-center gap-10 lg:grid-cols-12">
        <motion.div
          variants={enabled ? riseIn : undefined}
          initial={enabled ? "hidden" : false}
          animate={enabled ? "visible" : { opacity: 1, y: 0 }}
          className="mx-auto w-full max-w-md space-y-5 lg:col-span-6 xl:col-span-5"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <Link href="/" aria-label={`EasyAssets ${t("nav.mobileHome")}`} className="inline-flex">
                <EasyAssetsLogo size={38} />
              </Link>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setLocale(locale === "en" ? "bn" : "en")}
                  aria-label={`${t("common.language")}: ${locale === "en" ? "English" : "বাংলা"}`}
                  className="ea-focus-outline inline-flex h-8 items-center rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-2.5 text-xs font-semibold text-[var(--ea-ink-secondary)] transition-colors hover:border-[var(--ea-border-interactive)] hover:text-[var(--ea-ink)] cursor-pointer"
                >
                  {locale === "en" ? "EN" : "বাং"}
                </button>
                <button
                  type="button"
                  data-theme-toggle-trigger="true"
                  onClick={(event) => toggleTheme(event)}
                  aria-label={t("common.theme")}
                  className="ea-focus-outline inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] text-[var(--ea-ink-secondary)] transition-colors hover:border-[var(--ea-border-interactive)] hover:text-[var(--ea-ink)] cursor-pointer"
                >
                  <AnimatePresence mode="popLayout" initial={false}>
                    {theme === "dark" ? (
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
                </button>
              </div>
            </div>
            <h1 className="ea-display pt-1 text-[length:var(--text-title)] font-semibold leading-[1.14] tracking-[-0.022em] text-[var(--ea-ink)]">
              {title}
            </h1>
            <p className="text-sm leading-relaxed text-[var(--ea-ink-muted)]">{subtitle}</p>
          </div>
          {children}
          {footer}
        </motion.div>

        <div className="hidden lg:col-span-6 lg:block xl:col-span-7">
          <AuthGoldArt tagline={tagline} />
        </div>
      </div>
    </main>
  );
}
