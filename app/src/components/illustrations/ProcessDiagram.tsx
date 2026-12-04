"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { CHART_EASE, CHART_SPRING } from "@/lib/chart-motion";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface ProcessStepItem {
  id: string;
  step: string;
  title: string;
  description: string;
  metricLabel?: string;
}

/**
 * Multi-step connected process diagram with numbered geometric nodes
 * and a drawn horizontal connecting spine whose progress draws dynamically.
 */
export function ProcessDiagram({
  steps,
  activeStepIndex,
  onSelectStep,
  className,
}: {
  steps: ReadonlyArray<ProcessStepItem>;
  activeStepIndex?: number;
  onSelectStep?: (idx: number) => void;
  className?: string;
}) {
  const { enabled } = useMotionSafe();
  const [internalActive, setInternalActive] = useState(steps.length - 1);
  const resolvedActive = activeStepIndex ?? internalActive;
  const count = Math.max(1, steps.length);
  const progressFrac = count > 1 ? Math.min(1, Math.max(0.08, resolvedActive / (count - 1))) : 1;

  return (
    <div className={cn("relative", className)}>
      {/* Desktop horizontal connecting spine drawn from node 1 -> node N */}
      <div className="pointer-events-none hidden lg:block px-16 mb-4">
        <svg viewBox="0 0 800 28" className="h-7 w-full overflow-visible" aria-hidden="true">
          <line
            x1="12"
            y1="14"
            x2="788"
            y2="14"
            stroke="var(--ea-border-strong)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <motion.line
            x1="12"
            y1="14"
            x2="788"
            y2="14"
            stroke="var(--ea-gold)"
            strokeWidth="2.2"
            strokeLinecap="round"
            initial={enabled ? { pathLength: 0 } : false}
            whileInView={{ pathLength: progressFrac }}
            viewport={{ once: true, amount: 0.25 }}
            transition={
              enabled
                ? { duration: MOTION.durations.processDraw, ease: CHART_EASE }
                : INSTANT_TRANSITION
            }
          />
          {steps.map((s, idx) => {
            const x = count === 1 ? 400 : 12 + (idx / (count - 1)) * 776;
            const isActive = idx <= resolvedActive;
            return (
              <g key={s.id}>
                <circle
                  cx={x}
                  cy="14"
                  r={isActive ? 7.5 : 5}
                  fill={isActive ? "var(--ea-gold)" : "var(--ea-surface-2)"}
                  stroke="var(--ea-surface)"
                  strokeWidth="2"
                />
                {idx === resolvedActive && enabled ? (
                  <motion.circle
                    cx={x}
                    cy="14"
                    r="11"
                    fill="none"
                    stroke="var(--color-accent-emerald)"
                    strokeWidth="1.5"
                    initial={{ scale: 0.7, opacity: 0.75 }}
                    animate={{ scale: [0.95, 1.3, 0.95], opacity: [0.75, 0.2, 0.75] }}
                    transition={{ duration: MOTION.durations.orbitPulse, repeat: 1, ease: "easeInOut" }}
                  />
                ) : null}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Connected node cards with scroll-triggered pop-up entrance */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {steps.map((item, idx) => {
          const reached = idx <= resolvedActive;
          const isCurrent = idx === resolvedActive;
          return (
            <motion.button
              key={item.id}
              type="button"
              onClick={() => {
                setInternalActive(idx);
                onSelectStep?.(idx);
              }}
              initial={enabled ? { opacity: 0, y: 24, scale: 0.96 } : false}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.25 }}
              whileHover={enabled ? { y: -2, transition: CHART_SPRING } : undefined}
              whileTap={enabled ? { scale: 0.985, transition: CHART_SPRING } : undefined}
              transition={
                enabled
                  ? { ...SPRINGS.smooth, delay: idx * MOTION.stagger.cards }
                  : INSTANT_TRANSITION
              }
              className={cn(
                "ea-focus-outline ea-liquid-sheen text-left rounded-[var(--ea-radius-lg)] p-5 sm:p-6 transition-colors duration-[var(--duration-hover)] cursor-pointer",
                isCurrent
                  ? "ea-surface-elevated border border-[var(--ea-border-interactive)]"
                  : "ea-surface ea-interactive hover:border-[var(--ea-border-interactive)]"
              )}
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <span
                  className={cn(
                    "inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] font-heading text-xs font-bold tabular-nums border",
                    reached
                      ? "bg-[var(--ea-surface-2)] border-[var(--ea-border-strong)] text-[var(--ea-ink)]"
                      : "bg-[var(--ea-surface-2)] border-[var(--ea-border)] text-[var(--ea-ink-muted)]"
                  )}
                >
                  {item.step}
                </span>
                {item.metricLabel ? (
                  <span className="rounded-[var(--radius-pill)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--ea-emerald-text)] tabular-nums">
                    {item.metricLabel}
                  </span>
                ) : null}
              </div>
              <h3 className="font-heading text-base font-semibold text-[var(--ea-ink)]">
                {item.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ea-ink-secondary)]">
                {item.description}
              </p>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
