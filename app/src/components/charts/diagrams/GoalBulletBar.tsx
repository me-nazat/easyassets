"use client";

import { motion } from "framer-motion";
import { CHART_SPRING } from "@/lib/chart-motion";
import { formatCurrency } from "@/lib/currency";
import { INSTANT_TRANSITION, useMotionSafe } from "@/lib/motion";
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
 * animated spring measure fill bar, and crisp target/pace marker.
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
  const safeTarget = Math.max(1, target);
  const pct = Math.min(100, Math.max(0, (saved / safeTarget) * 100));
  const paceClamped =
    typeof expectedPacePct === "number" && Number.isFinite(expectedPacePct)
      ? Math.min(98, Math.max(4, expectedPacePct))
      : null;

  const isFunded = saved >= safeTarget;
  const barColor = isFunded ? "bg-accent-emerald" : "bg-primary";

  return (
    <div
      className={cn("space-y-1.5", className)}
      role="meter"
      aria-label={`${name} goal bullet: ${formatCurrency(saved, currency)} saved of ${formatCurrency(target, currency)} target`}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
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
          title={`Target: ${formatCurrency(target, currency)}`}
          className="absolute inset-y-0 w-[2px] bg-[var(--ea-ink)] opacity-65"
          aria-hidden="true"
        />

        {/* Optional Expected Timeline Pace Tick */}
        {paceClamped !== null ? (
          <div
            style={{ left: `${paceClamped}%` }}
            title={`Expected pace: ${Math.round(paceClamped)}%`}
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
    </div>
  );
}
