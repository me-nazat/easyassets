"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Animated SVG checkmark seal with smooth path-draw and radial emerald halo
 * embodying the Peak-End Rule ("End on a win").
 */
export function PeakCheckSeal({
  show = true,
  size = 44,
  tone = "emerald",
  className,
}: {
  show?: boolean;
  size?: number;
  tone?: "emerald" | "primary";
  className?: string;
}) {
  const { enabled } = useMotionSafe();
  if (!show) return null;
  const strokeVar = tone === "primary" ? "var(--color-primary)" : "var(--color-accent-emerald)";
  const ringBg = tone === "primary" ? "bg-primary/14 border-primary/35" : "bg-accent-emerald/14 border-accent-emerald/35";

  return (
    <motion.div
      initial={enabled ? { scale: 0.65, opacity: 0 } : false}
      animate={{ scale: 1, opacity: 1 }}
      transition={enabled ? SPRINGS.bouncy : INSTANT_TRANSITION}
      style={{ width: size, height: size }}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full border",
        ringBg,
        className
      )}
    >
      {enabled ? (
        <motion.span
          aria-hidden="true"
          initial={{ scale: 0.75, opacity: 0.7 }}
          animate={{ scale: 1.45, opacity: 0 }}
          transition={{ duration: MOTION.durations.tintFade, ease: MOTION.easings.smoothOut }}
          className={cn(
            "pointer-events-none absolute inset-0 rounded-full border",
            tone === "primary" ? "border-primary/50" : "border-accent-emerald/55"
          )}
        />
      ) : null}
      <svg
        viewBox="0 0 28 28"
        fill="none"
        className="h-[58%] w-[58%]"
        aria-hidden="true"
      >
        <motion.path
          d="M6.5 14.5L11.5 19.5L21.5 9.5"
          stroke={strokeVar}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={enabled ? { pathLength: 0, opacity: 0 } : false}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={
            enabled
              ? {
                  pathLength: { duration: MOTION.durations.large, ease: MOTION.easings.smoothOut },
                  opacity: { duration: MOTION.durations.feedback },
                }
              : INSTANT_TRANSITION
          }
        />
      </svg>
    </motion.div>
  );
}

/**
 * Celebratory Peak-End completion surface shown when a user completes a workflow
 * (creating a vault, logging an entry, importing CSVs, enabling 2FA, settling bills).
 */
export function PeakCompletionBanner({
  show = true,
  title,
  subtitle,
  badge,
  action,
  tone = "emerald",
  compact = false,
  className,
}: {
  show?: boolean;
  title: string;
  subtitle?: ReactNode;
  badge?: string;
  action?: ReactNode;
  tone?: "emerald" | "primary";
  compact?: boolean;
  className?: string;
}) {
  const { enabled } = useMotionSafe();
  const [pulseDone, setPulseDone] = useState(false);

  useEffect(() => {
    if (!show) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPulseDone(false);
      return;
    }
    const id = window.setTimeout(() => setPulseDone(true), 700);
    return () => window.clearTimeout(id);
  }, [show]);

  return (
    <AnimatePresence mode="popLayout" initial={false}>
      {show ? (
        <motion.div
          role="status"
          aria-live="polite"
          initial={enabled ? { opacity: 0, scale: 0.96, y: 8 } : false}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={enabled ? { opacity: 0, scale: 0.97, y: -4 } : { opacity: 0 }}
          transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
          className={cn(
            "relative overflow-hidden rounded-[var(--ea-radius-lg)] border",
            tone === "primary"
              ? "border-primary/35 bg-primary/8"
              : "border-accent-emerald/35 bg-accent-emerald/10",
            compact ? "p-3.5" : "p-5",
            className
          )}
        >
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <PeakCheckSeal size={compact ? 36 : 44} tone={tone} />
              <div className="min-w-0 space-y-0.5">
                {badge ? (
                  <span
                    className={cn(
                      "ea-eyebrow block",
                      tone === "primary" ? "text-[var(--ea-primary-text)]" : "text-[var(--ea-emerald-text)]"
                    )}
                  >
                    {badge}
                  </span>
                ) : null}
                <p className="font-heading text-sm sm:text-base font-semibold text-[var(--ea-ink)]">
                  {title}
                </p>
                {subtitle ? (
                  <p className="text-xs text-[var(--ea-ink-secondary)] leading-relaxed">{subtitle}</p>
                ) : null}
              </div>
            </div>
            {action ? (
              <motion.div
                initial={enabled ? { opacity: 0, x: 6 } : false}
                animate={{ opacity: 1, x: 0 }}
                transition={enabled ? { ...SPRINGS.snappy, delay: pulseDone ? 0 : 0.08 } : INSTANT_TRANSITION}
                className="shrink-0"
              >
                {action}
              </motion.div>
            ) : null}
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
