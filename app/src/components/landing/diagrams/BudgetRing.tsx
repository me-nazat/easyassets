"use client";

import { motion } from "framer-motion";
import { useInViewOnce } from "@/components/motion/useInViewOnce";
import { useMotionSafe } from "@/lib/motion";

const RADIUS = 46;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Budget pacing ring with one hand-drawn arc and a tabular centre value. */
export function BudgetRing({
  value = 0.76,
  centerLabel = "৳28k",
  centerHint = "of ৳36k cap",
  className = "",
  active = true,
}: {
  value?: number;
  centerLabel?: string;
  centerHint?: string;
  className?: string;
  active?: boolean;
}) {
  const { ref, hasEntered } = useInViewOnce<HTMLDivElement>({ once: true, rootMargin: "0px 0px -8% 0px" });
  const { enabled } = useMotionSafe();
  const shouldShow = !enabled || (hasEntered && active);

  return (
    <div ref={ref} className={className}>
      <svg viewBox="0 0 140 140" className="h-full w-full" role="img" aria-label={`${centerLabel} ${centerHint}`}>
        <circle cx="70" cy="70" r={RADIUS} fill="none" stroke="var(--ea-grid-line)" strokeWidth="11" />
        <motion.circle
          cx="70"
          cy="70"
          r={RADIUS}
          fill="none"
          stroke="var(--ea-gold)"
          strokeWidth="11"
          strokeLinecap="round"
          initial={enabled ? { pathLength: 0 } : false}
          animate={{ pathLength: shouldShow ? value : 0 }}
          transition={enabled ? { duration: 0.96, ease: [0.22, 1, 0.36, 1] } : { duration: 0 }}
          transform="rotate(-90 70 70)"
        />
        <motion.circle
          cx="70"
          cy="70"
          r={RADIUS}
          fill="none"
          stroke="var(--ea-positive)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={`2 ${CIRCUMFERENCE}`}
          initial={enabled ? { opacity: 0 } : false}
          animate={{ opacity: shouldShow ? 0.85 : 0 }}
          transition={enabled ? { duration: 0.4, delay: 0.9 } : { duration: 0 }}
          transform={`rotate(${-90 + value * 360} 70 70)`}
        />
        <text
          x="70"
          y="66"
          textAnchor="middle"
          fill="var(--ea-ink)"
          fontSize="17"
          fontWeight="700"
          style={{ fontVariantNumeric: "tabular-nums" }}
          fontFamily="var(--font-geist), system-ui, sans-serif"
        >
          {centerLabel}
        </text>
        <text
          x="70"
          y="83"
          textAnchor="middle"
          fill="var(--ea-ink-muted)"
          fontSize="7.5"
          fontFamily="var(--font-geist), system-ui, sans-serif"
        >
          {centerHint}
        </text>
      </svg>
    </div>
  );
}
