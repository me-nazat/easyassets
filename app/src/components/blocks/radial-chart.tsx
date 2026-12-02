"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ChartFrame, useChartTheme } from "@/components/charts/kit";
import { INSTANT_TRANSITION, SPRINGS, useMotionSafe } from "@/lib/motion";

export interface RadialRingItem {
  id: string;
  label: string;
  pct: number;
  amountLabel: string;
}

export interface RadialChartBlockProps {
  title?: string;
  subtitle?: string;
  rings?: ReadonlyArray<RadialRingItem>;
  loading?: boolean;
  error?: string;
  className?: string;
}

const DEFAULT_RINGS: RadialRingItem[] = [
  { id: "save", label: "Emergency Buffer", pct: 84, amountLabel: "৳4,20,000" },
  { id: "invest", label: "Treasury DPS", pct: 68, amountLabel: "৳2,72,000" },
  { id: "tour", label: "Sylhet Pool", pct: 92, amountLabel: "৳36,800" },
];

export function RadialChartBlock({
  title = "Savings Bucket Coverage",
  subtitle = "Completion rings across active reserves",
  rings = DEFAULT_RINGS,
  loading = false,
  error,
  className,
}: RadialChartBlockProps) {
  const { enabled } = useMotionSafe();
  const theme = useChartTheme();
  const [activeId, setActiveId] = useState<string | null>(null);

  const valid = rings.length > 0;
  const cx = 84;
  const cy = 84;

  return (
    <ChartFrame
      title={title}
      subtitle={subtitle}
      size="sm"
      loading={loading}
      error={error}
      isEmpty={!valid}
      ariaLabel={title}
      className={className}
    >
      <div className="flex flex-col sm:flex-row items-center gap-5 h-full justify-between">
        <svg viewBox="0 0 168 168" className="h-40 w-40 shrink-0" role="img" aria-label={title}>
          {rings.slice(0, 4).map((ring, idx) => {
            const radius = 66 - idx * 14;
            const circ = 2 * Math.PI * radius;
            const pct = Math.min(100, Math.max(0, ring.pct));
            const dashOffset = circ * (1 - pct / 100);
            const color = theme.series[idx % theme.series.length] ?? theme.primary;
            const isDim = activeId !== null && activeId !== ring.id;

            return (
              <g key={ring.id} style={{ opacity: isDim ? 0.35 : 1 }}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={radius}
                  fill="none"
                  stroke={theme.gridLine}
                  strokeWidth={8}
                />
                <motion.circle
                  cx={cx}
                  cy={cy}
                  r={radius}
                  fill="none"
                  stroke={color}
                  strokeWidth={8}
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  initial={enabled ? { strokeDashoffset: circ } : false}
                  animate={{ strokeDashoffset: dashOffset }}
                  transition={enabled ? SPRINGS.smooth : INSTANT_TRANSITION}
                  transform={`rotate(-90 ${cx} ${cy})`}
                />
              </g>
            );
          })}
        </svg>

        <div className="flex-1 w-full space-y-2">
          {rings.slice(0, 4).map((ring, idx) => {
            const color = theme.series[idx % theme.series.length] ?? theme.primary;
            return (
              <button
                key={ring.id}
                type="button"
                aria-pressed={activeId === ring.id}
                onClick={() => setActiveId((cur) => (cur === ring.id ? null : ring.id))}
                onMouseEnter={() => setActiveId(ring.id)}
                onMouseLeave={() => setActiveId(null)}
                onFocus={() => setActiveId(ring.id)}
                onBlur={() => setActiveId(null)}
                className="ea-focus-outline flex w-full items-center justify-between gap-2 rounded-[var(--ea-radius-sm)] px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-[var(--ea-surface-hover)] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 font-medium text-[var(--ea-ink)]">
                  <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                  {ring.label}
                </span>
                <span className="font-mono font-semibold text-[var(--ea-ink-secondary)]">
                  {ring.pct}% · {ring.amountLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </ChartFrame>
  );
}
