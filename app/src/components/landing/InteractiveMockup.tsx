"use client";

import { useEffect, useId, useState } from "react";
import {
  AnimatePresence,
  motion,
  useScroll,
  useTransform,
} from "framer-motion";
import { useAppCore } from "@/contexts/AppContext";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Badge } from "@/components/ui/Badge";
import { AppIcon } from "@/components/ui/Icon";
import { Money } from "@/components/ui/Money";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { useCursorTilt, useTactileProps } from "@/components/ui/motion-primitives";

type MockRange = "1D" | "1M" | "1Y";

interface AllocationSegment {
  key: "bank" | "wallet" | "savings" | "invest";
  label: string;
  shortLabel: string;
  pct: number;
  color: string;
}

interface MockViewSpec {
  netWorthBdt: number;
  delta: string;
  savingsRate: string;
  subtitle: string;
  curvePath: string;
  areaPath: string;
  endY: number;
  allocation: readonly AllocationSegment[];
}

const ALLOCATION_BASE = [
  { key: "bank" as const, label: "Bank Accounts", shortLabel: "Banks", color: "var(--ea-chart-2)" },
  { key: "wallet" as const, label: "bKash / Nagad", shortLabel: "bKash", color: "var(--ea-chart-1)" },
  { key: "savings" as const, label: "Savings & DPS", shortLabel: "Savings", color: "var(--ea-chart-3)" },
  { key: "invest" as const, label: "Investments", shortLabel: "Invest", color: "var(--ea-chart-4)" },
] as const;

function buildAllocation(pcts: readonly [number, number, number, number]): readonly AllocationSegment[] {
  return ALLOCATION_BASE.map((item, idx) => ({
    ...item,
    pct: pcts[idx],
  }));
}

const MOCK_VIEWS: Record<MockRange, MockViewSpec> = {
  "1D": {
    netWorthBdt: 1938200,
    delta: "+0.4%",
    savingsRate: "32%",
    subtitle: "Live BDT & FX position today",
    curvePath: "M 6,54 C 48,51 94,45 142,41 S 214,34 258,26 S 290,21 314,18",
    areaPath: "M 6,54 C 48,51 94,45 142,41 S 214,34 258,26 S 290,21 314,18 L 314,72 L 6,72 Z",
    endY: 18,
    allocation: buildAllocation([49, 19, 21, 11]),
  },
  "1M": {
    netWorthBdt: 1942500,
    delta: "+5.8%",
    savingsRate: "32%",
    subtitle: "3 Dhaka accounts reconciled",
    curvePath: "M 6,62 C 42,58 76,48 118,44 S 188,28 232,20 S 278,12 314,8",
    areaPath: "M 6,62 C 42,58 76,48 118,44 S 188,28 232,20 S 278,12 314,8 L 314,72 L 6,72 Z",
    endY: 8,
    allocation: buildAllocation([48, 18, 22, 12]),
  },
  "1Y": {
    netWorthBdt: 2648000,
    delta: "+29.5%",
    savingsRate: "38%",
    subtitle: "12-month compounded balance",
    curvePath: "M 6,66 C 52,58 96,42 146,32 S 214,20 258,12 S 292,7 314,5",
    areaPath: "M 6,66 C 52,58 96,42 146,32 S 214,20 258,12 S 292,7 314,5 L 314,72 L 6,72 Z",
    endY: 5,
    allocation: buildAllocation([41, 14, 27, 18]),
  },
};

const LIVE_LEDGER_FEED = [
  { id: "tx-1", title: "Unimart Gulshan Groceries", category: "Food · bKash", amount: 4250, type: "expense" as const },
  { id: "tx-2", title: "City Bank Monthly Deposit", category: "Salary · Bank", amount: 165000, type: "earning" as const },
  { id: "tx-3", title: "DESCO Postpaid & Fibre", category: "Utilities · Auto", amount: 3800, type: "expense" as const },
  { id: "tx-4", title: "Upwork Advisory Invoice", category: "Freelance · USD→BDT", amount: 42000, type: "earning" as const },
];

