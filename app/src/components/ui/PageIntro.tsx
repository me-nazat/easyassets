"use client";

import { type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  chartStageContainer,
  fadeUp,
  INSTANT_TRANSITION,
  MOTION,
  SPRINGS,
  staggerContainer,
  staggerFast,
  useMotionSafe,
} from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Orchestrates route content entrance ONCE on first mount per route visit.
 * Skips redundant entrance staggers after repeat session visits (Frequency of use).
 * Background SWR revalidations never reset or replay entrance choreography.
 */
export function PageIntro({
  children,
  frequencyKey,
  className,
}: {
  children: ReactNode;
  frequencyKey?: string;
  className?: string;
}) {
  const pathname = usePathname();
  const resolvedKey = frequencyKey ?? (pathname ? `route:${pathname}` : undefined);
  const { enabled, skipEntrance, variants } = useMotionSafe({
    frequencyKey: resolvedKey,
    threshold: 12,
  });
  const animateIntro = enabled && !skipEntrance;

  return (
    <motion.div
      variants={variants(staggerContainer)}
      initial={animateIntro ? "hidden" : false}
      animate={animateIntro ? "visible" : { opacity: 1 }}
      className={cn("space-y-8", className)}
    >
      {children}
    </motion.div>
  );
}

/**
 * Sequenced content band inside <PageIntro>:
 * - "header": 0ms crisp top bar entrance
 * - "kpi": 55ms staggered hero metric cluster (enters immediately after header)
 * - "chart": +120ms delayed chart/telemetry band
 * - "table": 25ms staggered list/table wrapper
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
  const { enabled, variants } = useMotionSafe();

  const stageVariant =
    stage === "kpi"
      ? staggerContainer
      : stage === "chart"
        ? chartStageContainer
        : stage === "table"
          ? staggerFast
          : stage === "header"
            ? {
                hidden: { opacity: 0, y: 6 },
                visible: { opacity: 1, y: 0, transition: { duration: MOTION.durations.small, ease: MOTION.easings.emphasized } },
              }
            : fadeUp;

  const delay = stage === "chart" ? 0.12 : stage === "table" ? 0.16 : 0;

  if (scrollReveal && enabled) {
    return (
      <motion.div
        id={id}
        variants={variants(stageVariant)}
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
      variants={variants(stageVariant)}
      initial={enabled ? "hidden" : false}
      animate={enabled ? "visible" : { opacity: 1, y: 0 }}
      transition={enabled ? { ...SPRINGS.smooth, delay } : INSTANT_TRANSITION}
      className={className}
    >
      {children}
    </motion.div>
  );
}
