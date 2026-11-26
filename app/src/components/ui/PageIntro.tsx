"use client";

import { type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  chartStageContainer,
  fadeIn,
  MOTION,
  resolveMotionVariant,
  riseIn,
  staggerContainer,
  staggerFast,
} from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Orchestrates route content entrance ONCE on first mount per route visit.
 * Background SWR revalidations never reset or replay entrance choreography.
 */
export function PageIntro({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const variants = resolveMotionVariant(staggerContainer, reduced, "opacity");

  return (
    <motion.div
      variants={variants}
      initial={reduced ? false : "hidden"}
      animate="visible"
      className={cn("space-y-8", className)}
    >
      {children}
    </motion.div>
  );
}

/**
 * Sequenced content band inside <PageIntro>:
 * - "kpi": 40ms staggered hero metric cluster (enters first)
 * - "chart": +120ms delayed chart/telemetry band (container fades in while chart draws)
 * - "table": 25ms staggered list/table wrapper
 * - "section": standard section block (supports `scrollReveal` for below-the-fold bands)
 */
export function PageSection({
  children,
  stage = "section",
  scrollReveal = false,
  className,
}: {
  children: ReactNode;
  stage?: "header" | "kpi" | "chart" | "table" | "section";
  scrollReveal?: boolean;
  className?: string;
}) {
  const reduced = useReducedMotion();

  const baseVariant =
    stage === "kpi"
      ? staggerContainer
      : stage === "chart"
      ? chartStageContainer
      : stage === "table"
      ? staggerFast
      : stage === "header"
      ? fadeIn
      : riseIn;

  const variant = resolveMotionVariant(baseVariant, reduced, "opacity");

  if (scrollReveal && !reduced) {
    return (
      <motion.div
        variants={variant}
        initial="hidden"
        whileInView="visible"
        viewport={MOTION.viewport.standard}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={variant}
      initial={reduced ? false : "hidden"}
      animate="visible"
      className={className}
    >
      {children}
    </motion.div>
  );
}
