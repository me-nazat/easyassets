"use client";

import { motion } from "framer-motion";
import { drawIn, fadeIn, INSTANT_TRANSITION, MOTION, scaleIn, SPRINGS, useMotionSafe } from "@/lib/motion";
import { MaterialIcon } from "@/components/ui/Icon";

const CURVE_PATH =
  "M 14,168 C 68,158 106,138 152,126 S 228,96 278,76 S 356,52 402,38 S 452,24 486,18";

/**
 * Portfolio trajectory graph that draws in via `drawIn` (pathLength 0 -> 1, 900ms emphasized)
 * once scrolled into view, displaying statically when reduced/off motion is active.
 */
export function FinancialLineGraph() {
  const { enabled, variants } = useMotionSafe();

  return (
    <div className="relative h-64 w-full select-none">
      <div className="absolute inset-0 flex flex-col justify-between py-5">
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="h-px w-full bg-[var(--ea-grid-line)]" />
        ))}
      </div>

      <svg
        viewBox="0 0 500 200"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ea-lp-line" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--ea-graph-start)" />
            <stop offset="100%" stopColor="var(--ea-graph-end)" />
          </linearGradient>
          <linearGradient id="ea-lp-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--ea-graph-end)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--ea-graph-start)" stopOpacity="0" />
          </linearGradient>
        </defs>

        <motion.path
          d={`${CURVE_PATH} L 486,200 L 14,200 Z`}
          fill="url(#ea-lp-area)"
          variants={variants(fadeIn)}
          initial={enabled ? "hidden" : false}
          whileInView={enabled ? "visible" : { opacity: 1 }}
          viewport={MOTION.viewport.hero}
          transition={
            enabled
              ? {
                duration: MOTION.durations.large,
                delay: MOTION.durations.standard,
                ease: MOTION.easings.emphasized,
              }
              : INSTANT_TRANSITION
          }
        />

        <motion.path
          d={CURVE_PATH}
          fill="none"
          stroke="url(#ea-lp-line)"
          strokeWidth="3"
          strokeLinecap="round"
          variants={variants(drawIn)}
          initial={enabled ? "hidden" : false}
          whileInView={enabled ? "visible" : { pathLength: 1, opacity: 1 }}
          viewport={MOTION.viewport.hero}
        />

        <motion.circle
          cx="486"
          cy="18"
          r="4.5"
          fill="var(--ea-graph-end)"
          variants={variants(scaleIn)}
          initial={enabled ? "hidden" : false}
          whileInView={enabled ? "visible" : { opacity: 1, scale: 1 }}
          viewport={MOTION.viewport.hero}
          transition={
            enabled
              ? {
                delay: MOTION.durations.draw - MOTION.durations.feedback,
                ...SPRINGS.bouncy,
              }
              : INSTANT_TRANSITION
          }
        />
      </svg>

      <motion.div
        variants={variants(scaleIn)}
        initial={enabled ? "hidden" : false}
        whileInView={enabled ? "visible" : { opacity: 1, scale: 1 }}
        viewport={MOTION.viewport.hero}
        transition={
          enabled
            ? {
              delay: MOTION.durations.standard,
              ...SPRINGS.gentle,
            }
            : INSTANT_TRANSITION
        }
        className="absolute right-3 top-3 rounded-[var(--ea-radius-md)] ea-surface-elevated px-3.5 py-2.5 pointer-events-none"
      >
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
          Projected Portfolio
        </p>
        <p className="font-heading text-base font-bold tabular-nums text-[var(--ea-ink)]">
          ৳3,420,800
        </p>
        <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--ea-emerald-text)] tabular-nums">
          <MaterialIcon name="trending_up" size={20} className="!text-[16px] !w-4 !h-4" />
          +21.4% 12M velocity
        </p>
      </motion.div>

      <div className="absolute inset-x-0 bottom-0 flex justify-between px-3 text-[11px] font-semibold text-[var(--ea-ink-muted)]">
        <span>Q1</span>
        <span>Q2</span>
        <span>Q3</span>
        <span>Q4</span>
        <span>Now</span>
      </div>
    </div>
  );
}
