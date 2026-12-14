"use client";

import { useId } from "react";
import { motion } from "framer-motion";
import { useInViewOnce } from "@/components/motion/useInViewOnce";
import { useMotionSafe } from "@/lib/motion";

const INFLOWS = [
  { d: "M 86 42 C 100 42, 100 62, 114 62", tone: "var(--ea-gold)" },
  { d: "M 86 80 C 100 80, 100 76, 114 76", tone: "var(--ea-positive)" },
  { d: "M 86 118 C 100 118, 100 90, 114 90", tone: "var(--ea-gold-500)" },
];

const OUTFLOWS = [
  { d: "M 182 64 C 198 64, 198 54, 214 54", tone: "var(--ea-positive)" },
  { d: "M 182 76 C 198 76, 198 86, 214 86", tone: "var(--ea-gold)" },
  { d: "M 182 88 C 198 88, 198 118, 214 118", tone: "var(--ea-negative)" },
];

const ACCOUNTS = [
  { y: 42, label: "City Bank" },
  { y: 80, label: "bKash" },
  { y: 118, label: "Cash" },
];

const CATEGORIES = [
  { y: 54, label: "Housing" },
  { y: 86, label: "Food" },
  { y: 118, label: "Travel" },
];

/** Accounts → central pool → categories money-flow diagram. */
export function MoneyFlow({
  className = "",
  active = true,
}: {
  className?: string;
  active?: boolean;
}) {
  const uid = useId();
  const markerId = `${uid}-arrow`;
  const { ref, hasEntered } = useInViewOnce<HTMLDivElement>({ once: true, rootMargin: "0px 0px -8% 0px" });
  const { enabled } = useMotionSafe();
  const shouldShow = !enabled || (hasEntered && active);

  return (
    <div ref={ref} className={className}>
      <svg viewBox="0 0 320 150" className="h-full w-full" role="img" aria-label="Money flowing from accounts into categories">
        <defs>
          <marker id={markerId} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <path d="M 0 0 L 6 3 L 0 6 z" fill="var(--ea-ink-muted)" />
          </marker>
        </defs>
        {INFLOWS.map((flow, idx) => (
          <motion.path
            key={flow.d}
            d={flow.d}
            fill="none"
            stroke={flow.tone}
            strokeWidth="1.75"
            strokeLinecap="round"
            markerEnd={`url(#${markerId})`}
            initial={enabled ? { pathLength: 0, opacity: 0 } : false}
            animate={{ pathLength: shouldShow ? 1 : 0, opacity: shouldShow ? 0.85 : 0 }}
            transition={enabled ? { duration: 0.55, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] } : { duration: 0 }}
          />
        ))}
        {OUTFLOWS.map((flow, idx) => (
          <motion.path
            key={flow.d}
            d={flow.d}
            fill="none"
            stroke={flow.tone}
            strokeWidth="1.75"
            strokeLinecap="round"
            markerEnd={`url(#${markerId})`}
            initial={enabled ? { pathLength: 0, opacity: 0 } : false}
            animate={{ pathLength: shouldShow ? 1 : 0, opacity: shouldShow ? 0.85 : 0 }}
            transition={enabled ? { duration: 0.6, delay: 0.28 + idx * 0.1, ease: [0.22, 1, 0.36, 1] } : { duration: 0 }}
          />
        ))}
        <rect x="14" y="22" width="72" height="114" rx="10" fill="var(--ea-surface-2)" stroke="var(--ea-border)" />
        <rect x="214" y="34" width="90" height="102" rx="10" fill="var(--ea-surface-2)" stroke="var(--ea-border)" />
        <rect x="114" y="50" width="68" height="52" rx="10" fill="var(--ea-gold-soft)" stroke="var(--ea-gold-border)" />
        <text x="148" y="72" textAnchor="middle" fill="var(--ea-primary-text)" fontSize="8" fontWeight="700" fontFamily="var(--font-geist), system-ui, sans-serif">
          TRIP
        </text>
        <text x="148" y="85" textAnchor="middle" fill="var(--ea-ink)" fontSize="9" fontWeight="700" style={{ fontVariantNumeric: "tabular-nums" }} fontFamily="var(--font-geist), system-ui, sans-serif">
          ৳42,500
        </text>
        {ACCOUNTS.map((a) => (
          <g key={a.label}>
            <circle cx="25" cy={a.y} r="3" fill="var(--ea-gold)" />
            <text x="34" y={a.y + 2.5} fill="var(--ea-ink-secondary)" fontSize="7.5" fontFamily="var(--font-geist), system-ui, sans-serif">
              {a.label}
            </text>
          </g>
        ))}
        {CATEGORIES.map((c, idx) => (
          <g key={c.label}>
            <circle cx="226" cy={c.y} r="3" fill={idx === 2 ? "var(--ea-negative)" : idx === 1 ? "var(--ea-gold)" : "var(--ea-positive)"} />
            <text x="236" y={c.y + 2.5} fill="var(--ea-ink-secondary)" fontSize="7.5" fontFamily="var(--font-geist), system-ui, sans-serif">
              {c.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
