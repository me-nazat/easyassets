"use client";

import { motion } from "framer-motion";
import { ChartFrame, useChartTheme } from "@/components/charts/kit";
import { INSTANT_TRANSITION, SPRINGS, useMotionSafe } from "@/lib/motion";

export interface ChartRadialTextBlockProps {
  title?: string;
  subtitle?: string;
  percent?: number;
  centerValue?: string;
  centerLabel?: string;
  tone?: "primary" | "emerald" | "amber";
  loading?: boolean;
  error?: string;
  className?: string;
}

export function ChartRadialTextBlock({
  title = "Savings Goal Readiness",
  subtitle = "Funded share of Dhaka Emergency Vault",
  percent = 77,
  centerValue = "৳3.85L",
  centerLabel = "of ৳5.0L target",
  tone = "emerald",
  loading = false,
  error,
  className,
}: ChartRadialTextBlockProps) {
  const { enabled } = useMotionSafe();
  const theme = useChartTheme();
  const clamped = Math.min(100, Math.max(0, percent));

  const radius = 64;
  const circ = 2 * Math.PI * radius;
  const dashOffset = circ * (1 - clamped / 100);
  const strokeColor =
    tone === "emerald"
      ? theme.emerald
      : tone === "amber"
        ? theme.amber
        : theme.primary;

  return (
    <ChartFrame
      title={title}
      subtitle={subtitle}
      size="sm"
      loading={loading}
      error={error}
      isEmpty={false}
      ariaLabel={title}
      className={className}
    >
      <div className="flex h-full items-center justify-center py-1">
        <div className="relative inline-flex items-center justify-center">
          <svg viewBox="0 0 160 160" className="h-40 w-40" role="img" aria-label={`${title}: ${clamped}%`}>
            <circle
              cx={80}
              cy={80}
              r={radius}
              fill="none"
              stroke={theme.gridLine}
              strokeWidth={12}
            />
            <motion.circle
              cx={80}
              cy={80}
              r={radius}
              fill="none"
              stroke={strokeColor}
              strokeWidth={12}
              strokeLinecap="round"
              strokeDasharray={circ}
              initial={enabled ? { strokeDashoffset: circ } : false}
              animate={{ strokeDashoffset: dashOffset }}
              transition={enabled ? SPRINGS.smooth : INSTANT_TRANSITION}
              transform="rotate(-90 80 80)"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
            <span className="font-heading text-2xl font-bold text-[var(--ea-ink)] tabular-nums">
              {centerValue}
            </span>
            <span className="text-[length:var(--text-caption)] font-medium text-[var(--ea-ink-muted)]">
              {centerLabel}
            </span>
          </div>
        </div>
      </div>
    </ChartFrame>
  );
}
