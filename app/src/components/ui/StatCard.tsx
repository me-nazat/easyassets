"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { fadeUpVariants } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { AnimatedCounter } from "./AnimatedCounter";
import { Badge, type BadgeTone } from "./Badge";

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
  className?: string;
}

const SPARKLINE_COLORS: Record<NonNullable<StatCardProps["sparklineTone"]>, string> = {
  primary: "var(--color-primary)",
  emerald: "var(--color-accent-emerald)",
  rose: "var(--color-accent-rose)",
  amber: "var(--color-accent-amber)",
};

function MiniSparkline({
  values,
  tone = "primary",
}: {
  values: ReadonlyArray<number>;
  tone?: StatCardProps["sparklineTone"];
}) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const width = 84;
  const height = 26;
  const points = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * width;
      const y = height - 3 - ((v - min) / span) * (height - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const stroke = SPARKLINE_COLORS[tone];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-6 w-20 shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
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
  className,
}: StatCardProps) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      variants={reduced ? undefined : fadeUpVariants}
      className={cn(
        "ea-surface ea-interactive rounded-[var(--radius-card)] p-5 space-y-2.5",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold tracking-wide text-[var(--ea-ink-muted)]">
          {label}
        </span>
        {icon ? (
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
            {icon}
          </span>
        ) : null}
      </div>
      <div className="flex items-baseline justify-between gap-2">
        <AnimatedCounter
          value={value}
          currency={currency}
          prefix={prefix}
          suffix={suffix}
          className="font-heading text-2xl font-bold tracking-tight text-[var(--ea-ink)]"
        />
        {sparkline && sparkline.length >= 2 ? (
          <MiniSparkline values={sparkline} tone={sparklineTone} />
        ) : null}
      </div>
      <div className="flex items-center justify-between gap-2 pt-0.5">
        {hint ? (
          <p className="truncate text-xs text-[var(--ea-ink-secondary)]">{hint}</p>
        ) : (
          <span />
        )}
        {delta ? <Badge tone={deltaTone}>{delta}</Badge> : null}
      </div>
    </motion.div>
  );
}
