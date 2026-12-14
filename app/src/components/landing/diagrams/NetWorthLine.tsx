"use client";

import { useId } from "react";
import { motion } from "framer-motion";
import { useInViewOnce } from "@/components/motion/useInViewOnce";
import { useMotionSafe } from "@/lib/motion";

const LINE_PATH = "M 12 112 C 46 104, 62 86, 92 88 S 138 62, 166 66 S 214 38, 246 40 S 288 20, 308 14";
const AREA_PATH = `${LINE_PATH} L 308 132 L 12 132 Z`;

/**
 * Hand-built net-worth trajectory. The line draws once when it enters view,
 * then settles into a static chart. No chart library, no raster asset.
 */
export function NetWorthLine({
  className = "",
  active = true,
}: {
  className?: string;
  active?: boolean;
}) {
  const uid = useId();
  const { ref, hasEntered } = useInViewOnce<HTMLDivElement>({ once: true, rootMargin: "0px 0px -8% 0px" });
  const { enabled } = useMotionSafe();
  const shouldShow = !enabled || (hasEntered && active);
  const areaId = `${uid}-area`;
  const strokeId = `${uid}-stroke`;

  return (
    <div ref={ref} className={className}>
      <svg viewBox="0 0 320 140" className="h-full w-full" role="img" aria-label="Net worth rising over twelve months">
        <defs>
          <linearGradient id={areaId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--ea-gold)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--ea-gold)" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={strokeId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="var(--ea-gold)" />
            <stop offset="70%" stopColor="var(--ea-gold-500)" />
            <stop offset="100%" stopColor="var(--ea-positive)" />
          </linearGradient>
        </defs>
        {[24, 52, 80, 108].map((y) => (
          <line key={y} x1="12" x2="308" y1={y} y2={y} stroke="var(--ea-grid-line)" strokeWidth="1" />
        ))}
        <motion.path
          d={AREA_PATH}
          fill={`url(#${areaId})`}
          initial={enabled ? { opacity: 0 } : false}
          animate={{ opacity: shouldShow ? 1 : 0 }}
          transition={enabled ? { duration: 0.7, delay: 0.35 } : { duration: 0 }}
        />
        <motion.path
          d={LINE_PATH}
          fill="none"
          stroke={`url(#${strokeId})`}
          strokeWidth="2.4"
          strokeLinecap="round"
          initial={enabled ? { pathLength: 0 } : false}
          animate={{ pathLength: shouldShow ? 1 : 0 }}
          transition={enabled ? { duration: 0.94, ease: [0.22, 1, 0.36, 1] } : { duration: 0 }}
        />
        {[
          [92, 88],
          [166, 66],
          [246, 40],
          [308, 14],
        ].map(([cx, cy], idx) => (
          <motion.circle
            key={`${cx}-${cy}`}
            cx={cx}
            cy={cy}
            r="3.2"
            fill="var(--ea-surface)"
            stroke="var(--ea-gold)"
            strokeWidth="1.8"
            initial={enabled ? { opacity: 0, scale: 0 } : false}
            animate={{ opacity: shouldShow ? 1 : 0, scale: shouldShow ? 1 : 0 }}
            transition={enabled ? { delay: 0.55 + idx * 0.12, duration: 0.24 } : { duration: 0 }}
            style={{ transformOrigin: `${cx}px ${cy}px` }}
          />
        ))}
      </svg>
    </div>
  );
}
