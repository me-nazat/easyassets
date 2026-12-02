"use client";

import { useId, useState } from "react";
import { motion } from "framer-motion";
import { ChartFrame, ChartTooltipCard, useChartTheme } from "@/components/charts/kit";
import { INSTANT_TRANSITION, SPRINGS, useMotionSafe } from "@/lib/motion";

export interface AreaPoint {
  label: string;
  amount: number;
}

export interface ChartAreaGradientBlockProps {
  title?: string;
  subtitle?: string;
  series?: ReadonlyArray<AreaPoint>;
  unitPrefix?: string;
  loading?: boolean;
  error?: string;
  className?: string;
}

const DEFAULT_SERIES: AreaPoint[] = [
  { label: "Wk 1", amount: 24500 },
  { label: "Wk 2", amount: 31200 },
  { label: "Wk 3", amount: 28900 },
  { label: "Wk 4", amount: 36400 },
  { label: "Wk 5", amount: 41800 },
  { label: "Wk 6", amount: 46200 },
];

export function ChartAreaGradientBlock({
  title = "Monthly Liquidity Runway",
  subtitle = "Cumulative unassigned surplus after core bills",
  series = DEFAULT_SERIES,
  unitPrefix = "৳",
  loading = false,
  error,
  className,
}: ChartAreaGradientBlockProps) {
  const gradId = useId();
  const { enabled } = useMotionSafe();
  const theme = useChartTheme();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const valid = series.length >= 2;
  const maxVal = valid ? Math.max(...series.map((s) => s.amount)) : 1;
  const minVal = valid ? Math.min(...series.map((s) => s.amount)) * 0.85 : 0;
  const span = Math.max(1, maxVal - minVal);

  const w = 420;
  const h = 176;
  const padX = 24;
  const padY = 20;
  const bottomY = h - padY;

  const pts = series.map((pt, idx) => {
    const x = padX + (idx / Math.max(1, series.length - 1)) * (w - padX * 2);
    const y = bottomY - ((pt.amount - minVal) / span) * (h - padY * 2);
    return { x, y, ...pt };
  });

  const lineD = pts
    .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
  const areaD =
    pts.length > 0
      ? `${lineD} L ${pts[pts.length - 1].x.toFixed(1)} ${bottomY} L ${pts[0].x.toFixed(1)} ${bottomY} Z`
      : "";

  const hovered = hoverIdx !== null ? pts[hoverIdx] : null;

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
      <div className="relative h-full w-full">
        <svg viewBox={`0 0 ${w} ${h}`} className="h-44 w-full overflow-visible" role="img" aria-label={title}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--ea-primary-text)" stopOpacity={0.34} />
              <stop offset="100%" stopColor="var(--ea-primary-text)" stopOpacity={0.02} />
            </linearGradient>
          </defs>

          {[0.3, 0.6].map((frac) => {
            const y = padY + frac * (h - padY * 2);
            return (
              <line
                key={frac}
                x1={padX}
                x2={w - padX}
                y1={y}
                y2={y}
                stroke={theme.gridLine}
                strokeDasharray="3 4"
              />
            );
          })}

          {areaD ? <path d={areaD} fill={`url(#${gradId})`} /> : null}

          <motion.path
            d={lineD}
            fill="none"
            stroke="var(--ea-primary-text)"
            strokeWidth={2.5}
            strokeLinecap="round"
            initial={enabled ? { pathLength: 0.2, opacity: 0.4 } : false}
            animate={enabled ? { pathLength: 1, opacity: 1 } : undefined}
            transition={enabled ? SPRINGS.smooth : INSTANT_TRANSITION}
          />

          {pts.map((pt, idx) => (
            <g key={pt.label}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={hoverIdx === idx ? 5.5 : 3.5}
                fill="var(--ea-surface)"
                stroke="var(--ea-primary-text)"
                strokeWidth={2}
                className="cursor-pointer"
                onMouseEnter={() => setHoverIdx(idx)}
                onMouseLeave={() => setHoverIdx(null)}
              />
              <text
                x={pt.x}
                y={h - 4}
                textAnchor="middle"
                fill="var(--ea-ink-muted)"
                className="text-[length:var(--text-caption)] font-mono"
              >
                {pt.label}
              </text>
            </g>
          ))}
        </svg>

        {hovered ? (
          <div className="pointer-events-none absolute right-2 top-2 z-10">
            <ChartTooltipCard
              header={hovered.label}
              rows={[
                {
                  key: hovered.label,
                  label: "Surplus",
                  value: `${unitPrefix}${hovered.amount.toLocaleString()}`,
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
