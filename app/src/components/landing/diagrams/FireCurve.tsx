"use client";

import { motion } from "framer-motion";
import { useInViewOnce } from "@/components/motion/useInViewOnce";
import { useMotionSafe } from "@/lib/motion";

const FIRE_PATH = "M 14 118 C 58 114, 86 96, 118 84 S 178 52, 214 42 S 276 22, 306 16";
const MILESTONES = [
  { x: 118, y: 84, label: "25×" },
  { x: 214, y: 42, label: "50×" },
  { x: 306, y: 16, label: "100×" },
];

/** Hand-drawn FIRE trajectory with milestone nodes and a soft target band. */
export function FireCurve({
  className = "",
  active = true,
}: {
  className?: string;
  active?: boolean;
}) {
  const { ref, hasEntered } = useInViewOnce<HTMLDivElement>({ once: true, rootMargin: "0px 0px -8% 0px" });
  const { enabled } = useMotionSafe();
  const shouldShow = !enabled || (hasEntered && active);

  return (
    <div ref={ref} className={className}>
      <svg viewBox="0 0 320 140" className="h-full w-full" role="img" aria-label="FIRE curve reaching 25, 50 and 100 times annual spending">
        <rect x="180" y="24" width="132" height="40" rx="8" fill="var(--ea-gold-soft)" />
        <line x1="14" x2="306" y1="118" y2="118" stroke="var(--ea-grid-line)" />
        <line x1="14" x2="14" y1="16" y2="118" stroke="var(--ea-grid-line)" />
        <motion.path
          d={FIRE_PATH}
          fill="none"
          stroke="var(--ea-positive)"
          strokeWidth="2.6"
          strokeLinecap="round"
          initial={enabled ? { pathLength: 0 } : false}
          animate={{ pathLength: shouldShow ? 1 : 0 }}
          transition={enabled ? { duration: 0.98, ease: [0.22, 1, 0.36, 1] } : { duration: 0 }}
        />
        {MILESTONES.map((m, idx) => (
          <g key={m.label}>
            <motion.circle
              cx={m.x}
              cy={m.y}
              r="4.2"
              fill="var(--ea-surface)"
              stroke="var(--ea-gold)"
              strokeWidth="2"
              initial={enabled ? { opacity: 0, scale: 0 } : false}
              animate={{ opacity: shouldShow ? 1 : 0, scale: shouldShow ? 1 : 0 }}
              transition={enabled ? { delay: 0.5 + idx * 0.16, duration: 0.26 } : { duration: 0 }}
              style={{ transformOrigin: `${m.x}px ${m.y}px` }}
            />
            <motion.text
              x={m.x}
              y={m.y - 10}
              textAnchor="middle"
              fill="var(--ea-primary-text)"
              fontSize="8"
              fontWeight="700"
              fontFamily="var(--font-geist), system-ui, sans-serif"
              initial={enabled ? { opacity: 0 } : false}
              animate={{ opacity: shouldShow ? 1 : 0 }}
              transition={enabled ? { delay: 0.56 + idx * 0.16, duration: 0.24 } : { duration: 0 }}
            >
              {m.label}
            </motion.text>
          </g>
        ))}
        <text x="292" y="50" textAnchor="end" fill="var(--ea-ink-muted)" fontSize="7.5" fontFamily="var(--font-geist), system-ui, sans-serif">
          target band
        </text>
      </svg>
    </div>
  );
}
