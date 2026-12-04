"use client";

import type { ReactNode } from "react";
import { motion, type Variants } from "framer-motion";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface RevealProps {
  children: ReactNode;
  once?: boolean;
  amount?: number | "some" | "all";
  staggerMs?: number;
  delay?: number;
  immediate?: boolean;
  className?: string;
}

/**
 * Stagger orchestrator driven by viewport intersection (`once`, `amount`) with a
 * step delay capped at 90ms per item and immediate static presentation under reduced/off motion.
 */
export function Reveal({
  children,
  once = true,
  amount = 0.15,
  staggerMs = 70,
  delay = 0,
  immediate = false,
  className,
}: RevealProps) {
  const { enabled } = useMotionSafe();
  const safeStaggerSec = Math.min(0.09, Math.max(0.015, staggerMs / 1000));

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: safeStaggerSec,
        delayChildren: delay,
      },
    },
  };

  if (!enabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate={immediate ? "visible" : undefined}
      whileInView={immediate ? undefined : "visible"}
      viewport={immediate ? undefined : { once, amount }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function RevealItem({
  children,
  y = 14,
  className,
}: {
  children: ReactNode;
  y?: number;
  className?: string;
}) {
  const { enabled } = useMotionSafe();

  const itemVariants: Variants = {
    hidden: { opacity: 0, y },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        ...SPRINGS.smooth,
        opacity: {
          duration: MOTION.durations.sectionReveal,
          ease: MOTION.easings.smoothOut,
        },
      },
    },
  };

  return (
    <motion.div
      variants={enabled ? itemVariants : undefined}
      transition={enabled ? undefined : INSTANT_TRANSITION}
      className={cn(className)}
    >
      {children}
    </motion.div>
  );
}
