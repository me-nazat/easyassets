"use client";

import { useState, type MouseEvent } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { formatCurrency } from "@/lib/currency";
import { MOTION, resolveMotionVariant, riseIn } from "@/lib/motion";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Badge } from "@/components/ui/Badge";
import { MaterialIcon } from "@/components/ui/Icon";
import { SegmentedControl } from "@/components/ui/SegmentedControl";

const MOCK_VIEWS = {
  "1M": {
    netWorthBdt: 1942500,
    delta: "+6.8%",
    savingsRate: 38.4,
    coachTip: "Consolidating recurring software saves ৳3,400/mo toward your Dhaka reserve.",
    bars: [48, 62, 54, 78, 86, 94],
  },
  "6M": {
    netWorthBdt: 2184000,
    delta: "+16.2%",
    savingsRate: 41.2,
    coachTip: "At this surplus pace, your Emergency Goal finishes 4 months ahead of schedule.",
    bars: [38, 46, 59, 68, 82, 100],
  },
  "1Y": {
    netWorthBdt: 2648000,
    delta: "+29.5%",
    savingsRate: 44.0,
    coachTip: "Shifting ৳15,000/mo into index ETFs brings your Regular FIRE target 2.3 years closer.",
    bars: [30, 44, 56, 72, 88, 100],
  },
} as const;

export function InteractiveMockup() {
  const reduced = useReducedMotion();
  const [range, setRange] = useState<"1M" | "6M" | "1Y">("1M");
  const [mockCurrency, setMockCurrency] = useState<"BDT" | "USD">("BDT");

  const { scrollY } = useScroll();
  const rawScrollRotateX = useTransform(scrollY, [0, 320], [8, 0]);
  const rawScrollY = useTransform(scrollY, [0, 420], [0, -24]);
  const scrollRotateX = useSpring(rawScrollRotateX, MOTION.springs.parallax);
  const scrollLiftY = useSpring(rawScrollY, MOTION.springs.parallax);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, MOTION.springs.gentle);
  const sy = useSpring(my, MOTION.springs.gentle);
  const rotateX = useTransform(sy, [-0.5, 0.5], ["4deg", "-4deg"]);
  const rotateY = useTransform(sx, [-0.5, 0.5], ["-4deg", "4deg"]);

  const active = MOCK_VIEWS[range];
  const convertedValue =
    mockCurrency === "USD" ? Math.round(active.netWorthBdt / 121.5) : active.netWorthBdt;

  function onMove(e: MouseEvent<HTMLDivElement>) {
    if (reduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - rect.left) / rect.width - 0.5);
    my.set((e.clientY - rect.top) / rect.height - 0.5);
  }

  return (
    <motion.div
      style={
        reduced
          ? undefined
          : {
            y: scrollLiftY,
            rotateX: scrollRotateX,
            transformPerspective: 1100,
          }
      }
    >
      <motion.div
        variants={resolveMotionVariant(riseIn, reduced, "opacity")}
        initial="hidden"
        animate="visible"
        transition={{
          duration: MOTION.durations.hero,
          delay: reduced ? 0 : MOTION.stagger.chartsDelay,
          ease: MOTION.easings.emphasized,
        }}
        style={reduced ? undefined : { rotateX, rotateY, transformPerspective: 1100 }}
        onMouseMove={onMove}
        onMouseLeave={() => {
          mx.set(0);
          my.set(0);
        }}
        className="ea-surface-elevated rounded-[var(--ea-radius-lg)] p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-accent-emerald" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
              Live Ledger Snapshot
            </span>
          </div>
          <div className="flex items-center gap-2">
            <motion.button
              type="button"
              whileTap={reduced ? undefined : { scale: 0.96 }}
              transition={MOTION.springs.snappy}
              onClick={() => setMockCurrency((c) => (c === "BDT" ? "USD" : "BDT"))}
              className="h-9 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-2.5 text-xs font-semibold text-[var(--ea-ink)] cursor-pointer hover:border-[var(--ea-border-interactive)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] transition-colors tabular-nums"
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

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
              Consolidated Net Worth
            </p>
            <AnimatedCounter
              value={convertedValue}
              currency={mockCurrency}
              className="font-heading text-2xl font-bold text-[var(--ea-ink)] block mt-1.5"
            />
            <Badge tone="emerald" className="mt-2.5">
              {active.delta}
            </Badge>
          </div>

          <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
              Savings Rate
            </p>
            <p className="font-heading text-2xl font-bold tabular-nums text-[var(--ea-ink)] mt-1.5">
              {active.savingsRate}%
            </p>
            <p className="text-xs text-[var(--ea-ink-secondary)] mt-2.5 tabular-nums">
              Health Score: <strong className="text-[var(--ea-primary-text)]">88 / 100</strong>
            </p>
          </div>
        </div>

        <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[var(--ea-ink)]">Monthly Cash Velocity</span>
            <span className="tabular-nums text-[var(--ea-ink-muted)]">
              Reserve {formatCurrency(convertedValue * 0.24, mockCurrency, { compact: true })}
            </span>
          </div>
          <div className="grid grid-cols-6 gap-2 items-end h-20 pt-2">
            {active.bars.map((pct, i) => (
              <motion.div
                key={`${range}-${i}`}
                initial={reduced ? false : { scaleY: 0.25, opacity: 0.4 }}
                animate={{ scaleY: 1, opacity: 1 }}
                transition={
                  reduced
                    ? { duration: 0 }
                    : {
                      ...MOTION.springs.gentle,
                      delay: i * MOTION.stagger.cards,
                    }
                }
                style={{ height: `${pct}%`, transformOrigin: "bottom center" }}
                className="w-full rounded-[var(--ea-radius-sm)] bg-[linear-gradient(180deg,var(--color-accent-emerald),var(--color-primary))]"
              />
            ))}
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-[var(--ea-radius-md)] border border-primary/20 bg-primary/8 p-3.5">
          <MaterialIcon name="auto_awesome" size={20} className="text-[var(--ea-primary-text)] mt-0.5" />
          <p className="text-xs leading-relaxed text-[var(--ea-ink)]">{active.coachTip}</p>
        </div>
      </motion.div>
    </motion.div>
  );
}
