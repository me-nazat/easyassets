"use client";

/**
 * Principle 4 — Squash and stretch
 * Rule: "Let it squish and stretch so it feels soft, not stiff."
 * Bounded under 6% amplitude (scaleY 0.94 / scaleX 1.04 press; spring release).
 */

import { useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { INSTANT_TRANSITION, SPRINGS } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { usePrincipledMotion } from "./usePrincipledMotion";

export interface SquashStretchProps {
  principle?: "squash-and-stretch";
  frequencyActionId?: string;
  onTap?: () => void;
  className?: string;
  children: ReactNode;
}

export function SquashStretch({
  principle: principleKey = "squash-and-stretch",
  frequencyActionId,
  onTap,
  className,
  children,
}: SquashStretchProps) {
  const { active, coarse } = usePrincipledMotion(principleKey, frequencyActionId);
  const [releasing, setReleasing] = useState(false);

  return (
    <motion.div
      data-principle={principleKey}
      onClick={() => {
        if (active) {
          setReleasing(true);
          window.setTimeout(() => setReleasing(false), 180);
        }
        onTap?.();
      }}
      whileHover={active && !coarse ? { scale: 1.01 } : undefined}
      whileTap={active ? { scaleY: 0.94, scaleX: 1.04 } : undefined}
      animate={
        active && releasing
          ? { scaleY: [0.95, 1.03, 1], scaleX: [1.03, 0.98, 1] }
          : { scaleY: 1, scaleX: 1 }
      }
      transition={active ? SPRINGS.bouncy : INSTANT_TRANSITION}
      className={cn("inline-flex", className)}
    >
      {children}
    </motion.div>
  );
}
