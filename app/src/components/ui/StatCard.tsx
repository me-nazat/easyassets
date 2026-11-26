"use client";

import { useId, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { derive24PointSparkline } from "@/lib/diagram-data";
import { drawIn, INSTANT_TRANSITION, MOTION, resolveMotionVariant, riseIn } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { AnimatedCounter } from "./AnimatedCounter";
import { Badge, type BadgeTone } from "./Badge";
import { MaterialIcon } from "./Icon";

export interface StatCardProps {
  label: string;
  value: number;
  currency?: string;
  prefix?: string;
  suffix?: string;
  delta?: string;
  deltaTone?: BadgeTone;
  hint?: string;
  icon?: ReactNode;
  sparkline?: ReadonlyArray<number>;
  sparklineTone?: "primary" | "emerald" | "rose" | "amber";
  featured?: boolean;
  className?: string;
}

const SPARKLINE_COLORS: Record<NonNullable<StatCardProps["sparklineTone"]>, string> = {
  primary: "var(--color-primary)",
  emerald: "var(--color-accent-emerald)",
  rose: "var(--color-accent-rose)",
  amber: "var(--color-accent-amber)",
};

const ICON_TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-[var(--ea-surface-2)] text-[var(--ea-ink-secondary)] border-[var(--ea-border)]",
  primary: "bg-primary/10 text-[var(--ea-primary-text)] border-primary/20",
  emerald: "bg-accent-emerald/10 text-[var(--ea-emerald-text)] border-accent-emerald/20",
  amber: "bg-accent-amber/10 text-[var(--ea-amber-text)] border-accent-amber/25",
  rose: "bg-accent-rose/10 text-[var(--ea-rose-text)] border-accent-rose/20",
};

function MiniSparkline({
  values,
  tone = "primary",
  reduced = false,
}: {
  values: ReadonlyArray<number>;
  tone?: StatCardProps["sparklineTone"];
  reduced?: boolean | null;
}) {
  const gradientId = useId();
  const points24 = derive24PointSparkline(values);
  if (points24.length < 2) return null;

  const min = Math.min(...points24);
  const max = Math.max(...points24);
  const span = max - min || 1;
  const width = 96;
  const height = 24;

  const coords = points24.map((v, i) => {
    const x = (i / (points24.length - 1)) * (width - 4) + 2;
    const y = height - 3 - ((v - min) / span) * (height - 6);
    return { x, y };
  });

  const linePath = coords
    .map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(" ");
  const firstPt = coords[0];
  const lastPt = coords[coords.length - 1];
  const areaPath = `${linePath} L${lastPt.x.toFixed(1)},${height} L${firstPt.x.toFixed(1)},${height} Z`;

  const stroke = SPARKLINE_COLORS[tone];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-6 w-[96px] shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity={0.24} />
          <stop offset="92%" stopColor={stroke} stopOpacity={0} />
        </linearGradient>
      </defs>
      <motion.path
        d={areaPath}
        fill={`url(#${gradientId})`}
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={
          reduced
            ? INSTANT_TRANSITION
            : { duration: MOTION.durations.large, delay: MOTION.durations.small, ease: MOTION.easings.emphasized }
        }
      />
      <motion.path
        d={linePath}
        fill="none"
        stroke={stroke}
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
        variants={resolveMotionVariant(drawIn, reduced, "opacity")}
        initial={reduced ? false : "hidden"}
        animate="visible"
      />
      {!reduced ? (
        <motion.circle
          cx={lastPt.x}
          cy={lastPt.y}
          r={2.5}
          fill={stroke}
          initial={{ scale: 1, opacity: 0.7 }}
          animate={{ scale: [1, 2.4, 1], opacity: [0.7, 0, 0] }}
          transition={{ duration: MOTION.durations.sparkPulse, ease: MOTION.easings.standard }}
        />
      ) : null}
      <circle cx={lastPt.x} cy={lastPt.y} r={2.2} fill={stroke} />
    </svg>
  );
}

function deltaArrowName(delta: string, tone: BadgeTone): string {
  const trimmed = delta.trim();
  if (trimmed.startsWith("-") || tone === "rose") return "trending_down";
  if (trimmed.startsWith("+") || tone === "emerald") return "trending_up";
  return "arrow_forward";
}

export function StatCard({
  label,
  value,
  currency,
  prefix,
  suffix,
  delta,
  deltaTone = "emerald",
  hint,
  icon,
  sparkline,
  sparklineTone = "primary",
  featured = false,
  className,
}: StatCardProps) {
  const reduced = useReducedMotion();
  const iconChipTone =
    sparklineTone === "rose"
      ? "rose"
      : sparklineTone === "emerald"
        ? "emerald"
        : sparklineTone === "amber"
          ? "amber"
          : deltaTone;

  return (
    <motion.div
      variants={resolveMotionVariant(riseIn, reduced, "opacity")}
      className={cn(
        featured ? "ea-surface-elevated" : "ea-surface",
        "min-w-0 ea-interactive rounded-[var(--ea-radius-lg)] p-5 sm:p-6 flex flex-col justify-between gap-4",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)] leading-snug">
          {label}
        </span>
        {icon ? (
          <span
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] border",
              ICON_TONE_CLASSES[iconChipTone]
            )}
          >
            {icon}
          </span>
        ) : null}
      </div>

      <div className="space-y-1">
        <AnimatedCounter
          value={value}
          currency={currency}
          prefix={prefix}
          suffix={suffix}
          className={cn(
            "font-heading font-semibold tracking-[-0.025em] text-[var(--ea-ink)] tabular-nums block leading-tight",
            featured ? "text-[1.875rem] sm:text-[2.125rem]" : "text-[1.75rem] sm:text-[1.875rem]"
          )}
        />
        {hint ? (
          <p className="truncate text-xs text-[var(--ea-ink-muted)]">{hint}</p>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--ea-divider)]">
        {delta ? (
          <Badge tone={deltaTone}>
            <MaterialIcon name={deltaArrowName(delta, deltaTone)} size={20} className="!text-[14px] !w-3.5 !h-3.5" />
            <span>{delta}</span>
          </Badge>
        ) : (
          <span />
        )}
        {sparkline && sparkline.length >= 2 ? (
          <MiniSparkline values={sparkline} tone={sparklineTone} reduced={reduced} />
        ) : null}
      </div>
    </motion.div>
  );
}
