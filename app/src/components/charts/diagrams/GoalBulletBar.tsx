"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChartTooltipCard } from "@/components/charts/kit";
import { CHART_SPRING } from "@/lib/chart-motion";
import { formatCurrency } from "@/lib/currency";
import { INSTANT_TRANSITION, MOTION, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface GoalBulletBarProps {
  name: string;
  saved: number;
  target: number;
  expectedPacePct?: number | null;
  currency: string;
  staggerDelay?: number;
  className?: string;
}

/**
 * Goal progress Bullet Chart with 3 qualitative background range bands (0-50%, 50-85%, 85-100%),
 * animated spring measure fill bar, crisp target/pace marker, and interactive hover/focus tooltip.
 */
export function GoalBulletBar({
  name,
  saved,
  target,
  expectedPacePct,
  currency,
  staggerDelay = 0,
  className,
}: GoalBulletBarProps) {
  const { enabled } = useMotionSafe();
  const [active, setActive] = useState(false);
  const safeTarget = Math.max(1, target);
  const pct = Math.min(100, Math.max(0, (saved / safeTarget) * 100));
  const remaining = Math.max(0, target - saved);
  const paceClamped =
    typeof expectedPacePct === "number" && Number.isFinite(expectedPacePct)
      ? Math.min(98, Math.max(4, expectedPacePct))
      : null;

  const isFunded = saved >= safeTarget;
  const barColor = isFunded ? "bg-accent-emerald" : "bg-primary";

  return (
    <div
      className={cn(
        "relative space-y-1.5 rounded-[var(--ea-radius-sm)] cursor-pointer focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]",
        className
      )}
      tabIndex={0}
      role="meter"
      aria-label={`${name} goal bullet: ${formatCurrency(saved, currency)} saved of ${formatCurrency(target, currency)} target`}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      onMouseEnter={() => setActive(true)}
      onFocus={() => setActive(true)}
      onMouseLeave={() => setActive(false)}
      onBlur={() => setActive(false)}
    >
      <div className="relative h-4 w-full overflow-hidden rounded-[var(--ea-radius-sm)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]">
        {/* Qualitative 3-band milestone background */}
        <div
          style={{ width: "50%" }}
          className="absolute inset-y-0 left-0 bg-[var(--ea-surface)]/45"
          aria-hidden="true"
        />
        <div
          style={{ left: "50%", width: "35%" }}
          className="absolute inset-y-0 bg-primary/[0.06]"
          aria-hidden="true"
        />
        <div
          style={{ left: "85%", right: 0 }}
          className="absolute inset-y-0 bg-accent-emerald/[0.08]"
          aria-hidden="true"
        />

        {/* Animated progress measure bar */}
        <motion.div
          initial={enabled ? { scaleX: 0 } : false}
          whileInView={{ scaleX: Math.max(0.015, pct / 100) }}
          viewport={{ once: true }}
          transition={enabled ? { ...CHART_SPRING, delay: staggerDelay } : INSTANT_TRANSITION}
          style={{ transformOrigin: "left center" }}
          className={cn("absolute inset-y-1 left-0 w-full rounded-r-[3px]", barColor)}
        />

        {/* Target Milestone Marker at 100% */}
        <div
          style={{ right: "2px" }}
          className="absolute inset-y-0 w-[2px] bg-[var(--ea-ink)] opacity-70"
          aria-hidden="true"
        />

        {/* Optional Expected Timeline Pace Tick */}
        {paceClamped !== null ? (
          <div
            style={{ left: `${paceClamped}%` }}
            className="absolute top-0 bottom-0 w-[2px] -translate-x-1/2 bg-accent-amber"
            aria-hidden="true"
          />
        ) : null}
      </div>

      <div className="flex items-center justify-between text-[10px] font-semibold tabular-nums text-[var(--ea-ink-muted)]">
        <span>0</span>
        <span>50%</span>
        <span>Target {formatCurrency(target, currency, { compact: true })}</span>
      </div>

      <AnimatePresence>
        {active ? (
          <motion.div
            role="tooltip"
            initial={enabled ? { opacity: 0, y: 4, scale: 0.97 } : false}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={enabled ? { opacity: 0, y: 2, scale: 0.97 } : { opacity: 0 }}
            transition={
              enabled
                ? { duration: MOTION.durations.chartTooltip, ease: MOTION.easings.emphasized }
                : INSTANT_TRANSITION
            }
            className="pointer-events-none absolute left-0 bottom-full z-30 mb-2"
          >
            <ChartTooltipCard
              header={`${name} · ${Math.round(pct)}% funded`}
              rows={[
                {
                  key: "saved",
                  label: "Saved",
                  value: formatCurrency(saved, currency),
                  color: isFunded ? "var(--color-accent-emerald)" : "var(--color-primary)",
                },
                {
                  key: "target",
                  label: "Target",
                  value: formatCurrency(target, currency),
                  color: "var(--ea-ink-muted)",
                },
                {
                  key: "remaining",
                  label: isFunded ? "Status" : "Remaining",
                  value: isFunded ? "Target achieved" : formatCurrency(remaining, currency),
                  color: "var(--color-accent-emerald)",
                },
                ...(paceClamped !== null
                  ? [
                      {
                        key: "pace",
                        label: "Expected Pace",
                        value: `${Math.round(paceClamped)}%`,
                        color: "var(--color-accent-amber)",
                      },
                    ]
                  : []),
              ]}
            />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
