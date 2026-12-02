"use client";

/**
 * Principle 3 (Staggering) + Principle 9 (Slow in, slow out) + Principle 18 (Frequency of use)
 * Lightweight route shell wrapper giving every app route deliberate, named motion
 * with zero heavy overhead and full `useMotionSafe` compliance.
 */

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { INSTANT_TRANSITION, SPRINGS } from "@/lib/motion";
import { usePrincipledMotion } from "./usePrincipledMotion";

export function MotionRouteReveal({
  principle: principleKey = "staggering",
  frequencyActionId,
  className,
  children,
}: {
  principle?: "staggering" | "slow-in-slow-out" | "frequency-of-use";
  frequencyActionId?: string;
  className?: string;
  children: ReactNode;
}) {
  const { active } = usePrincipledMotion(principleKey, frequencyActionId);

  return (
    <motion.div
      data-principle={principleKey}
      initial={active ? { opacity: 0, y: 8 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={active ? SPRINGS.smooth : INSTANT_TRANSITION}
      className={className}
    >
      {children}
    </motion.div>
  );
}
