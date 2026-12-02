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
  className?: string;
}

export function ProgressBar({
  value,
  max = 100,
  tone = "auto",
  showLabel = false,
  staggerDelay = 0,
  pulseNearLimit = false,
  className,
}: ProgressBarProps) {
  const { enabled } = useMotionSafe();
  const { ref, inView } = useInViewOnce();
  const mounted = useHydrated();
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
    primary: "bg-[linear-gradient(90deg,var(--color-primary),var(--color-accent-emerald))]",
    emerald: "bg-[linear-gradient(90deg,var(--color-primary),var(--color-accent-emerald))]",
    amber: "bg-accent-amber",
    rose: "bg-accent-rose",
  }[resolvedTone];

  const isWarning = pulseNearLimit && ratio >= 0.75;
  const isOver = pulseNearLimit && ratio >= 1;

  return (
    <div ref={ref} className={cn("space-y-1.5", className)}>
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="relative h-2 w-full overflow-hidden rounded-[var(--radius-pill)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]"
      >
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
      {showLabel ? (
        <div className="flex justify-end text-[11px] font-medium text-[var(--ea-ink-muted)] tabular-nums">
          {pct}%
        </div>
      ) : null}
    </div>
  );
}
