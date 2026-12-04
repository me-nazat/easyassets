"use client";

import { type ReactNode } from "react";
import { motion } from "framer-motion";
import {
  fadeUp,
  INSTANT_TRANSITION,
  MOTION,
  SPRINGS,
  staggerContainer,
  useMotionSafe,
} from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Orchestrates route content entrance across app views:
 * header settles first, then subsequent sections stagger at 70ms steps.
 * Never skips route entrances by visit count.
 */
export function PageIntro({
  children,
  className,
}: {
  children: ReactNode;
  frequencyKey?: string;
  className?: string;
}) {
  const { enabled } = useMotionSafe();

  return (
    <motion.div
      variants={enabled ? staggerContainer : undefined}
      initial={enabled ? "hidden" : false}
      animate={enabled ? "visible" : { opacity: 1 }}
      className={cn("space-y-8", className)}
    >
      {children}
    </motion.div>
  );
}

/**
 * Sequenced content band inside `<PageIntro>`:
 * - "header": 0ms top bar settle first
 * - "kpi": 70ms staggered hero metric cluster
 * - "chart": 140ms telemetry/chart band
 * - "table": 210ms list/table wrapper
 * - "section": standard section block (supports `scrollReveal` for below-the-fold bands)
 */
export function PageSection({
  id,
  children,
  stage = "section",
  scrollReveal = false,
  className,
}: {
  id?: string;
  children: ReactNode;
  stage?: "header" | "kpi" | "chart" | "table" | "section";
  scrollReveal?: boolean;
  className?: string;
}) {
  const { enabled } = useMotionSafe();

  const stageVariant =
    stage === "header"
      ? {
          hidden: { opacity: 0, y: 8 },
          visible: {
            opacity: 1,
            y: 0,
            transition: {
              duration: MOTION.durations.sectionReveal,
              ease: MOTION.easings.smoothOut,
            },
          },
        }
      : fadeUp;

  const delay =
    stage === "header"
      ? 0
      : stage === "kpi"
        ? 0.07
        : stage === "chart"
          ? 0.14
          : stage === "table"
            ? 0.21
            : 0.07;

  if (scrollReveal && enabled) {
    return (
      <motion.div
        id={id}
        variants={stageVariant}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.05 }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      id={id}
      variants={enabled ? stageVariant : undefined}
      initial={enabled ? "hidden" : false}
      animate={enabled ? "visible" : { opacity: 1, y: 0 }}
      transition={enabled ? { ...SPRINGS.smooth, delay } : INSTANT_TRANSITION}
      className={className}
    >
      {children}
    </motion.div>
  );
}
