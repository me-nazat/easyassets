"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ChartFrame, ChartTooltipCard, useChartTheme } from "@/components/charts/kit";
import { INSTANT_TRANSITION, SPRINGS, useMotionSafe } from "@/lib/motion";

export interface RadarAxisPoint {
  axis: string;
  score: number;
}

export interface ChartRadarDotsBlockProps {
  title?: string;
  subtitle?: string;
  axes?: ReadonlyArray<RadarAxisPoint>;
  loading?: boolean;
  error?: string;
  className?: string;
}

const DEFAULT_AXES: RadarAxisPoint[] = [
  { axis: "Savings Rate", score: 86 },
  { axis: "Runway", score: 82 },
  { axis: "Budget Fit", score: 91 },
  { axis: "Debt Safety", score: 94 },
  { axis: "Consistency", score: 78 },
];

export function ChartRadarDotsBlock({
  title = "Financial Resilience Radar",
  subtitle = "Normalized 0–100 score across five monthly pillars",
  axes = DEFAULT_AXES,
  loading = false,
  error,
  className,
}: ChartRadarDotsBlockProps) {
  const { enabled } = useMotionSafe();
  const theme = useChartTheme();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const valid = axes.length >= 3;
  const cx = 130;
  const cy = 104;
  const maxR = 72;

  const ringPoints = (scale: number) =>
    axes
      .map((_, i) => {
        const angle = -Math.PI / 2 + (i / axes.length) * Math.PI * 2;
        return `${(cx + Math.cos(angle) * maxR * scale).toFixed(1)},${(cy + Math.sin(angle) * maxR * scale).toFixed(1)}`;
      })
      .join(" ");

  const vertices = axes.map((item, i) => {
    const angle = -Math.PI / 2 + (i / axes.length) * Math.PI * 2;
    const ratio = Math.min(1, Math.max(0.08, item.score / 100));
    return {
      ...item,
      x: cx + Math.cos(angle) * maxR * ratio,
      y: cy + Math.sin(angle) * maxR * ratio,
      lx: cx + Math.cos(angle) * (maxR + 18),
      ly: cy + Math.sin(angle) * (maxR + 14),
    };
  });

  const polygonStr = vertices.map((v) => `${v.x.toFixed(1)},${v.y.toFixed(1)}`).join(" ");
  const active = hoveredIdx !== null ? vertices[hoveredIdx] : null;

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
      <div className="relative flex h-full items-center justify-center">
        <svg viewBox="0 0 260 208" className="h-44 w-full max-w-xs" role="img" aria-label={title}>
          {[0.33, 0.66, 1].map((scale) => (
            <polygon
              key={scale}
              points={ringPoints(scale)}
              fill="none"
              stroke={theme.gridLine}
              strokeWidth={1}
            />
          ))}

          {vertices.map((v) => (
            <line
              key={`spoke-${v.axis}`}
              x1={cx}
              y1={cy}
              x2={v.x}
              y2={v.y}
              stroke={theme.gridLine}
            />
          ))}

          <motion.polygon
            points={polygonStr}
            fill="var(--ea-primary-text)"
            fillOpacity={0.18}
            stroke="var(--ea-primary-text)"
            strokeWidth={2}
            initial={enabled ? { opacity: 0, scale: 0.9 } : false}
            animate={enabled ? { opacity: 1, scale: 1 } : undefined}
            transition={enabled ? SPRINGS.smooth : INSTANT_TRANSITION}
          />

          {vertices.map((v, idx) => (
            <g key={v.axis}>
              <circle
                cx={v.x}
                cy={v.y}
                r={hoveredIdx === idx ? 5.5 : 3.5}
                fill="var(--ea-surface)"
                stroke="var(--ea-primary-text)"
                strokeWidth={2}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
              <text
                x={v.lx}
                y={v.ly}
                textAnchor="middle"
                fill="var(--ea-ink-muted)"
                className="text-[length:var(--text-caption)] font-medium"
              >
                {v.axis}
              </text>
            </g>
          ))}
        </svg>

        {active ? (
          <div className="pointer-events-none absolute right-2 top-2 z-10">
            <ChartTooltipCard
              header={active.axis}
              rows={[
                {
                  key: active.axis,
                  label: "Score",
                  value: `${active.score} / 100`,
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
