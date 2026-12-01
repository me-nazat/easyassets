"use client";

import { useState, type ReactNode } from "react";
import { motion, type Transition } from "framer-motion";
import { CHART_DURATIONS, CHART_EASE } from "@/lib/chart-motion";
import { INSTANT_TRANSITION, MOTION, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface IllustrationProps {
  viewBox?: string;
  size?: "sm" | "md" | "lg";
  breathe?: boolean;
  interactiveReplay?: boolean;
  accent?: "primary" | "emerald" | "amber";
  ariaLabel?: string;
  className?: string;
  children: (ctx: {
    enabled: boolean;
    replayKey: number;
    accentColor: string;
    pathTransition: (index: number) => Transition;
  }) => ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<IllustrationProps["size"]>, string> = {
  sm: "h-[70px] w-[100px]",
  md: "h-[84px] w-[120px]",
  lg: "h-[84px] w-[120px]",
};

const ACCENT_TOKENS: Record<NonNullable<IllustrationProps["accent"]>, string> = {
  primary: "var(--color-primary)",
  emerald: "var(--color-accent-emerald)",
  amber: "var(--color-accent-amber)",
};

/**
 * Architectural line-art container enforcing 1.5px stroke weight, round caps/joins,
 * currentColor + theme-token accent coloring, 40ms staggered pathLength draw-in,
 * optional hover re-draw, and calm 6s 2% idle breathing (strictly honoring reduced motion).
 */
export function Illustration({
  viewBox = "0 0 160 112",
  size = "md",
  breathe = false,
  interactiveReplay = true,
  accent = "primary",
  ariaLabel,
  className,
  children,
}: IllustrationProps) {
  const { enabled } = useMotionSafe();
  const [replayKey, setReplayKey] = useState(0);

  const pathTransition = (index: number) => {
    if (!enabled) return INSTANT_TRANSITION;
    const delay = Math.min(index, 12) * CHART_DURATIONS.illustrationStaggerSec;
    return {
      pathLength: {
        duration: MOTION.durations.hero,
        delay,
        ease: CHART_EASE,
      },
      opacity: {
        duration: MOTION.durations.standard,
        delay,
        ease: CHART_EASE,
      },
    };
  };

  return (
    <motion.div
      onMouseEnter={
        enabled && interactiveReplay ? () => setReplayKey((k) => k + 1) : undefined
      }
      animate={enabled && breathe ? { scale: [1, 1.02, 1] } : { scale: 1 }}
      transition={
        enabled && breathe
          ? {
              duration: CHART_DURATIONS.illustrationBreatheSec,
              repeat: Infinity,
              ease: "easeInOut",
            }
          : INSTANT_TRANSITION
      }
      className={cn(
        "inline-flex items-center justify-center select-none text-[var(--ea-ink-secondary)]",
        SIZE_CLASSES[size],
        className
      )}
    >
      <svg
        key={replayKey}
        viewBox={viewBox}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-full w-full overflow-visible"
        role={ariaLabel ? "img" : undefined}
        aria-label={ariaLabel}
        aria-hidden={ariaLabel ? undefined : true}
      >
        {children({
          enabled,
          replayKey,
          accentColor: ACCENT_TOKENS[accent],
          pathTransition,
        })}
      </svg>
    </motion.div>
  );
}
