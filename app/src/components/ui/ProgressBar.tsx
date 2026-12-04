"use client";

import { motion } from "framer-motion";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useHydrated, useMotionSafe } from "@/lib/motion";
import { useInViewOnce } from "@/components/motion/useInViewOnce";
import { cn } from "@/lib/utils";

export interface ProgressBarProps {
  value: number;
  max?: number;
  tone?: "auto" | "primary" | "emerald" | "amber" | "rose";
  showLabel?: boolean;
  staggerDelay?: number;
  pulseNearLimit?: boolean;
  indeterminate?: boolean;
  loading?: boolean;
  disabled?: boolean;
  className?: string;
}

export function ProgressBar({
  value,
  max = 100,
  tone = "auto",
  showLabel = false,
  staggerDelay = 0,
  pulseNearLimit = false,
  indeterminate = false,
  loading = false,
  disabled = false,
  className,
}: ProgressBarProps) {
  const { enabled } = useMotionSafe();
  const { ref, inView } = useInViewOnce();
  const mounted = useHydrated();
  const isIndeterminate = indeterminate || loading;
  const ratio = max > 0 ? Math.min(Math.max(value / max, 0), 1) : 0;
  const pct = Math.round(ratio * 100);

  const resolvedTone =
    tone !== "auto"
      ? tone
      : ratio >= 1
        ? "rose"
        : ratio >= 0.75
          ? "amber"
          : "emerald";

  const barFill = {
    primary:
      "bg-[image:var(--ea-foil-gradient)] shadow-[inset_0_1px_0_rgba(255,252,236,0.55)]",
    emerald:
      "bg-[linear-gradient(90deg,var(--ea-gold),var(--color-accent-emerald))] shadow-[inset_0_1px_0_rgba(255,252,236,0.35)]",
    amber: "bg-accent-amber",
    rose: "bg-accent-rose",
  }[resolvedTone];

  const isWarning = !isIndeterminate && pulseNearLimit && ratio >= 0.75;
  const isOver = !isIndeterminate && pulseNearLimit && ratio >= 1;

  return (
    <div
      ref={ref}
      className={cn("space-y-1.5", disabled && "opacity-50 pointer-events-none", className)}
    >
      <div
        role="progressbar"
        aria-valuenow={isIndeterminate ? undefined : pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-busy={isIndeterminate || undefined}
        data-disabled={disabled ? "true" : undefined}
        className="relative h-2.5 w-full overflow-hidden rounded-[var(--radius-pill)] border border-[var(--ea-border)] bg-[var(--ea-surface-sunken)] shadow-[inset_0_1px_2px_rgba(0,0,0,0.08)]"
      >
        {isIndeterminate ? (
          mounted && enabled && inView ? (
            <motion.div
              initial={{ x: "-45%" }}
              animate={{ x: ["-45%", "165%"] }}
              transition={{
                duration: MOTION.durations.progressOver,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="h-full w-2/5 rounded-[var(--radius-pill)] bg-[image:var(--ea-foil-gradient)] shadow-[inset_0_1px_0_rgba(255,252,236,0.55)]"
            />
          ) : (
            <div className="mx-auto h-full w-2/5 rounded-[var(--radius-pill)] bg-[image:var(--ea-foil-gradient)] opacity-80" />
          )
        ) : (
          <motion.div
            initial={enabled ? { scaleX: 0 } : false}
            animate={{ scaleX: ratio }}
            transition={
              enabled
                ? { ...SPRINGS.smooth, delay: staggerDelay }
                : INSTANT_TRANSITION
            }
            style={{ transformOrigin: "left center" }}
            className={cn("h-full w-full rounded-[var(--radius-pill)]", barFill)}
          />
        )}
        {mounted && enabled && inView && isWarning ? (
          <motion.span
            aria-hidden="true"
            initial={{ opacity: 0.15 }}
            animate={{ opacity: isOver ? [0.15, 0.55, 0.15] : [0.1, 0.38, 0.1] }}
            transition={{
              duration: isOver ? MOTION.durations.progressOver : MOTION.durations.progressIdle,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            style={{ transform: `scaleX(${ratio})`, transformOrigin: "left center" }}
            className="pointer-events-none absolute inset-0 rounded-[var(--radius-pill)] bg-white/40"
          />
        ) : null}
      </div>
      {showLabel && !isIndeterminate ? (
        <div className="flex justify-end text-[11px] font-medium text-[var(--ea-ink-muted)] tabular-nums">
          {pct}%
        </div>
      ) : null}
    </div>
  );
}
