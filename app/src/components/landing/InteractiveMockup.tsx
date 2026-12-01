"use client";

import { useEffect, useState } from "react";
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { useAppCore } from "@/contexts/AppContext";
import { INSTANT_TRANSITION, MOTION, riseIn, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { AppIcon } from "@/components/ui/Icon";
import { Money } from "@/components/ui/Money";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { StatCard } from "@/components/ui/StatCard";
import { useCursorTilt, useTactileProps } from "@/components/ui/motion-primitives";

const MOCK_VIEWS = {
  "1M": {
    netWorthBdt: 1942500,
    delta: "+6.8%",
    savingsRate: "32%",
    sparkline: [1790000, 1825000, 1850000, 1892000, 1918000, 1942500],
    curvePath: "M 6,62 C 42,58 76,48 118,44 S 188,28 232,20 S 278,12 314,8",
    areaPath: "M 6,62 C 42,58 76,48 118,44 S 188,28 232,20 S 278,12 314,8 L 314,72 L 6,72 Z",
  },
  "6M": {
    netWorthBdt: 2184000,
    delta: "+16.2%",
    savingsRate: "36%",
    sparkline: [1710000, 1810000, 1905000, 1990000, 2085000, 2184000],
    curvePath: "M 6,64 C 48,54 88,46 132,38 S 196,26 244,16 S 284,10 314,6",
    areaPath: "M 6,64 C 48,54 88,46 132,38 S 196,26 244,16 S 284,10 314,6 L 314,72 L 6,72 Z",
  },
  "1Y": {
    netWorthBdt: 2648000,
    delta: "+29.5%",
    savingsRate: "41%",
    sparkline: [1890000, 2020000, 2150000, 2310000, 2490000, 2648000],
    curvePath: "M 6,66 C 52,58 96,42 146,32 S 214,20 258,12 S 292,7 314,5",
    areaPath: "M 6,66 C 52,58 96,42 146,32 S 214,20 258,12 S 292,7 314,5 L 314,72 L 6,72 Z",
  },
} as const;

const LIVE_LEDGER_FEED = [
  { id: "tx-1", title: "Unimart Gulshan Groceries", category: "Food · bKash", amount: 4250, type: "expense" as const },
  { id: "tx-2", title: "City Bank Monthly Deposit", category: "Salary · Bank", amount: 165000, type: "earning" as const },
  { id: "tx-3", title: "DESCO Postpaid & Fibre", category: "Utilities · Auto", amount: 3800, type: "expense" as const },
  { id: "tx-4", title: "Upwork Advisory Invoice", category: "Freelance · USD→BDT", amount: 42000, type: "earning" as const },
];

export function InteractiveMockup() {
  const { enabled, variants } = useMotionSafe();
  const chipMotion = useTactileProps("chip");
  const { t } = useAppCore();
  const [range, setRange] = useState<"1M" | "6M" | "1Y">("1M");
  const [mockCurrency, setMockCurrency] = useState<"BDT" | "USD">("BDT");
  const [feedOffset, setFeedOffset] = useState(0);
  const [paused, setPaused] = useState(false);

  const { scrollY } = useScroll();
  const rawScrollRotateX = useTransform(scrollY, [0, 360], [5, 0]);
  const rawScrollScale = useTransform(scrollY, [0, 420], [1, 0.965]);
  const rawScrollY = useTransform(scrollY, [0, 460], [0, -22]);
  const rawChipTopParallax = useTransform(scrollY, [0, 460], [0, -32]);
  const rawChipBottomParallax = useTransform(scrollY, [0, 460], [0, -48]);

  const scrollRotateX = useSpring(rawScrollRotateX, MOTION.springs.parallax);
  const scrollScale = useSpring(rawScrollScale, MOTION.springs.parallax);
  const scrollLiftY = useSpring(rawScrollY, MOTION.springs.parallax);
  const chipTopY = useSpring(rawChipTopParallax, MOTION.springs.parallax);
  const chipBottomY = useSpring(rawChipBottomParallax, MOTION.springs.parallax);

  const cursorTilt = useCursorTilt({ maxDeg: 3 });

  useEffect(() => {
    if (!enabled || paused) return;
    const timer = window.setInterval(() => {
      setFeedOffset((prev) => (prev + 1) % LIVE_LEDGER_FEED.length);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [enabled, paused]);

  const active = MOCK_VIEWS[range];
  const convertedValue =
    mockCurrency === "USD" ? Math.round(active.netWorthBdt / 121.5) : active.netWorthBdt;

  const visibleRows = [0, 1, 2].map(
    (offset) => LIVE_LEDGER_FEED[(feedOffset + offset) % LIVE_LEDGER_FEED.length]
  );

  return (
    <motion.div
      className="relative"
      style={
        enabled
          ? {
            y: scrollLiftY,
            scale: scrollScale,
            rotateX: scrollRotateX,
            transformPerspective: 1100,
          }
          : undefined
      }
    >
      {/* Floating Glass Chip 1 (Parallax Layer A) */}
      <motion.div
        aria-hidden="true"
        style={enabled ? { y: chipTopY } : undefined}
        className="hidden sm:block absolute -top-4 right-5 z-20 pointer-events-none"
      >
        <motion.div
          animate={enabled ? { y: [-4, 4, -4] } : undefined}
          transition={
            enabled
              ? { duration: MOTION.durations.ambientSlow, repeat: Infinity, ease: MOTION.easings.standard }
              : undefined
          }
          className="flex items-center gap-2 ea-glass rounded-[var(--radius-pill)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ea-ink)]"
        >
          <span className="h-2 w-2 rounded-full bg-accent-emerald" />
          <span className="tabular-nums">{t("landing.heroChipRate")}</span>
        </motion.div>
      </motion.div>

      {/* Floating Glass Chip 2 (Parallax Layer B — faster counter depth) */}
      <motion.div
        aria-hidden="true"
        style={enabled ? { y: chipBottomY } : undefined}
        className="hidden sm:block absolute -bottom-3 left-5 z-20 pointer-events-none"
      >
        <motion.div
          animate={enabled ? { y: [4, -4, 4] } : undefined}
          transition={
            enabled
              ? { duration: MOTION.durations.ambientSlow, repeat: Infinity, ease: MOTION.easings.standard }
              : undefined
          }
          className="flex items-center gap-2 ea-glass rounded-[var(--radius-pill)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ea-emerald-text)]"
        >
          <AppIcon name="savings" size={16} />
          <span className="tabular-nums">
            {t("landing.heroChipSaved")
              .split("৳")
              .map((seg, idx) => (
                <span key={idx}>
                  {idx > 0 ? (
                    <span data-currency-symbol="BDT" className="ea-currency-symbol ea-taka-glyph">
                      ৳
                    </span>
                  ) : null}
                  {seg}
                </span>
              ))}
          </span>
        </motion.div>
      </motion.div>

      <motion.div
        variants={variants(riseIn)}
        initial={enabled ? "hidden" : false}
        animate={enabled ? "visible" : { opacity: 1, y: 0 }}
        transition={
          enabled
            ? {
              duration: MOTION.durations.hero,
              delay: MOTION.stagger.chartsDelay,
              ease: MOTION.easings.emphasized,
            }
            : INSTANT_TRANSITION
        }
        style={cursorTilt.tiltStyle}
        {...cursorTilt.handlers}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => {
          setPaused(false);
          cursorTilt.handlers.onPointerLeave?.();
        }}
        className="relative overflow-hidden ea-surface-elevated rounded-[var(--ea-radius-lg)] p-4 sm:p-5 space-y-4 shadow-[0_28px_68px_-22px_rgba(19,109,236,0.22)]"
      >
        {cursorTilt.active ? (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 rounded-[var(--ea-radius-lg)]"
            animate={{ opacity: cursorTilt.hovered ? 1 : 0 }}
            transition={{ duration: MOTION.durations.small, ease: MOTION.easings.standard }}
            style={{ background: cursorTilt.glareBackground }}
          />
        ) : null}
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-accent-emerald" />
            <span className="ea-eyebrow text-[var(--ea-ink-muted)]">
              EasyAssets · BDT Vault
            </span>
          </div>
          <div className="flex items-center gap-2">
            <motion.button
              type="button"
              {...chipMotion}
              onClick={() => setMockCurrency((c) => (c === "BDT" ? "USD" : "BDT"))}
              className="ea-focus-outline h-8 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-2.5 text-xs font-semibold text-[var(--ea-ink)] cursor-pointer hover:border-[var(--ea-border-interactive)] transition-colors duration-[var(--duration-hover)] tabular-nums"
            >
              {mockCurrency === "BDT" ? "৳ BDT" : "$ USD"}
            </motion.button>
            <SegmentedControl
              layoutId="hero-mock-range"
              value={range}
              onChange={setRange}
              options={[
                { value: "1M", label: "1M" },
                { value: "6M", label: "6M" },
                { value: "1Y", label: "1Y" },
              ]}
            />
          </div>
        </div>

        <StatCard
          tier="hero"
          label="Consolidated Net Worth"
          value={convertedValue}
          currency={mockCurrency}
          delta={`${active.delta} · Savings ${active.savingsRate}`}
          deltaTone="emerald"
          iconTone="primary"
          hint="3 Dhaka accounts reconciled in real time"
          icon={<AppIcon name="account_balance" size={20} />}
          sparkline={active.sparkline}
          sparklineTone="primary"
        />

        {/* Real Live Drawing SVG Area Chart */}
        <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-3.5 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[var(--ea-ink)]">Net Balance Trajectory</span>
            <span className="tabular-nums text-[var(--ea-ink-muted)]">
              Liquid reserve{" "}
              <Money value={Math.round(convertedValue * 0.25)} currency={mockCurrency} compact />
            </span>
          </div>
          <div className="relative h-[74px] w-full">
            <svg viewBox="0 0 320 74" preserveAspectRatio="none" className="h-full w-full" aria-hidden="true">
              <defs>
                <linearGradient id="ea-hero-area-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="var(--color-accent-emerald)" stopOpacity="0" />
                </linearGradient>
              </defs>
              <line x1="0" y1="24" x2="320" y2="24" stroke="var(--ea-grid-line)" strokeWidth="1" />
              <line x1="0" y1="48" x2="320" y2="48" stroke="var(--ea-grid-line)" strokeWidth="1" />
              <motion.path
                d={active.areaPath}
                fill="url(#ea-hero-area-grad)"
                initial={enabled ? { d: active.areaPath, opacity: 0 } : false}
                animate={{ d: active.areaPath, opacity: 1 }}
                transition={
                  enabled
                    ? {
                        d: { duration: MOTION.durations.chartMorph, ease: MOTION.easings.emphasized },
                        opacity: { duration: MOTION.durations.large, ease: MOTION.easings.emphasized },
                      }
                    : INSTANT_TRANSITION
                }
              />
              <motion.path
                d={active.curvePath}
                fill="none"
                stroke="var(--color-primary)"
                strokeWidth="2.2"
                strokeLinecap="round"
                initial={enabled ? { d: active.curvePath, pathLength: 0, opacity: 0.4 } : false}
                animate={{ d: active.curvePath, pathLength: 1, opacity: 1 }}
                transition={
                  enabled
                    ? {
                        d: { duration: MOTION.durations.chartMorph, ease: MOTION.easings.emphasized },
                        pathLength: { duration: MOTION.durations.draw, ease: MOTION.easings.emphasized },
                        opacity: { duration: MOTION.durations.small },
                      }
                    : INSTANT_TRANSITION
                }
              />
            </svg>
          </div>
        </div>

        {/* 3 Sliding Transaction Rows (pause on hover) */}
        <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-3 space-y-1.5">
          <div className="flex items-center justify-between px-1 pb-1 ea-eyebrow text-[var(--ea-ink-muted)]">
            <span>Recent Ledger Stream</span>
            <span>{paused ? "Paused" : "Live"}</span>
          </div>
          <div className="space-y-1.5 overflow-hidden">
            <AnimatePresence mode="popLayout" initial={false}>
              {visibleRows.map((row) => {
                const displayAmt =
                  mockCurrency === "USD" ? Math.round(row.amount / 121.5) : row.amount;
                return (
                  <motion.div
                    key={row.id}
                    layout={enabled ? "position" : false}
                    initial={enabled ? { opacity: 0, y: 8 } : false}
                    animate={{ opacity: 1, y: 0 }}
                    exit={enabled ? { opacity: 0, y: -8 } : { opacity: 0 }}
                    transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/50 px-3 py-2 text-xs"
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[var(--ea-ink)]">{row.title}</p>
                      <p className="truncate text-[10px] text-[var(--ea-ink-muted)]">{row.category}</p>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 font-semibold tabular-nums",
                        row.type === "earning"
                          ? "text-[var(--ea-emerald-text)]"
                          : "text-[var(--ea-rose-text)]"
                      )}
                    >
                      {row.type === "earning" ? "+" : "−"}
                      <Money value={displayAmt} currency={mockCurrency} decimals={0} />
                    </span>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
