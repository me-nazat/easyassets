"use client";

import { motion } from "framer-motion";
import { CHART_EASE } from "@/lib/chart-motion";
import { INSTANT_TRANSITION, MOTION, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Architectural system schematic showing how EasyAssets modules connect:
 * Left Inputs -> Deterministic Finance Kernel -> Decision & Export Surfaces.
 */
export function FeatureDiagram({ className }: { className?: string }) {
  const { enabled } = useMotionSafe();

  const modules = [
    { x: 24, y: 26, title: "Banks & Wallets", meta: "BDT + 9 FX pairs", accent: "var(--color-primary)" },
    { x: 24, y: 112, title: "CSV & Receipts", meta: "Deduplicated import", accent: "var(--color-accent-amber)" },
    { x: 24, y: 198, title: "Shared Ledgers", meta: "Trips & Households", accent: "var(--color-accent-emerald)" },
    { x: 256, y: 98, title: "EasyAssets Kernel", meta: "Private Vault · Health", accent: "var(--color-primary)" },
    { x: 500, y: 26, title: "Cash-Flow Guardrails", meta: "Waterfalls & Bullets", accent: "var(--color-accent-amber)" },
    { x: 500, y: 112, title: "Forecast & FIRE", meta: "Confidence Bands", accent: "var(--color-accent-emerald)" },
    { x: 500, y: 198, title: "AI Coach & Audit", meta: "BYOK + PDF/XLSX", accent: "var(--color-primary)" },
  ];

  const wires = [
    { d: "M 188 54 C 222 54, 224 126, 256 126", color: "var(--color-primary)" },
    { d: "M 188 140 L 256 134", color: "var(--color-accent-amber)" },
    { d: "M 188 226 C 222 226, 224 142, 256 142", color: "var(--color-accent-emerald)" },
    { d: "M 432 126 C 466 126, 466 54, 500 54", color: "var(--color-accent-amber)" },
    { d: "M 432 134 L 500 140", color: "var(--color-accent-emerald)" },
    { d: "M 432 142 C 466 142, 466 226, 500 226", color: "var(--color-primary)" },
  ];

  return (
    <div
      className={cn(
        "ea-surface-elevated rounded-[var(--ea-radius-lg)] p-4 sm:p-6 overflow-x-auto",
        className
      )}
    >
      <svg
        viewBox="0 0 688 280"
        className="ea-chart-svg w-full min-w-[540px] h-[240px] sm:h-[270px]"
        role="img"
        aria-label="EasyAssets system architecture connecting accounts and CSV imports through encrypted finance kernel to budgets, forecasts, and AI Coach"
      >
        {wires.map((w, idx) => (
          <motion.path
            key={idx}
            d={w.d}
            fill="none"
            stroke={w.color}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeOpacity={0.75}
            initial={enabled ? { pathLength: 0 } : false}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={
              enabled
                ? {
                  duration: MOTION.durations.diagramSlow,
                  delay: MOTION.stagger.chartsDelay + idx * MOTION.stagger.cards,
                  ease: CHART_EASE,
                }
                : INSTANT_TRANSITION
            }
          />
        ))}

        {modules.map((m, idx) => {
          const isCenter = idx === 3;
          const w = isCenter ? 176 : 164;
          const h = isCenter ? 76 : 56;
          return (
            <motion.g
              key={m.title}
              initial={enabled ? { opacity: 0, y: 8 } : false}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={
                enabled
                  ? {
                    duration: MOTION.durations.chart,
                    delay: idx * MOTION.stagger.cards,
                    ease: CHART_EASE,
                  }
                  : INSTANT_TRANSITION
              }
            >
              <rect
                x={m.x}
                y={m.y}
                width={w}
                height={h}
                rx="12"
                fill={isCenter ? "var(--ea-surface-2)" : "var(--ea-surface)"}
                stroke={isCenter ? m.accent : "var(--ea-border-strong)"}
                strokeWidth="1.5"
              />
              <circle cx={m.x + 16} cy={m.y + 21} r="3.5" fill={m.accent} />
              <text
                x={m.x + 27}
                y={m.y + 25}
                fill="var(--ea-ink)"
                fontSize={isCenter ? "12.5" : "11.5"}
                fontWeight="600"
                fontFamily="var(--font-sans)"
              >
                {m.title}
              </text>
              <text
                x={m.x + 16}
                y={m.y + (isCenter ? 49 : 41)}
                fill="var(--ea-ink-muted)"
                fontSize="10"
                fontFamily="var(--font-sans)"
              >
                {m.meta}
              </text>
            </motion.g>
          );
        })}
      </svg>
    </div>
  );
}

/**
 * Compact token-styled schematic mark rendered inside trust strip & capability headers.
 */
export function TrustSchematicMark({
  kind,
  monochrome = false,
  label,
  className,
}: {
  kind: "taka" | "fx" | "vault" | "fido" | "ai" | "local";
  monochrome?: boolean;
  label?: string;
  className?: string;
}) {
  const frameStroke = monochrome ? "currentColor" : "var(--ea-border-strong)";
  const primaryStroke = monochrome ? "currentColor" : "var(--color-primary)";
  const accentStroke = monochrome ? "currentColor" : "var(--color-accent-emerald)";

  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("h-5 w-5 shrink-0 transition-colors duration-[var(--duration-hover)]", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : "true"}
    >
      {kind === "taka" ? (
        <>
          <rect x="3" y="4" width="22" height="20" rx="5" stroke={frameStroke} />
          <path d="M9 17L13 13L16 15.5L20 10" stroke={primaryStroke} />
          <circle cx="20" cy="10" r="1.6" fill={accentStroke} stroke="none" />
        </>
      ) : kind === "fx" ? (
        <>
          <circle cx="11" cy="14" r="6.5" stroke={primaryStroke} />
          <circle cx="17" cy="14" r="6.5" stroke={accentStroke} />
        </>
      ) : kind === "vault" ? (
        <>
          <path d="M14 3.5L22.5 7V13.5C22.5 18.8 18.8 22.3 14 24C9.2 22.3 5.5 18.8 5.5 13.5V7L14 3.5Z" stroke="currentColor" />
          <circle cx="14" cy="13.5" r="2.5" stroke={accentStroke} />
        </>
      ) : kind === "fido" ? (
        <>
          <circle cx="14" cy="14" r="9" stroke={frameStroke} />
          <path d="M10.5 14.5C10.5 12.6 12.1 11 14 11C15.9 11 17.5 12.6 17.5 14.5V17.5" stroke={primaryStroke} />
          <circle cx="14" cy="14.5" r="1.3" fill={accentStroke} stroke="none" />
        </>
      ) : kind === "ai" ? (
        <>
          <rect x="4" y="6" width="12" height="9" rx="3" stroke="currentColor" />
          <rect x="12" y="13" width="12" height="9" rx="3" stroke={primaryStroke} />
        </>
      ) : (
        <>
          <rect x="4" y="5" width="20" height="18" rx="4" stroke={frameStroke} />
          <path d="M8.5 11.5H19.5M8.5 16.5H15.5" stroke={primaryStroke} />
        </>
      )}
    </svg>
  );
}
