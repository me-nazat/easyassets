"use client";

import { useState, type MouseEvent } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { SparklesIcon } from "@heroicons/react/24/outline";
import { formatCurrency } from "@/lib/currency";
import { EA_EASE } from "@/lib/motion";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Badge } from "@/components/ui/Badge";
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

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 220, damping: 24 });
  const sy = useSpring(my, { stiffness: 220, damping: 24 });
  const rotateX = useTransform(sy, [-0.5, 0.5], ["7deg", "-7deg"]);
  const rotateY = useTransform(sx, [-0.5, 0.5], ["-7deg", "7deg"]);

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
      initial={reduced ? undefined : { opacity: 0, y: 24 }}
      animate={reduced ? undefined : { opacity: 1, y: 0 }}
      transition={{ duration: 0.58, delay: 0.15, ease: EA_EASE }}
      style={reduced ? undefined : { rotateX, rotateY, transformPerspective: 1100 }}
      onMouseMove={onMove}
      onMouseLeave={() => {
        mx.set(0);
        my.set(0);
      }}
      className="ea-surface-elevated rounded-3xl p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-accent-emerald" />
          <span className="text-xs font-semibold text-[var(--ea-ink-secondary)]">
            Live Portfolio Workspace
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMockCurrency((c) => (c === "BDT" ? "USD" : "BDT"))}
            className="rounded-lg border border-[var(--ea-border)] bg-[var(--ea-surface)] px-2.5 py-1 text-[11px] font-bold text-[var(--ea-ink)] cursor-pointer hover:border-primary/40"
          >
            {mockCurrency === "BDT" ? "৳ BDT" : "$ USD"}
          </button>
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

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-[var(--ea-border)] bg-[var(--ea-surface)] p-4">
          <p className="text-[11px] font-semibold text-[var(--ea-ink-muted)]">Net Worth</p>
          <AnimatedCounter
            value={convertedValue}
            currency={mockCurrency}
            className="font-heading text-2xl font-bold text-[var(--ea-ink)] block mt-1"
          />
          <Badge tone="emerald" className="mt-2">
            {active.delta}
          </Badge>
        </div>

        <div className="rounded-2xl border border-[var(--ea-border)] bg-[var(--ea-surface)] p-4">
          <p className="text-[11px] font-semibold text-[var(--ea-ink-muted)]">Savings Rate</p>
          <p className="font-heading text-2xl font-bold tabular-nums text-[var(--ea-ink)] mt-1">
            {active.savingsRate}%
          </p>
          <p className="text-[11px] text-[var(--ea-ink-secondary)] mt-2">
            Health Score: <strong className="text-primary">88 / 100</strong>
          </p>
        </div>
      </div>

      {/* Animated Bar Velocity Strip */}
      <div className="rounded-2xl border border-[var(--ea-border)] bg-[var(--ea-surface)] p-4 space-y-2.5">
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
              transition={{ duration: 0.42, delay: i * 0.04, ease: EA_EASE }}
              style={{ height: `${pct}%`, transformOrigin: "bottom center" }}
              className="w-full rounded-lg bg-gradient-to-t from-primary to-accent-emerald"
            />
          ))}
        </div>
      </div>

      {/* AI Coach Insight Strip */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-primary/25 bg-primary/8 p-3.5">
        <SparklesIcon className="h-4 w-4 shrink-0 text-primary mt-0.5" />
        <p className="text-xs leading-relaxed text-[var(--ea-ink)]">{active.coachTip}</p>
      </div>
    </motion.div>
  );
}
