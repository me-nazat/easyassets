"use client";

/**
 * Principle 19 — Peak-end rule
 * Rule: "People judge the experience by its most intense moment and its ending, not by the average."
 */

import { useCallback, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { INSTANT_TRANSITION, SPRINGS } from "@/lib/motion";
import { PeakCheckSeal } from "@/components/ui/PeakSuccess";
import { cn } from "@/lib/utils";
import { usePrincipledMotion } from "./usePrincipledMotion";

export type PeakEndPhase = "idle" | "climax" | "resolved";

export function usePeakEnd() {
  const [phase, setPhase] = useState<PeakEndPhase>("idle");
  const timerRef = useRef<number | null>(null);

  const climax = useCallback((durationMs = 900) => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setPhase("climax");
    timerRef.current = window.setTimeout(() => {
      setPhase("resolved");
      timerRef.current = null;
    }, durationMs);
  }, []);

  const resolve = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setPhase("resolved");
  }, []);

  const reset = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setPhase("idle");
  }, []);

  return { phase, climax, resolve, reset };
}

export function PeakEnd({
  phase,
  title,
  subtitle,
  principle: principleKey = "peak-end-rule",
  frequencyActionId,
  className,
  children,
}: {
  phase: PeakEndPhase;
  title: string;
  subtitle?: string;
  principle?: "peak-end-rule";
  frequencyActionId?: string;
  className?: string;
  children?: ReactNode;
}) {
  const { active } = usePrincipledMotion(principleKey, frequencyActionId);
  if (phase === "idle") return null;

  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.div
        key={phase}
        data-principle={principleKey}
        role="status"
        aria-live="polite"
        initial={active ? { opacity: 0, scale: phase === "climax" ? 0.9 : 0.98, y: 6 } : false}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={active ? { opacity: 0, scale: 0.97, y: -4 } : undefined}
        transition={active ? SPRINGS.bouncy : INSTANT_TRANSITION}
        className={cn(
          "rounded-[var(--ea-radius-lg)] border p-4 flex items-center justify-between gap-3",
          phase === "climax"
            ? "border-accent-emerald/55 bg-accent-emerald/15 shadow-[var(--ea-elev-2)]"
            : "border-accent-emerald/30 bg-accent-emerald/8",
          className
        )}
      >
        <div className="flex items-center gap-3 min-w-0">
          <PeakCheckSeal size={phase === "climax" ? 36 : 28} tone="emerald" />
          <div className="min-w-0">
            <p className="font-heading text-sm font-semibold text-[var(--ea-ink)]">{title}</p>
            {subtitle ? (
              <p className="text-xs text-[var(--ea-ink-secondary)] mt-0.5">{subtitle}</p>
            ) : null}
          </div>
        </div>
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
