"use client";

import { motion } from "framer-motion";
import { CHART_EASE } from "@/lib/chart-motion";
import { INSTANT_TRANSITION, MOTION, useMotionSafe } from "@/lib/motion";
import { useInViewOnce } from "@/components/motion/useInViewOnce";
import { cn } from "@/lib/utils";

export interface FlowStageNode {
  id: string;
  label: string;
  sublabel?: string;
  tone?: "primary" | "emerald" | "amber" | "neutral";
}

const NODE_COLORS: Record<NonNullable<FlowStageNode["tone"]>, string> = {
  primary: "var(--color-primary)",
  emerald: "var(--color-accent-emerald)",
  amber: "var(--color-accent-amber)",
  neutral: "var(--ea-border-strong)",
};

/**
 * Directional SVG flow schematic whose dashes animate smoothly along the direction
 * of cash or data movement (e.g. CSV upload -> Deduplication -> Reconciled Ledger).
 */
export function FlowDiagram({
  nodes,
  title,
  className,
}: {
  nodes: ReadonlyArray<FlowStageNode>;
  title?: string;
  className?: string;
}) {
  const { enabled } = useMotionSafe();
  const { ref, inView } = useInViewOnce();
  if (nodes.length === 0) return null;

  const count = nodes.length;
  const svgW = Math.max(420, count * 210);
  const svgH = 92;
  const boxW = 148;
  const boxH = 54;
  const gap = count > 1 ? (svgW - 24 - count * boxW) / (count - 1) : 0;

  return (
    <div
      ref={ref}
      data-ambient="flow-diagram"
      data-visible={inView ? "true" : "false"}
      className={cn(
        "rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/40 p-3.5 overflow-x-auto",
        className
      )}
    >
      {title ? (
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)] mb-2">
          {title}
        </p>
      ) : null}
      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="ea-chart-svg w-full min-w-[440px] h-[88px]"
        role="img"
        aria-label={title || nodes.map((n) => n.label).join(" then ")}
      >
        {nodes.map((node, idx) => {
          const x = 12 + idx * (boxW + gap);
          const y = (svgH - boxH) / 2;
          const stroke = NODE_COLORS[node.tone ?? "primary"];
          const hasNext = idx < count - 1;
          const nextX = x + boxW + gap;
          const midY = svgH / 2;

          return (
            <g key={node.id}>
              {hasNext ? (
                <g>
                  <line
                    x1={x + boxW + 2}
                    y1={midY}
                    x2={nextX - 6}
                    y2={midY}
                    stroke="var(--ea-border-strong)"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                  <motion.line
                    x1={x + boxW + 2}
                    y1={midY}
                    x2={nextX - 6}
                    y2={midY}
                    stroke={stroke}
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeDasharray="6 6"
                    animate={enabled && inView ? { strokeDashoffset: [24, 0] } : undefined}
                    transition={
                      enabled && inView
                        ? { duration: MOTION.durations.ambientFlow, repeat: Infinity, ease: [0.42, 0, 0.58, 1] }
                        : INSTANT_TRANSITION
                    }
                  />
                  <path
                    d={`M ${nextX - 10} ${midY - 4} L ${nextX - 4} ${midY} L ${nextX - 10} ${midY + 4}`}
                    fill="none"
                    stroke={stroke}
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              ) : null}

              <motion.rect
                x={x}
                y={y}
                width={boxW}
                height={boxH}
                rx="10"
                fill="var(--ea-surface)"
                stroke={stroke}
                strokeWidth="1.5"
                initial={enabled ? { opacity: 0, scale: 0.96 } : false}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={
                  enabled
                    ? { duration: MOTION.durations.large, delay: idx * MOTION.stagger.cards, ease: CHART_EASE }
                    : INSTANT_TRANSITION
                }
              />
              <text
                x={x + 12}
                y={y + 24}
                fill="var(--ea-ink)"
                fontSize="11.5"
                fontWeight="600"
                fontFamily="var(--font-sans)"
              >
                {node.label}
              </text>
              {node.sublabel ? (
                <text
                  x={x + 12}
                  y={y + 40}
                  fill="var(--ea-ink-muted)"
                  fontSize="10"
                  fontFamily="var(--font-sans)"
                >
                  {node.sublabel}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