const DONUT_RADIUS = 36;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;
const DONUT_GAP_PX = 12;

function computeDonutSegments(allocation: readonly AllocationSegment[], totalValue: number) {
  return allocation.reduce<
    Array<
      AllocationSegment & {
        idx: number;
        drawnLen: number;
        startOffset: number;
        amount: number;
      }
    >
  >((acc, seg, idx) => {
    const prevPct = acc.reduce((sum, item) => sum + item.pct, 0);
    const slotLen = (seg.pct / 100) * DONUT_CIRCUMFERENCE;
    const drawnLen = Math.max(4, slotLen - DONUT_GAP_PX);
    const startOffset = (prevPct / 100) * DONUT_CIRCUMFERENCE + DONUT_GAP_PX / 2;
    acc.push({
      ...seg,
      idx,
      drawnLen,
      startOffset,
      amount: Math.round((totalValue * seg.pct) / 100),
    });
    return acc;
  }, []);
}

const VAULT_ENTRANCE_CSS = `
@keyframes ea-vault-shell-in {
  0% { opacity: 0; transform: translate3d(0, 28px, 0) scale(0.96); }
  100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
}
@keyframes ea-vault-stage-in {
  0% { opacity: 0; transform: translate3d(0, 14px, 0) scale(0.985); }
  100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
}
@keyframes ea-vault-chip-in {
  0% { opacity: 0; transform: translate3d(0, 12px, 0) scale(0.94); }
  100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
}
@keyframes ea-vault-sheen-pass {
  0% { opacity: 0; transform: translate3d(-135%, 0, 0) skewX(-18deg); }
  25% { opacity: 0.7; }
  80% { opacity: 0.5; }
  100% { opacity: 0; transform: translate3d(245%, 0, 0) skewX(-18deg); }
}
@keyframes ea-vault-donut-sweep-kf {
  0% { stroke-dashoffset: ${DONUT_CIRCUMFERENCE.toFixed(2)}; }
  100% { stroke-dashoffset: 0; }
}
@keyframes ea-vault-traj-sweep-kf {
  0% { clip-path: inset(0 100% 0 0); opacity: 0.35; }
  100% { clip-path: inset(0 0 0 0); opacity: 1; }
}
@keyframes ea-vault-dot-settle-kf {
  0% { opacity: 0; transform: scale(0.4); }
  70% { opacity: 1; transform: scale(1.22); }
  100% { opacity: 1; transform: scale(1); }
}
html[data-motion="full"] .ea-vault-shell {
  animation: ea-vault-shell-in 680ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
html[data-motion="full"] .ea-vault-stage {
  animation: ea-vault-stage-in 520ms cubic-bezier(0.22, 1, 0.36, 1) var(--ea-vdelay, 90ms) both;
}
html[data-motion="full"] .ea-vault-chip {
  animation: ea-vault-chip-in 520ms cubic-bezier(0.22, 1, 0.36, 1) var(--ea-vdelay, 320ms) both;
}
html[data-motion="full"] .ea-vault-settle-sheen {
  animation: ea-vault-sheen-pass 820ms cubic-bezier(0.22, 1, 0.36, 1) 420ms both;
}
html[data-motion="full"] .ea-vault-donut-sweep {
  animation: ea-vault-donut-sweep-kf 880ms cubic-bezier(0.22, 1, 0.36, 1) 110ms both;
}
html[data-motion="full"] .ea-vault-traj-sweep {
  animation: ea-vault-traj-sweep-kf 920ms cubic-bezier(0.22, 1, 0.36, 1) 140ms both;
}
html[data-motion="full"] .ea-vault-dot-settle {
  animation: ea-vault-dot-settle-kf 420ms cubic-bezier(0.34, 1.56, 0.64, 1) 880ms both;
}
html[data-motion="reduced"] .ea-vault-settle-sheen,
html[data-motion="off"] .ea-vault-settle-sheen {
  opacity: 0 !important;
}
@media (prefers-reduced-motion: reduce) {
  .ea-vault-shell,
  .ea-vault-stage,
  .ea-vault-chip,
  .ea-vault-settle-sheen,
  .ea-vault-donut-sweep,
  .ea-vault-traj-sweep,
  .ea-vault-dot-settle {
    animation: none !important;
    clip-path: none !important;
    transform: none !important;
  }
  .ea-vault-settle-sheen {
    opacity: 0 !important;
  }
}
`;

