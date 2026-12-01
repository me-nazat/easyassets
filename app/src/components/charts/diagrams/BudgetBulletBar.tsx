"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChartTooltipCard } from "@/components/charts/kit";
import { formatCurrency } from "@/lib/currency";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useHydrated, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface BudgetBulletBarProps {
  category: string;
  spent: number;
  limit: number;
  projected?: number;
  daysRemaining?: number;
  showTooltip?: boolean;
  currency: string;
  compact?: boolean;
  staggerDelay?: number;
  pulseNearLimit?: boolean;
  className?: string;
}

/**
 * Budget vs Actual horizontal bullet diagram:
 * - Qualitative range bands (calm 0..75%, watch 75..100%, overrun rose zone >100%)
 * - Crisp vertical Limit Target Tick + optional Projected Pace Diamond
 * - Keyboard-focusable interactive hover/focus tooltip with exact Spent, Limit, Remaining/Overrun
 */
export function BudgetBulletBar({
  category,
  spent,
  limit,
  projected,
  daysRemaining,
  showTooltip = true,
  currency,
  compact = false,
  staggerDelay = 0,
  pulseNearLimit = false,
  className,
}: BudgetBulletBarProps) {
  const { enabled } = useMotionSafe();
  const mounted = useHydrated();
  const [active, setActive] = useState(false);
  const safeLimit = Math.max(1, limit);
  const ratio = spent / safeLimit;
  const maxAxis = Math.max(safeLimit * 1.15, spent * 1.08, projected ?? 0);

  const limitPosPct = Math.min(96, Math.max(12, (safeLimit / maxAxis) * 100));
  const spentWidthPct = Math.min(100, Math.max(0, (spent / maxAxis) * 100));
  const projPosPct =
    typeof projected === "number" && projected > 0
      ? Math.min(98, Math.max(2, (projected / maxAxis) * 100))
      : null;

  const isOver = spent >= limit;
  const isWarn = !isOver && ratio >= 0.75;
  const remaining = limit - spent;
  const barToneClass = isOver
    ? "bg-accent-rose"
    : isWarn
      ? "bg-accent-amber"
      : "bg-accent-emerald";

  return (
    <div
      className={cn(
        "relative space-y-1 rounded-[var(--ea-radius-sm)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]",
        showTooltip && "cursor-pointer",
        className
      )}
      tabIndex={showTooltip ? 0 : undefined}
      role="meter"
      aria-label={`${category} budget bullet: ${formatCurrency(spent, currency)} spent of ${formatCurrency(limit, currency)} limit`}
      aria-valuenow={Math.round(ratio * 100)}
      aria-valuemin={0}
      aria-valuemax={150}
      onMouseEnter={showTooltip ? () => setActive(true) : undefined}
      onFocus={showTooltip ? () => setActive(true) : undefined}
      onMouseLeave={showTooltip ? () => setActive(false) : undefined}
      onBlur={showTooltip ? () => setActive(false) : undefined}
    >
      <div
        className={cn(
          "relative w-full overflow-hidden rounded-[var(--ea-radius-sm)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]",
          compact ? "h-2.5" : "h-3.5"
        )}
      >
        {/* Qualitative background zones: target limit band vs over-limit rose zone */}
        <div
          style={{ width: `${limitPosPct}%` }}
          className="absolute inset-y-0 left-0 bg-[var(--ea-surface)]/45"
          aria-hidden="true"
        />
        <div
          style={{ left: `${limitPosPct}%`, right: 0 }}
          className="absolute inset-y-0 bg-accent-rose/18"
          aria-hidden="true"
        />

        {/* Animated actual spent fill */}
        <motion.div
          initial={enabled ? { scaleX: 0 } : false}
          whileInView={{ scaleX: spentWidthPct / 100 }}
          viewport={{ once: true }}
          transition={
            enabled
              ? { ...SPRINGS.smooth, delay: staggerDelay }
              : INSTANT_TRANSITION
          }
          style={{ transformOrigin: "left center" }}
          className={cn("absolute inset-y-0.5 left-0 w-full rounded-r-[3px]", barToneClass)}
        />

        {/* Subtle GPU opacity pulse for >75% amber / >=100% rose thresholds */}
        {mounted && enabled && pulseNearLimit && (isOver || isWarn) ? (
          <motion.span
            aria-hidden="true"
            initial={{ opacity: 0.1 }}
            animate={{ opacity: isOver ? [0.15, 0.55, 0.15] : [0.08, 0.35, 0.08] }}
            transition={{
              duration: isOver ? MOTION.durations.progressOver : MOTION.durations.progressIdle,
              repeat: Infinity,
              ease: MOTION.easings.standard,
            }}
            style={{ transform: `scaleX(${spentWidthPct / 100})`, transformOrigin: "left center" }}
            className="pointer-events-none absolute inset-y-0.5 left-0 w-full rounded-r-[3px] bg-white/35"
          />
        ) : null}

        {/* Crisp Target Limit Tick */}
        <div
          style={{ left: `${limitPosPct}%` }}
          className="absolute inset-y-0 w-[2px] -translate-x-1/2 bg-[var(--ea-ink)] opacity-80"
          aria-hidden="true"
        />

        {/* Projected End-of-Month Marker */}
        {projPosPct !== null ? (
          <div
            style={{ left: `${projPosPct}%` }}
            className="absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-[var(--ea-surface)] bg-primary"
            aria-hidden="true"
          />
        ) : null}
      </div>

      <AnimatePresence>
        {showTooltip && active ? (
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
              header={`${category} · ${Math.round(ratio * 100)}% used`}
              rows={[
                {
                  key: "spent",
                  label: "Spent",
                  value: formatCurrency(spent, currency),
                  color: isOver ? "var(--color-accent-rose)" : "var(--color-primary)",
                },
                {
                  key: "limit",
                  label: "Limit",
                  value: formatCurrency(limit, currency),
                  color: "var(--ea-ink-muted)",
                },
                {
                  key: "delta",
                  label: remaining >= 0 ? "Remaining" : "Overrun",
                  value: `${remaining >= 0 ? "" : "+"}${formatCurrency(Math.abs(remaining), currency)}`,
                  color: remaining >= 0 ? "var(--color-accent-emerald)" : "var(--color-accent-rose)",
                },
                ...(typeof projected === "number" && projected > 0
                  ? [
                      {
                        key: "proj",
                        label: "Projected",
                        value: formatCurrency(projected, currency),
                        color: projected > limit ? "var(--color-accent-rose)" : "var(--color-accent-emerald)",
                      },
                    ]
                  : []),
              ]}
              footerNote={
                typeof daysRemaining === "number"
                  ? `${daysRemaining} days left in cycle`
                  : remaining < 0
                    ? "Exceeded configured category cap"
                    : "Within monthly guardrail"
              }
            />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
