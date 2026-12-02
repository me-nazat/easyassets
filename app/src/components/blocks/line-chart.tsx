"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ChartFrame, ChartTooltipCard, useChartTheme } from "@/components/charts/kit";
import { INSTANT_TRANSITION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface LineChartPoint {
  label: string;
  value: number;
}

export interface LineChartBlockProps {
  title?: string;
  subtitle?: string;
  series?: ReadonlyArray<LineChartPoint>;
  unitPrefix?: string;
  loading?: boolean;
  error?: string;
  className?: string;
}

const DEFAULT_SERIES: LineChartPoint[] = [
  { label: "Jul", value: 920000 },
  { label: "Aug", value: 965000 },
  { label: "Sep", value: 1018000 },
  { label: "Oct", value: 1094000 },
  { label: "Nov", value: 1162000 },
  { label: "Dec", value: 1248000 },
];

export function LineChartBlock({
  title = "Net Worth Trajectory",
  subtitle = "Six-month consolidated asset balance in BDT",
  series = DEFAULT_SERIES,
  unitPrefix = "৳",
  loading = false,
  error,
  className,
}: LineChartBlockProps) {
  const { enabled } = useMotionSafe();
  const theme = useChartTheme();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const valid = series.length >= 2;
  const minVal = valid ? Math.min(...series.map((p) => p.value)) : 0;
  const maxVal = valid ? Math.max(...series.map((p) => p.value)) : 1;
  const range = Math.max(1, maxVal - minVal);

  const w = 420;
  const h = 180;
  const padX = 28;
  const padY = 22;

  const coords = series.map((pt, idx) => {
    const x = padX + (idx / Math.max(1, series.length - 1)) * (w - padX * 2);
    const y = h - padY - ((pt.value - minVal) / range) * (h - padY * 2);
    return { x, y, ...pt };
  });

  const pathD = coords
    .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");

  const activePoint = hoveredIdx !== null ? coords[hoveredIdx] : coords[coords.length - 1];

  return (
    <ChartFrame
      title={title}
      subtitle={subtitle}
      size="sm"
      loading={loading}
      error={error}
      isEmpty={!valid}
      ariaLabel={title}
      className={className}
    >
      <div className="relative flex h-full w-full flex-col justify-between">
        <div className="flex items-center justify-between text-xs text-[var(--ea-ink-muted)] px-1">
          <span>
            {activePoint ? `${activePoint.label}: ${unitPrefix}${activePoint.value.toLocaleString()}` : ""}
          </span>
          <span className="font-mono text-[var(--ea-emerald-text)]">
            Peak {unitPrefix}
            {maxVal.toLocaleString()}
          </span>
        </div>

        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="h-44 w-full overflow-visible"
          role="img"
          aria-label={title}
        >
          {[0.25, 0.5, 0.75].map((tick) => {
            const y = padY + tick * (h - padY * 2);
            return (
              <line
                key={tick}
                x1={padX}
                x2={w - padX}
                y1={y}
                y2={y}
                stroke={theme.gridLine}
                strokeDasharray="3 4"
              />
            );
          })}

          <motion.path
            d={pathD}
            fill="none"
            stroke="var(--ea-primary-text)"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={enabled ? { pathLength: 0.2, opacity: 0.5 } : false}
            animate={enabled ? { pathLength: 1, opacity: 1 } : undefined}
            transition={enabled ? SPRINGS.smooth : INSTANT_TRANSITION}
          />

          {coords.map((pt, idx) => {
            const isHovered = hoveredIdx === idx;
            return (
              <g key={pt.label}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 6 : 4}
                  fill="var(--ea-surface)"
                  stroke="var(--ea-primary-text)"
                  strokeWidth={2}
                  className="cursor-pointer transition-all"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
                <text
                  x={pt.x}
                  y={h - 4}
                  textAnchor="middle"
                  fill="var(--ea-ink-muted)"
                  className={cn("text-[length:var(--text-caption)] font-mono")}
                >
                  {pt.label}
                </text>
              </g>
            );
          })}
        </svg>

        {hoveredIdx !== null && activePoint ? (
          <div className="pointer-events-none absolute right-2 top-6 z-10">
            <ChartTooltipCard
              header={activePoint.label}
              rows={[
                {
                  key: activePoint.label,
                  label: "Value",
                  value: `${unitPrefix}${activePoint.value.toLocaleString()}`,
                  color: theme.primary,
                },
              ]}
            />
          </div>
        ) : null}
      </div>
    </ChartFrame>
  );
}
