"use client";

import { useId, useState } from "react";
import { motion } from "framer-motion";
import { formatChartCurrencyTick } from "@/lib/chart-format";
import { CHART_DURATIONS, CHART_EASE } from "@/lib/chart-motion";
import { formatCurrency } from "@/lib/currency";
import { derive24PointSparkline } from "@/lib/diagram-data";
import { INSTANT_TRANSITION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { ChartTooltipCard } from "@/components/charts/kit/ChartTooltip";

export type SparklineTone = "primary" | "emerald" | "rose" | "amber" | "delta";

const SPARKLINE_TONE_COLORS: Record<Exclude<SparklineTone, "delta">, string> = {
  primary: "var(--color-primary)",
  emerald: "var(--color-accent-emerald)",
  rose: "var(--color-accent-rose)",
  amber: "var(--color-accent-amber)",
};

export interface SparklineProps {
  values: ReadonlyArray<number>;
  tone?: SparklineTone;
  width?: number;
  height?: number;
  showArea?: boolean;
  showEndDot?: boolean;
  showReferenceLine?: boolean;
  deltaTint?: boolean;
  animate?: boolean;
  tooltip?: boolean;
  labels?: ReadonlyArray<string>;
  currency?: string;
  formatValue?: (value: number) => string;
  ariaLabel?: string;
  className?: string;
}

/**
 * Reusable Sparkline system across StatCards, table cells, goal cards, subscriptions, and accounts.
 * Returns null cleanly when fewer than 2 points exist or the series is completely flat (min === max),
 * never rendering an artificial horizontal line.
 */
export function Sparkline({
  values,
  tone = "primary",
  width = 96,
  height = 24,
  showArea = true,
  showEndDot = true,
  showReferenceLine = false,
  deltaTint = false,
  animate = true,
  tooltip = false,
  labels,
  currency,
  formatValue,
  ariaLabel,
  className,
}: SparklineProps) {
  const uid = useId();
  const { enabled: globalMotionEnabled } = useMotionSafe();
  const enabled = animate && globalMotionEnabled;
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const clean = values.filter((v) => typeof v === "number" && Number.isFinite(v));
  if (clean.length < 2) return null;

  const rawMin = Math.min(...clean);
  const rawMax = Math.max(...clean);
  if (rawMax - rawMin === 0) return null;

  const points24 = derive24PointSparkline(clean);
  if (points24.length < 2) return null;

  const min = Math.min(...points24);
  const max = Math.max(...points24);
  const span = max - min;
  if (span === 0) return null;

  const lastRaw = clean[clean.length - 1];
  const prevRaw = clean[clean.length - 2];
  const firstRaw = clean[0];
  const netDeltaUp = lastRaw >= firstRaw;
  const finalStepUp = lastRaw >= prevRaw;

  const baseColor =
    tone === "delta"
      ? netDeltaUp
        ? SPARKLINE_TONE_COLORS.emerald
        : SPARKLINE_TONE_COLORS.rose
      : SPARKLINE_TONE_COLORS[tone];

  const finalSegmentColor = deltaTint
    ? finalStepUp
      ? SPARKLINE_TONE_COLORS.emerald
      : SPARKLINE_TONE_COLORS.rose
    : baseColor;

  const areaGradId = `${uid}-area`;
  const strokeGradId = `${uid}-stroke`;
  const padX = 2.5;
  const padY = 3.5;

  const coords = points24.map((v, i) => {
    const x = padX + (i / (points24.length - 1)) * (width - padX * 2);
    const y = height - padY - ((v - min) / span) * (height - padY * 2);
    return { x, y, val: v };
  });

  const linePath = coords
    .map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(" ");
  const firstPt = coords[0];
  const lastPt = coords[coords.length - 1];
  const tailSplitIdx = Math.max(1, coords.length - 4);
  const tailSlice = coords.slice(tailSplitIdx);
  const tailPath = tailSlice
    .map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L${lastPt.x.toFixed(1)},${height} L${firstPt.x.toFixed(1)},${height} Z`;
  const avg = clean.reduce((s, v) => s + v, 0) / clean.length;
  const refY = height - padY - ((avg - min) / span) * (height - padY * 2);

  const dataKey = `${clean.length}-${min.toFixed(1)}-${max.toFixed(1)}-${lastPt.y.toFixed(1)}`;

  const formatReadout = (v: number) => {
    if (formatValue) return formatValue(v);
    if (currency) return formatCurrency(v, currency, { compact: true });
    return formatChartCurrencyTick(v, "BDT").replace(/^৳/, "");
  };

  const activeHoverIdx = hoveredIdx !== null ? Math.min(clean.length - 1, Math.max(0, hoveredIdx)) : null;
  const activeHoverPt =
    activeHoverIdx !== null
      ? {
          x: padX + (activeHoverIdx / Math.max(1, clean.length - 1)) * (width - padX * 2),
          y:
            height -
            padY -
            ((clean[activeHoverIdx] - min) / span) * (height - padY * 2),
          val: clean[activeHoverIdx],
          label: labels?.[activeHoverIdx] ?? `Pt ${activeHoverIdx + 1}`,
        }
      : null;

  return (
    <span
      className={cn("relative inline-flex shrink-0 items-center", className)}
      onMouseLeave={tooltip ? () => setHoveredIdx(null) : undefined}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width, height }}
        className="overflow-visible shrink-0"
        role={ariaLabel ? "img" : undefined}
        aria-label={ariaLabel}
        aria-hidden={ariaLabel ? undefined : true}
        onMouseMove={
          tooltip
            ? (e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const rel = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
                setHoveredIdx(Math.round(rel * (clean.length - 1)));
              }
            : undefined
        }
      >
        <defs>
          <linearGradient id={areaGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={baseColor} stopOpacity={0.12} />
            <stop offset="94%" stopColor={baseColor} stopOpacity={0} />
          </linearGradient>
          <linearGradient id={strokeGradId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={baseColor} stopOpacity={0.32} />
            <stop offset="40%" stopColor={baseColor} stopOpacity={0.84} />
            <stop offset="100%" stopColor={baseColor} stopOpacity={1} />
          </linearGradient>
        </defs>

        {showReferenceLine ? (
          <line
            x1={padX}
            x2={width - padX}
            y1={refY}
            y2={refY}
            stroke="var(--ea-border-strong)"
            strokeWidth={1}
            strokeDasharray="2 2"
            opacity={0.7}
          />
        ) : null}

        {showArea ? (
          <motion.path
            key={`${dataKey}-area`}
            d={areaPath}
            fill={`url(#${areaGradId})`}
            initial={enabled ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            transition={
              enabled
                ? {
                    duration: CHART_DURATIONS.areaDrawSec * 0.5,
                    delay: CHART_DURATIONS.areaFillDelaySec,
                    ease: CHART_EASE,
                  }
                : INSTANT_TRANSITION
            }
          />
        ) : null}

        <motion.path
          key={`${dataKey}-line`}
          d={linePath}
          fill="none"
          stroke={`url(#${strokeGradId})`}
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={enabled ? { pathLength: 0, opacity: 0.45 } : false}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={
            enabled
              ? {
                  pathLength: { duration: CHART_DURATIONS.areaDrawSec * 0.8, ease: CHART_EASE },
                  opacity: { duration: 0.18 },
                }
              : INSTANT_TRANSITION
          }
        />

        {deltaTint && tailSlice.length >= 2 ? (
          <motion.path
            key={`${dataKey}-delta`}
            d={tailPath}
            fill="none"
            stroke={finalSegmentColor}
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={enabled ? { pathLength: 0, opacity: 0 } : false}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={
              enabled
                ? {
                    pathLength: { duration: 0.35, delay: 0.42, ease: CHART_EASE },
                    opacity: { duration: 0.2, delay: 0.42 },
                  }
                : INSTANT_TRANSITION
            }
          />
        ) : null}

        {activeHoverPt ? (
          <>
            <line
              x1={activeHoverPt.x}
              x2={activeHoverPt.x}
              y1={0}
              y2={height}
              stroke="var(--ea-border-strong)"
              strokeWidth={1}
            />
            <circle
              cx={activeHoverPt.x}
              cy={activeHoverPt.y}
              r={2.8}
              fill={finalSegmentColor}
              stroke="var(--ea-surface)"
              strokeWidth={1.5}
            />
          </>
        ) : showEndDot ? (
          <>
            {enabled ? (
              <motion.circle
                key={`${dataKey}-halo`}
                cx={lastPt.x}
                cy={lastPt.y}
                r={3.5}
                fill={finalSegmentColor}
                initial={{ scale: 0.5, opacity: 0.42 }}
                animate={{ scale: [0.8, 2.2, 1], opacity: [0.42, 0.12, 0.18] }}
                transition={{ duration: 0.65, ease: CHART_EASE, delay: CHART_DURATIONS.areaFillDelaySec }}
              />
            ) : null}
            <motion.circle
              key={`${dataKey}-dot`}
              cx={lastPt.x}
              cy={lastPt.y}
              r={2.2}
              fill={finalSegmentColor}
              initial={enabled ? { scale: 0.4, opacity: 0 } : false}
              animate={{ scale: 1, opacity: 1 }}
              transition={
                enabled
                  ? { ...SPRINGS.bouncy, delay: CHART_DURATIONS.areaFillDelaySec }
                  : INSTANT_TRANSITION
              }
            />
          </>
        ) : null}
      </svg>

      {tooltip && activeHoverPt ? (
        <div className="pointer-events-none absolute bottom-full right-0 mb-2 z-30">
          <ChartTooltipCard
            className="min-w-[144px] py-1.5 px-2.5"
            rows={[
              {
                key: "pt",
                label: activeHoverPt.label,
                value: formatReadout(activeHoverPt.val),
                color: finalSegmentColor,
              },
            ]}
          />
        </div>
      ) : null}
    </span>
  );
}
