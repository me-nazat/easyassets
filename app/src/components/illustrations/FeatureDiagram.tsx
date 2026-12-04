"use client";

import { useId } from "react";
import { motion } from "framer-motion";
import { CHART_EASE } from "@/lib/chart-motion";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { useInViewOnce } from "@/components/motion/useInViewOnce";
import { cn } from "@/lib/utils";

interface WireSpec {
  id: string;
  d: string;
  color: string;
  tStart: number;
  tEnd: number;
}

const CYCLE_DURATION_SEC = 4.8;

/**
 * Architectural system schematic showing how EasyAssets modules connect:
 * Left Inputs -> Deterministic Finance Kernel -> Decision & Export Surfaces.
 *
 * Wave pacing (4.8s cycle):
 * - Inbound orbs glide ~1.50s along left->center Bezier curves (t = 0.00s..1.66s)
 * - Kernel border/dot emits a subtle micro-pulse on arrival/dispatch (t = 1.40s..1.92s)
 * - Outbound orbs glide ~1.50s along center->right Bezier curves (t = 1.48s..3.14s)
 * - Deliberate 1.66s calm rest/pause (t = 3.14s..4.80s) before the next wave fires.
 */
export function FeatureDiagram({ className }: { className?: string }) {
  const { enabled } = useMotionSafe();
  const { ref, inView } = useInViewOnce<HTMLDivElement>({
    threshold: 0.12,
    rootMargin: "40px 0px",
  });
  const uid = useId().replace(/:/g, "");

  const modules = [
    { x: 24, y: 26, title: "Banks & Wallets", meta: "BDT + 9 FX pairs", accent: "var(--ea-gold)" },
    { x: 24, y: 112, title: "CSV & Receipts", meta: "Deduplicated import", accent: "var(--ea-primary-text)" },
    { x: 24, y: 198, title: "Shared Ledgers", meta: "Trips & Households", accent: "var(--color-accent-emerald)" },
    { x: 256, y: 98, title: "EasyAssets Kernel", meta: "Private Vault · Health", accent: "var(--ea-gold)" },
    { x: 500, y: 26, title: "Cash-Flow Guardrails", meta: "Waterfalls & Bullets", accent: "var(--ea-gold)" },
    { x: 500, y: 112, title: "Forecast & FIRE", meta: "Confidence Bands", accent: "var(--color-accent-emerald)" },
    { x: 500, y: 198, title: "AI Coach & Audit", meta: "BYOK + PDF/XLSX", accent: "var(--ea-primary-text)" },
  ];

  // Normalized timing fractions within the 4.8s master cycle
  const wires: readonly WireSpec[] = [
    // Inbound (Left -> Center): ~1.50s travel (0.3125 of 4.8s)
    { id: "in-0", d: "M 188 54 C 222 54, 224 126, 256 126", color: "var(--ea-gold)", tStart: 0, tEnd: 0.3125 },
    { id: "in-1", d: "M 188 140 C 218 140, 224 134, 256 134", color: "var(--ea-primary-text)", tStart: 0.017, tEnd: 0.3295 },
    { id: "in-2", d: "M 188 226 C 222 226, 224 142, 256 142", color: "var(--color-accent-emerald)", tStart: 0.034, tEnd: 0.3465 },
    // Outbound (Center -> Right): ~1.50s travel, finishing at 0.6542 (3.14s) -> 1.66s pause until 4.8s
    { id: "out-0", d: "M 432 126 C 466 126, 466 54, 500 54", color: "var(--ea-gold)", tStart: 0.308, tEnd: 0.6205 },
    { id: "out-1", d: "M 432 134 C 464 134, 468 140, 500 140", color: "var(--color-accent-emerald)", tStart: 0.325, tEnd: 0.6375 },
    { id: "out-2", d: "M 432 142 C 466 142, 466 226, 500 226", color: "var(--ea-primary-text)", tStart: 0.342, tEnd: 0.6545 },
  ];

  const animateOrbs = enabled && inView;

  return (
    <motion.div
      ref={ref}
      data-ambient="feature-diagram-orbs"
      data-visible={inView ? "true" : "false"}
      initial={enabled ? { opacity: 0, y: 24, scale: 0.96 } : false}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={enabled ? SPRINGS.smooth : INSTANT_TRANSITION}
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
        <defs>
          <filter id={`${uid}-orb-glow`} x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="2.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          {wires.map((w) => (
            <path key={`def-${w.id}`} id={`${uid}-${w.id}`} d={w.d} />
          ))}
        </defs>

        {/* Curved Bezier Connector Paths */}
        {wires.map((w, idx) => (
          <motion.path
            key={w.id}
            d={w.d}
            fill="none"
            stroke={w.color}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeOpacity={0.62}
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

        {/* Continuous Glowing Circular Orbs along Exact Bezier <mpath> Curves */}
        {animateOrbs
          ? wires.map((w) => {
              const tIn = Number((w.tStart + 0.036).toFixed(4));
              const tOut = Number((w.tEnd - 0.042).toFixed(4));
              const keyPoints = w.tStart === 0 ? "0;1;1" : "0;0;1;1";
              const keyTimes =
                w.tStart === 0 ? `0;${w.tEnd};1` : `0;${w.tStart};${w.tEnd};1`;
              const keySplines =
                w.tStart === 0
                  ? "0.22 1 0.36 1; 0 0 1 1"
                  : "0 0 1 1; 0.22 1 0.36 1; 0 0 1 1";
              const opacityValues = w.tStart === 0 ? "0;1;1;0;0" : "0;0;1;1;0;0";
              const opacityTimes =
                w.tStart === 0
                  ? `0;${tIn};${tOut};${w.tEnd};1`
                  : `0;${w.tStart};${tIn};${tOut};${w.tEnd};1`;

              return (
                <g key={`orb-${w.id}`} opacity="0" filter={`url(#${uid}-orb-glow)`} className="pointer-events-none">
                  <circle cx="0" cy="0" r="6.8" fill={w.color} fillOpacity="0.26" />
                  <circle cx="0" cy="0" r="3.1" fill={w.color} />
                  <circle cx="0" cy="0" r="1.2" fill="var(--ea-surface)" fillOpacity="0.9" />
                  <animateMotion
                    dur={`${CYCLE_DURATION_SEC}s`}
                    repeatCount="indefinite"
                    calcMode="spline"
                    keyPoints={keyPoints}
                    keyTimes={keyTimes}
                    keySplines={keySplines}
                  >
                    <mpath href={`#${uid}-${w.id}`} />
                  </animateMotion>
                  <animate
                    attributeName="opacity"
                    dur={`${CYCLE_DURATION_SEC}s`}
                    repeatCount="indefinite"
                    values={opacityValues}
                    keyTimes={opacityTimes}
                  />
                </g>
              );
            })
          : null}

        {/* Module Nodes */}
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
              {isCenter && animateOrbs ? (
                <rect
                  x={m.x}
                  y={m.y}
                  width={w}
                  height={h}
                  rx="12"
                  fill="none"
                  stroke="var(--color-accent-emerald)"
                  strokeWidth="2.2"
                  strokeOpacity="0"
                >
                  <animate
                    attributeName="stroke-opacity"
                    dur={`${CYCLE_DURATION_SEC}s`}
                    repeatCount="indefinite"
                    values="0;0;0.78;0;0"
                    keyTimes="0;0.29;0.34;0.43;1"
                  />
                </rect>
              ) : null}

              <circle cx={m.x + 16} cy={m.y + 21} r="3.5" fill={m.accent} />
              {isCenter && animateOrbs ? (
                <circle
                  cx={m.x + 16}
                  cy={m.y + 21}
                  r="4"
                  fill="none"
                  stroke="var(--color-accent-emerald)"
                  strokeWidth="1.6"
                  opacity="0"
                >
                  <animate
                    attributeName="r"
                    dur={`${CYCLE_DURATION_SEC}s`}
                    repeatCount="indefinite"
                    values="4;4;10.5;12;4"
                    keyTimes="0;0.29;0.34;0.43;1"
                  />
                  <animate
                    attributeName="opacity"
                    dur={`${CYCLE_DURATION_SEC}s`}
                    repeatCount="indefinite"
                    values="0;0;0.7;0;0"
                    keyTimes="0;0.29;0.34;0.43;1"
                  />
                </circle>
              ) : null}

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
    </motion.div>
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
  const primaryStroke = monochrome ? "currentColor" : "var(--ea-gold)";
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
