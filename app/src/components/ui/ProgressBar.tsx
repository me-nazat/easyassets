"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { INSTANT_TRANSITION, MOTION } from "@/lib/motion";

export interface ProgressBarProps {
  value: number;
  max?: number;
  tone?: "auto" | "primary" | "emerald" | "amber" | "rose";
  showLabel?: boolean;
  className?: string;
}

export function ProgressBar({
  value,
  max = 100,
  tone = "auto",
  showLabel = false,
  className,
}: ProgressBarProps) {
  const reduced = useReducedMotion();
  const ratio = max > 0 ? Math.min(Math.max(value / max, 0), 1) : 0;
  const pct = Math.round(ratio * 100);

  const resolvedTone =
    tone !== "auto"
      ? tone
      : ratio >= 1
        ? "rose"
        : ratio >= 0.85
          ? "amber"
          : "emerald";

  const barFill = {
    primary: "bg-[linear-gradient(90deg,var(--color-primary),var(--color-accent-emerald))]",
    emerald: "bg-[linear-gradient(90deg,var(--color-primary),var(--color-accent-emerald))]",
    amber: "bg-accent-amber",
    rose: "bg-accent-rose",
  }[resolvedTone];

  return (
    <div className={cn("space-y-1.5", className)}>
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 w-full overflow-hidden rounded-[var(--radius-pill)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]"
      >
        <motion.div
          initial={reduced ? false : { scaleX: 0 }}
          animate={{ scaleX: ratio }}
          transition={
            reduced
              ? INSTANT_TRANSITION
              : { duration: MOTION.durations.large, ease: MOTION.easings.emphasized }
          }
          style={{ transformOrigin: "left center" }}
          className={cn("h-full w-full rounded-[var(--radius-pill)]", barFill)}
        />
      </div>
      {showLabel ? (
        <div className="flex justify-end text-[11px] font-medium text-[var(--ea-ink-muted)] tabular-nums">
          {pct}%
        </div>
      ) : null}
    </div>
  );
}
