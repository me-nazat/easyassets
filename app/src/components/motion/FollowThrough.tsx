"use client";

/**
 * Principle 11 — Follow-through
 * Rule: "The details keep moving a beat after the main thing stops."
 */

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { INSTANT_TRANSITION, SPRINGS } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { usePrincipledMotion } from "./usePrincipledMotion";

export interface FollowThroughProps {
  principle?: "follow-through";
  frequencyActionId?: string;
  delayMs?: number;
  className?: string;
  children: ReactNode;
}

export function FollowThrough({
  principle: principleKey = "follow-through",
  frequencyActionId,
  delayMs = 80,
  className,
  children,
}: FollowThroughProps) {
  const { active } = usePrincipledMotion(principleKey, frequencyActionId);
  const clampedDelay = Math.min(0.12, Math.max(0.06, delayMs / 1000));

  return (
    <motion.div
      data-principle={principleKey}
      initial={active ? { opacity: 0, y: 6 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={
        active
          ? { ...SPRINGS.snappy, delay: clampedDelay }
          : INSTANT_TRANSITION
      }
      className={cn(className)}
    >
      {children}
    </motion.div>
  );
}
