"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { deriveHealthRadarPillars } from "@/lib/diagram-data";
import { CHART_SPRING } from "@/lib/chart-motion";
import type { HealthScoreBreakdown } from "@/lib/finance-math";
import { INSTANT_TRANSITION, useMotionSafe } from "@/lib/motion";
import { ChartFrame, ChartTooltipCard, useChartTheme } from "@/components/charts/kit";

export function FinancialHealthRadarDiagram({
  breakdown,
  loading = false,
  error,
  onRetry,
}: {
  breakdown: HealthScoreBreakdown;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
}) {
  const { enabled } = useMotionSafe();
  const theme = useChartTheme();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const { totalScore, pillars } = useMemo(
    () => deriveHealthRadarPillars(breakdown),
    [breakdown]
  );

  const cx = 160;
  const cy = 132;
  const maxR = 88;
  const rings = [0.2, 0.4, 0.6, 0.8, 1];

  const coordsForRing = (ratio: number) =>
    pillars
      .map((_, i) => {
        const angle = -Math.PI / 2 + (i / 5) * Math.PI * 2;
        const x = cx + Math.cos(angle) * maxR * ratio;
        const y = cy + Math.sin(angle) * maxR * ratio;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");

  const vertexPoints = useMemo(
    () =>
      pillars.map((p, i) => {
        const angle = -Math.PI / 2 + (i / 5) * Math.PI * 2;
        const r = maxR * Math.max(0.08, p.normalizedPct / 100);
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        const labelR = maxR + 22;
        const lx = cx + Math.cos(angle) * labelR;
        const ly = cy + Math.sin(angle) * labelR;
        return { ...p, idx: i, angle, x, y, lx, ly };
      }),
    [pillars]
  );

  const polygonPoints = vertexPoints.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ");
  const activePillar = hoveredIdx !== null ? vertexPoints[hoveredIdx] ?? null : null;

  const dataTable = useMemo(
    () => ({
      caption: `5-Pillar Financial Health Radar (${totalScore}/100 total)`,
      headers: ["Pillar", "Points", "Max", "Metric"],
      rows: pillars.map((p) => [p.label, p.score, p.max, p.metricLabel]),
    }),
    [pillars, totalScore]
  );

  return (
    <ChartFrame
      size="md"
      height={264}
      loading={loading}
      error={error}
      onRetry={onRetry}
      skeletonKind="radar"
      ariaLabel={`5-pillar health radar totaling ${totalScore} out of 100 across ${pillars.map((p) => `${p.label} ${p.score} of ${p.max}`).join(", ")}`}
      dataTable={dataTable}
    >
      <div className="relative flex flex-col items-center">
        <svg
          viewBox="-38 -8 396 280"
          className="h-[256px] w-full max-w-[360px]"
          role="img"
          aria-label={`Financial health 5-axis radar totaling ${totalScore}/100`}
        >
          {/* 5 Concentric Pentagon Web Rings */}
          {rings.map((r) => (
            <polygon
              key={r}
              points={coordsForRing(r)}
              fill="none"
              stroke={theme.gridLine}
              strokeWidth={1}
            />
          ))}

          {/* Radial Axis Spokes */}
          {vertexPoints.map((pt) => {
            const ox = cx + Math.cos(pt.angle) * maxR;
            const oy = cy + Math.sin(pt.angle) * maxR;
            return (
              <line
                key={`spoke-${pt.key}`}
                x1={cx}
                y1={cy}
                x2={ox}
                y2={oy}
                stroke={theme.gridLine}
                strokeWidth={1}
              />
            );
          })}

          {/* Animated Morphing Radar Polygon */}
          <motion.polygon
            initial={false}
            animate={{ points: polygonPoints }}
            transition={enabled ? CHART_SPRING : INSTANT_TRANSITION}
            fill={theme.primary}
            fillOpacity={0.22}
            stroke={theme.primary}
            strokeWidth={2}
            strokeLinejoin="round"
          />

          {/* Interactive Vertex Dots & Pillar Labels */}
          {vertexPoints.map((pt) => {
            const isActive = hoveredIdx === pt.idx;
            const anchor =
              Math.abs(Math.cos(pt.angle)) < 0.2
                ? "middle"
                : Math.cos(pt.angle) > 0
                  ? "start"
                  : "end";

            return (
              <g key={pt.key}>
                <text
                  x={pt.lx}
                  y={pt.ly}
                  textAnchor={anchor}
                  fill={isActive ? theme.primaryText : theme.inkSecondary}
                  fontSize="10.5"
                  fontWeight="600"
                >
                  {pt.label}
                </text>
                <text
                  x={pt.lx}
                  y={pt.ly + 12}
                  textAnchor={anchor}
                  fill={theme.inkMuted}
                  fontSize="9.5"
                  fontWeight="600"
                >
                  {pt.score}/{pt.max}
                </text>
                <motion.g
                  initial={false}
                  animate={{ x: pt.x, y: pt.y }}
                  transition={enabled ? CHART_SPRING : INSTANT_TRANSITION}
                >
                  <circle
                    cx={0}
                    cy={0}
                    r={isActive ? 5.5 : 4}
                    fill={isActive ? theme.emerald : theme.primary}
                    stroke={theme.surface}
                    strokeWidth={2}
                    tabIndex={0}
                    role="button"
                    aria-label={`${pt.label}: ${pt.score} out of ${pt.max} (${pt.metricLabel})`}
                    onMouseEnter={() => setHoveredIdx(pt.idx)}
                    onFocus={() => setHoveredIdx(pt.idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    onBlur={() => setHoveredIdx(null)}
                    className="cursor-pointer outline-none focus-visible:stroke-[var(--ea-ink)]"
                  />
                </motion.g>
              </g>
            );
          })}
        </svg>

        {activePillar ? (
          <div className="pointer-events-none absolute top-1 right-1 z-20">
            <ChartTooltipCard
              header={activePillar.label}
              rows={[
                {
                  key: activePillar.key,
                  label: "Pillar Score",
                  value: `${activePillar.score} / ${activePillar.max}`,
                  color: theme.primary,
                },
                {
                  key: "metric",
                  label: "Telemetry",
                  value: activePillar.metricLabel,
                  color: theme.emerald,
                },
              ]}
            />
          </div>
        ) : null}
      </div>
    </ChartFrame>
  );
}
