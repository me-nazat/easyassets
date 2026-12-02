"use client";

/**
 * Principle 7 — Anticipation
 * Rule: "A little wind-up first tells you what's about to happen."
 */

import { useRef, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { INSTANT_TRANSITION, SPRINGS } from "@/lib/motion";
import { registerFrequency } from "@/lib/motion/frequency";
import { cn } from "@/lib/utils";
import { usePrincipledMotion } from "./usePrincipledMotion";

export interface AnticipationButtonProps {
  principle?: "anticipation";
  frequencyActionId?: string;
  onAction?: () => void;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
  type?: "button" | "submit" | "reset";
  "aria-label"?: string;
}

export function AnticipationButton({
  principle: principleKey = "anticipation",
  frequencyActionId,
  onAction,
  disabled = false,
  className,
  children,
  type = "button",
  "aria-label": ariaLabel,
}: AnticipationButtonProps) {
  const { active, coarse } = usePrincipledMotion(principleKey, frequencyActionId);
  const [winding, setWinding] = useState(false);
  const windUpTimerRef = useRef<number | null>(null);

  function cancelWindUp() {
    if (windUpTimerRef.current !== null) {
      window.clearTimeout(windUpTimerRef.current);
      windUpTimerRef.current = null;
    }
    setWinding(false);
  }

  function handleClick() {
    if (disabled) return;
    if (frequencyActionId) registerFrequency(frequencyActionId);

    if (!active) {
      onAction?.();
      return;
    }

    // Interruptible: tapping mid-wind-up reverses cleanly instead of stacking
    if (winding) {
      cancelWindUp();
      return;
    }

    setWinding(true);
    windUpTimerRef.current = window.setTimeout(() => {
      windUpTimerRef.current = null;
      setWinding(false);
      onAction?.();
    }, 85);
  }

  return (
    <motion.button
      type={type}
      disabled={disabled}
      aria-label={ariaLabel}
      data-principle={principleKey}
      onClick={handleClick}
      onPointerLeave={cancelWindUp}
      animate={
        active
          ? winding
            ? { scale: 0.94, x: -3, rotate: -1.2 }
            : { scale: 1, x: 0, rotate: 0 }
          : { scale: 1, x: 0, rotate: 0 }
      }
      whileHover={active && !coarse && !disabled ? { scale: 1.015 } : undefined}
      whileTap={active && !disabled ? { scale: 0.95 } : undefined}
      transition={active ? SPRINGS.snappy : INSTANT_TRANSITION}
      className={cn(
        "ea-focus-outline inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-control)] px-4 py-2 text-sm font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
        className
      )}
    >
      {children}
    </motion.button>
  );
}
