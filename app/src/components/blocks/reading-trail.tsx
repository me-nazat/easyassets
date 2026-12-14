"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { INSTANT_TRANSITION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface TrailStep {
  id: string;
  label: string;
  anchorHref?: string;
}

export interface ReadingTrailBlockProps {
  steps?: ReadonlyArray<TrailStep>;
  activeStepId?: string;
  progressPct?: number;
  className?: string;
  onSelectStep?: (id: string) => void;
}

const DEFAULT_STEPS: TrailStep[] = [
  { id: "capture", label: "1. Capture", anchorHref: "#how-it-works" },
  { id: "categorise", label: "2. Categorise", anchorHref: "#capabilities" },
  { id: "budget", label: "3. Cap & Track", anchorHref: "#interactive-tour" },
  { id: "forecast", label: "4. Compound", anchorHref: "#faq" },
];

export function ReadingTrailBlock({
  steps = DEFAULT_STEPS,
  activeStepId,
  progressPct,
  className,
  onSelectStep,
}: ReadingTrailBlockProps) {
  const { enabled } = useMotionSafe();
  const [internalId, setInternalId] = useState(steps[0]?.id ?? "");
  const currentId = activeStepId ?? internalId;
  const currentIdx = Math.max(
    0,
    steps.findIndex((s) => s.id === currentId)
  );
  const computedPct =
    typeof progressPct === "number"
      ? Math.min(100, Math.max(0, progressPct))
      : steps.length > 1
        ? Math.round(((currentIdx + 1) / steps.length) * 100)
        : 100;

  return (
    <nav
      aria-label="Reading progress trail"
      className={cn(
        "rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] p-3 space-y-2.5",
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {steps.map((step) => {
            const isCurrent = step.id === currentId;
            return (
              <motion.a
                key={step.id}
                href={step.anchorHref ?? `#${step.id}`}
                onClick={(e) => {
                  if (!step.anchorHref) e.preventDefault();
                  setInternalId(step.id);
                  onSelectStep?.(step.id);
                }}
                whileHover={enabled ? { y: -1 } : undefined}
                whileTap={enabled ? { scale: 0.97 } : undefined}
                transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                aria-current={isCurrent ? "step" : undefined}
                className={cn(
                  "ea-focus-outline rounded-[var(--radius-pill)] px-3 py-1 text-xs font-semibold transition-colors",
                  isCurrent
                    ? "bg-[var(--ea-gold)] text-[var(--ea-accent-ink)]"
                    : "text-[var(--ea-ink-secondary)] hover:bg-[var(--ea-surface-hover)] hover:text-[var(--ea-ink)]"
                )}
              >
                {step.label}
              </motion.a>
            );
          })}
        </div>
        <span className="font-mono text-[length:var(--text-caption)] font-semibold text-[var(--ea-ink-muted)]">
          {computedPct}%
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--ea-surface)]">
        <motion.div
          animate={{ width: `${computedPct}%` }}
          transition={enabled ? SPRINGS.smooth : INSTANT_TRANSITION}
          className="h-full rounded-full bg-primary"
        />
      </div>
    </nav>
  );
}