export function InteractiveMockup() {
  const { enabled } = useMotionSafe();
  const uid = useId().replace(/:/g, "");
  const donutMaskId = `${uid}-donut-sweep`;
  const chipMotion = useTactileProps("chip");
  const { t } = useAppCore();
  const [range, setRange] = useState<MockRange>("1M");
  const [mockCurrency, setMockCurrency] = useState<"BDT" | "USD">("BDT");
  const [feedOffset, setFeedOffset] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hoveredSliceIdx, setHoveredSliceIdx] = useState<number | null>(null);

  const { scrollY } = useScroll();
  const scrollRotateX = useTransform(scrollY, [0, 360], [4, 0]);
  const scrollScale = useTransform(scrollY, [0, 420], [1, 0.97]);
  const scrollLiftY = useTransform(scrollY, [0, 460], [0, -20]);
  const chipDepthY = useTransform(scrollY, [0, 460], [0, -34]);

  const cursorTilt = useCursorTilt({ maxDeg: 4.5 });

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

  const donutSegments = computeDonutSegments(active.allocation, convertedValue);

  const hoveredSlice = hoveredSliceIdx !== null ? donutSegments[hoveredSliceIdx] ?? null : null;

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
      <style>{VAULT_ENTRANCE_CSS}</style>

      {/* Floating Glass Chip 1 (Parallax Layer 3) */}
      <motion.div
        aria-hidden="true"
        style={enabled ? { y: chipDepthY, ["--ea-vdelay" as string]: "310ms" } : undefined}
        className="ea-vault-chip hidden sm:block absolute -top-4 right-5 z-20 pointer-events-none"
      >
        <div className="flex items-center gap-2 ea-surface-elevated rounded-[var(--radius-pill)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ea-ink)] shadow-[var(--ea-elev-2)]">
          <span className="h-2 w-2 rounded-full bg-accent-emerald" />
          <span className="tabular-nums">{t("landing.heroChipRate")}</span>
        </div>
      </motion.div>

      {/* Floating Glass Chip 2 (Parallax Layer 3) */}
      <motion.div
        aria-hidden="true"
        style={enabled ? { y: chipDepthY, ["--ea-vdelay" as string]: "370ms" } : undefined}
        className="ea-vault-chip hidden sm:block absolute -bottom-3 left-5 z-20 pointer-events-none"
      >
        <div className="flex items-center gap-2 ea-surface-elevated rounded-[var(--radius-pill)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ea-emerald-text)] shadow-[var(--ea-elev-2)]">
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
        </div>
      </motion.div>

      <div className="ea-vault-shell">
        <motion.div
          style={cursorTilt.tiltStyle}
          {...cursorTilt.handlers}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => {
            setPaused(false);
            setHoveredSliceIdx(null);
            cursorTilt.handlers.onPointerLeave?.();
          }}
          className="relative overflow-hidden ea-surface-hero rounded-[var(--ea-radius-lg)] p-4 sm:p-5 space-y-3.5 shadow-[var(--ea-elev-4)]"
        >
          {/* Subtle top specular hairline */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 top-0 h-px rounded-full bg-gradient-to-r from-transparent via-[var(--ea-gold-border)] to-transparent"
          />
          {/* One-shot settle sheen pass */}
          <span
            aria-hidden="true"
            className="ea-vault-settle-sheen pointer-events-none absolute inset-y-0 left-0 z-20 w-1/3 opacity-0 bg-gradient-to-r from-transparent via-[var(--ea-gold-bright)]/22 dark:via-[var(--ea-gold)]/12 to-transparent"
          />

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
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-accent-emerald shadow-[0_0_8px_var(--color-accent-emerald)]" />
              <span className="ea-eyebrow text-[var(--ea-primary-text)]">
                EasyAssets · Private Vault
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
              <SegmentedControl<MockRange>
                layoutId="hero-mock-range"
                value={range}
                onChange={setRange}
                options={[
                  { value: "1D", label: "1D" },
                  { value: "1M", label: "1M" },
                  { value: "1Y", label: "1Y" },
                ]}
              />
            </div>
          </div>

          {/* 50% / 50% Split Consolidated Net Worth + Real-Time Asset Allocation Donut */}
          <div
            style={{ ["--ea-vdelay" as string]: "80ms" }}
            className="ea-vault-stage relative z-10 rounded-[var(--ea-radius-md)] border border-[var(--ea-border-strong)] bg-[var(--ea-surface)] p-4 shadow-[var(--ea-elev-1)]"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-center">
              {/* Left 50%: Counter, Subtitle, Trend Badge */}
              <div className="space-y-2.5 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--ea-radius-sm)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] text-[var(--ea-primary-text)]">
                    <AppIcon name="account_balance" size={16} className="!h-3.5 !w-3.5" />
                  </span>
                  <span className="ea-eyebrow text-[var(--ea-ink-muted)] truncate">
                    Consolidated Net Worth
                  </span>
                </div>

                <div>
                  <AnimatedCounter
                    value={convertedValue}
                    currency={mockCurrency}
                    decimals={0}
                    className="font-heading text-2xl sm:text-[1.65rem] font-bold tracking-[-0.025em] text-[var(--ea-ink)] tabular-nums block leading-tight"
                  />
                  <p className="mt-1 text-[11px] text-[var(--ea-ink-muted)] truncate">
                    {active.subtitle}
                  </p>
                </div>

                <div className="pt-0.5">
                  <Badge
                    tone="emerald"
                    icon={<AppIcon name="trending_up" size={16} className="!h-3.5 !w-3.5" />}
                  >
                    <span className="tabular-nums">
                      {active.delta} · Savings: {active.savingsRate}
                    </span>
                  </Badge>
                </div>
              </div>

              {/* Right 50%: Sleek Mini Donut + Interactive Micro-Legend */}
              <div className="flex items-center gap-3 sm:border-l sm:border-[var(--ea-divider)] sm:pl-4 min-w-0">
                <div className="relative h-[88px] w-[88px] shrink-0">
                  <svg
                    viewBox="0 0 100 100"
                    className="h-full w-full overflow-visible"
                    role="img"
                    aria-label="Real-time asset allocation donut chart"
                  >
                    <defs>
                      <mask id={donutMaskId}>
                        <circle
                          cx="50"
                          cy="50"
                          r={DONUT_RADIUS}
                          fill="none"
                          stroke="white"
                          strokeWidth="18"
                          transform="rotate(-90 50 50)"
                          strokeDasharray={`${DONUT_CIRCUMFERENCE.toFixed(2)} ${DONUT_CIRCUMFERENCE.toFixed(2)}`}
                          className="ea-vault-donut-sweep"
                        />
                      </mask>
                    </defs>

                    <circle
                      cx="50"
                      cy="50"
                      r={DONUT_RADIUS}
                      fill="none"
                      stroke="var(--ea-grid-line)"
                      strokeWidth="9"
                      opacity={0.55}
                    />

                    <g mask={`url(#${donutMaskId})`}>
                      {donutSegments.map((seg) => {
                        const isActive = hoveredSliceIdx === seg.idx;
                        const isDimmed = hoveredSliceIdx !== null && !isActive;
                        return (
                          <motion.circle
                            key={seg.key}
                            cx="50"
                            cy="50"
                            r={DONUT_RADIUS}
                            fill="none"
                            stroke={seg.color}
                            strokeLinecap="round"
                            transform="rotate(-90 50 50)"
                            initial={false}
                            animate={{
                              strokeDasharray: `${seg.drawnLen.toFixed(2)} ${DONUT_CIRCUMFERENCE.toFixed(2)}`,
                              strokeDashoffset: -seg.startOffset,
                              strokeWidth: isActive ? 11.5 : 9,
                              opacity: isDimmed ? 0.38 : 1,
                            }}
                            transition={
                              enabled
                                ? {
                                    strokeDasharray: {
                                      duration: MOTION.durations.chartMorph,
                                      ease: MOTION.easings.emphasized,
                                    },
                                    strokeDashoffset: {
                                      duration: MOTION.durations.chartMorph,
                                      ease: MOTION.easings.emphasized,
                                    },
                                    strokeWidth: SPRINGS.snappy,
                                    opacity: { duration: MOTION.durations.feedback },
                                  }
                                : INSTANT_TRANSITION
                            }
                            tabIndex={0}
                            role="button"
                            aria-label={`${seg.label}: ${seg.pct}%`}
                            onMouseEnter={() => setHoveredSliceIdx(seg.idx)}
                            onMouseLeave={() => setHoveredSliceIdx(null)}
                            onFocus={() => setHoveredSliceIdx(seg.idx)}
                            onBlur={() => setHoveredSliceIdx(null)}
                            onClick={() =>
                              setHoveredSliceIdx((curr) => (curr === seg.idx ? null : seg.idx))
                            }
                            className="cursor-pointer outline-none"
                          />
                        );
                      })}
                    </g>
                  </svg>

                  {/* Center dynamic micro-readout */}
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-1">
                    <AnimatePresence mode="popLayout" initial={false}>
                      {hoveredSlice ? (
                        <motion.div
                          key={hoveredSlice.key}
                          initial={enabled ? { opacity: 0, scale: 0.9 } : false}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={enabled ? { opacity: 0, scale: 0.9 } : { opacity: 0 }}
                          transition={enabled ? { duration: 0.12 } : INSTANT_TRANSITION}
                          className="leading-none"
                        >
                          <span className="block text-[12px] font-bold tabular-nums text-[var(--ea-ink)]">
                            {hoveredSlice.pct}%
                          </span>
                          <span className="mt-0.5 block text-[9px] font-semibold text-[var(--ea-ink-muted)] truncate max-w-[46px]">
                            {hoveredSlice.shortLabel}
                          </span>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="idle"
                          initial={enabled ? { opacity: 0, scale: 0.9 } : false}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={enabled ? { opacity: 0, scale: 0.9 } : { opacity: 0 }}
                          transition={enabled ? { duration: 0.12 } : INSTANT_TRANSITION}
                          className="leading-none"
                        >
                          <span className="block text-[11px] font-bold tabular-nums text-[var(--ea-ink)]">
                            100%
                          </span>
                          <span className="mt-0.5 block text-[8.5px] font-semibold uppercase tracking-wider text-[var(--ea-ink-muted)]">
                            Mix
                          </span>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Compact readable micro-legend + hover highlight detail */}
                <div className="flex-1 min-w-0 space-y-1">
                  {donutSegments.map((seg) => {
                    const isActive = hoveredSliceIdx === seg.idx;
                    return (
                      <button
                        key={seg.key}
                        type="button"
                        onMouseEnter={() => setHoveredSliceIdx(seg.idx)}
                        onMouseLeave={() => setHoveredSliceIdx(null)}
                        onFocus={() => setHoveredSliceIdx(seg.idx)}
                        onBlur={() => setHoveredSliceIdx(null)}
                        onClick={() =>
                          setHoveredSliceIdx((curr) => (curr === seg.idx ? null : seg.idx))
                        }
                        className={cn(
                          "ea-focus-outline flex w-full items-center justify-between gap-1.5 rounded-[var(--ea-radius-sm)] px-1.5 py-0.5 text-left text-[11px] transition-colors cursor-pointer",
                          isActive
                            ? "bg-[var(--ea-surface-2)] text-[var(--ea-ink)]"
                            : "text-[var(--ea-ink-secondary)] hover:bg-[var(--ea-surface-2)]/60"
                        )}
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: seg.color }}
                            aria-hidden="true"
                          />
                          <span className="truncate font-medium">
                            <span className="xl:hidden">{seg.shortLabel}</span>
                            <span className="hidden xl:inline">{seg.label}</span>
                          </span>
                        </span>
                        <span className="hidden shrink-0 font-semibold tabular-nums text-[var(--ea-ink)] xl:inline-flex">
                          {isActive ? (
                            <Money value={seg.amount} currency={mockCurrency} compact decimals={1} />
                          ) : (
                            `${seg.pct}%`
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Parallel-Drawn SVG Net Balance Trajectory */}
          <div
            style={{ ["--ea-vdelay" as string]: "160ms" }}
            className="ea-vault-stage relative z-10 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-3.5 space-y-2"
          >
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-[var(--ea-ink)]">Net Balance Trajectory</span>
              <span className="tabular-nums text-[var(--ea-ink-muted)]">
                Liquid reserve{" "}
                <Money value={Math.round(convertedValue * 0.25)} currency={mockCurrency} compact />
              </span>
            </div>
            <div className="relative h-[74px] w-full">
              <svg viewBox="0 0 320 74" className="h-full w-full overflow-visible" aria-hidden="true">
                <defs>
                  <linearGradient id="ea-hero-area-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--ea-gold)" stopOpacity="0.28" />
                    <stop offset="55%" stopColor="var(--color-accent-emerald)" stopOpacity="0.10" />
                    <stop offset="100%" stopColor="var(--color-accent-emerald)" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="ea-hero-stroke-grad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="var(--ea-primary-text)" />
                    <stop offset="55%" stopColor="var(--ea-gold)" />
                    <stop offset="100%" stopColor="var(--color-accent-emerald)" />
                  </linearGradient>
                </defs>
                <line x1="0" y1="24" x2="320" y2="24" stroke="var(--ea-grid-line)" strokeWidth="1" />
                <line x1="0" y1="48" x2="320" y2="48" stroke="var(--ea-grid-line)" strokeWidth="1" />

                <g className="ea-vault-traj-sweep">
                  <motion.path
                    d={active.areaPath}
                    fill="url(#ea-hero-area-grad)"
                    initial={false}
                    animate={{ d: active.areaPath }}
                    transition={
                      enabled
                        ? { duration: MOTION.durations.chartMorph, ease: MOTION.easings.emphasized }
                        : INSTANT_TRANSITION
                    }
                  />
                  <motion.path
                    d={active.curvePath}
                    fill="none"
                    stroke="url(#ea-hero-stroke-grad)"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    initial={false}
                    animate={{ d: active.curvePath }}
                    transition={
                      enabled
                        ? { duration: MOTION.durations.chartMorph, ease: MOTION.easings.emphasized }
                        : INSTANT_TRANSITION
                    }
                  />
                </g>

                {/* Soft glowing terminal dot */}
                <g className="ea-vault-dot-settle" style={{ transformOrigin: `314px ${active.endY}px` }}>
                  <motion.circle
                    cx={314}
                    cy={active.endY}
                    r={7.5}
                    fill="var(--color-accent-emerald)"
                    fillOpacity={0.22}
                    initial={false}
                    animate={{ cy: active.endY }}
                    transition={enabled ? SPRINGS.smooth : INSTANT_TRANSITION}
                  />
                  <motion.circle
                    cx={314}
                    cy={active.endY}
                    r={3.2}
                    fill="var(--color-accent-emerald)"
                    stroke="var(--ea-surface)"
                    strokeWidth="1.5"
                    initial={false}
                    animate={{ cy: active.endY }}
                    transition={enabled ? SPRINGS.smooth : INSTANT_TRANSITION}
                  />
                </g>
              </svg>
            </div>
          </div>

          {/* 3 Sliding Transaction Rows (pause on hover) */}
          <div
            style={{ ["--ea-vdelay" as string]: "240ms" }}
            className="ea-vault-stage relative z-10 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-3 space-y-1.5"
          >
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
      </div>
    </motion.div>
  );
}
