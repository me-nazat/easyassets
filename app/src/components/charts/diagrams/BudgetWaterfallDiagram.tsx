"use client";

import { useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  computeNiceAxisDomain,
  computeNiceTicks,
  formatChartCurrencyTick,
} from "@/lib/chart-format";
import { CHART_DURATIONS, CHART_EASE } from "@/lib/chart-motion";
import { formatCurrency } from "@/lib/currency";
import { deriveBudgetWaterfallData } from "@/lib/diagram-data";
import { INSTANT_TRANSITION, useMotionSafe } from "@/lib/motion";
import { ChartFrame, FloatingChartTooltip, useChartTheme } from "@/components/charts/kit";

export function BudgetWaterfallDiagram({
  monthlyIncome,
  budgets,
  currency,
  loading = false,
  error,
  onRetry,
}: {
  monthlyIncome: number;
  budgets: ReadonlyArray<{ category: string; limit: number; spent: number }>;
  currency: string;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
}) {
  const { enabled } = useMotionSafe();
  const theme = useChartTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [cursorPt, setCursorPt] = useState<{ x: number; y: number; w: number; h: number }>({
    x: 420,
    y: 48,
    w: 700,
    h: 264,
  });

  const waterfall = useMemo(
    () => deriveBudgetWaterfallData({ monthlyIncome, budgets }),
    [monthlyIncome, budgets]
  );

  const vals = waterfall.steps.flatMap((s) => [s.baselineStart, s.baselineEnd]);
  const domain = computeNiceAxisDomain(vals, { allowNegative: true, fallbackMax: 50000 });
  const yTicks = computeNiceTicks(domain, 6);

  const svgW = 700;
  const svgH = 260;
  const padL = 62;
  const padR = 16;
  const padT = 18;
  const padB = 38;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const [domMin, domMax] = domain;
  const domSpan = Math.max(1, domMax - domMin);

  const mapY = (v: number) => padT + ((domMax - v) / domSpan) * plotH;
  const count = Math.max(1, waterfall.steps.length);
  const stepBand = plotW / count;
  const barW = Math.min(46, Math.max(18, stepBand * 0.56));

  const dataTable = useMemo(
    () => ({
      caption: `Budget waterfall deductions in ${currency}`,
      headers: ["Step", "Change", "Running Balance"],
      rows: waterfall.steps.map((s) => [
        s.label,
        formatCurrency(s.delta, currency, { showSign: s.kind !== "income" && s.kind !== "net" }),
        formatCurrency(s.baselineEnd, currency),
      ]),
    }),
    [waterfall.steps, currency]
  );

  const activeStep = hoveredIdx !== null ? waterfall.steps[hoveredIdx] ?? null : null;

  return (
    <ChartFrame
      size="lg"
      height={272}
      loading={loading}
      error={error}
      isEmpty={waterfall.isEmpty}
      onRetry={onRetry}
      skeletonKind="waterfall"
      emptyIllustration="budgets"
      emptyTitle="Configure budgets to see cash-flow deductions"
      emptyHint="Add category guardrails below to inspect how period income steps down into net savings."
      emptyActionLabel="Create a budget"
      emptyActionHref="/budget"
      ariaLabel={`Budget waterfall bridge starting from ${formatCurrency(waterfall.totalIncome, currency)} down to ${formatCurrency(waterfall.netRemaining, currency)} net remaining`}
      dataTable={dataTable}
    >
      <div
        ref={containerRef}
        className="relative"
        onMouseMove={(e) => {
          const rect = containerRef.current?.getBoundingClientRect();
          if (!rect) return;
          setCursorPt({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
            w: rect.width,
            h: rect.height,
          });
        }}
      >
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="h-[264px] w-full overflow-visible"
          role="img"
          aria-label="Budget deduction waterfall diagram"
        >
          {/* Horizontal hairline grid + <=6 Y-axis ticks */}
          {yTicks.map((tick) => {
            const y = mapY(tick);
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  x2={svgW - padR}
                  y1={y}
                  y2={y}
                  stroke={tick === 0 ? theme.borderStrong : theme.gridLine}
                  strokeDasharray={tick === 0 ? undefined : "3 3"}
                  strokeWidth={1}
                />
                <text
                  x={padL - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fill={theme.inkMuted}
                  fontSize="11"
                  className="tabular-nums"
                >
                  {formatChartCurrencyTick(tick, currency)}
                </text>
              </g>
            );
          })}

          {/* Step connector hairlines & floating bars animating left -> right */}
          {waterfall.steps.map((step, idx) => {
            const cx = padL + idx * stepBand + stepBand / 2;
            const x = cx - barW / 2;
            const yTop = Math.min(mapY(step.baselineStart), mapY(step.baselineEnd));
            const yBot = Math.max(mapY(step.baselineStart), mapY(step.baselineEnd));
            const h = Math.max(4, yBot - yTop);
            const nextStep = waterfall.steps[idx + 1];
            const barColor =
              step.kind === "income"
                ? theme.primary
                : step.kind === "net"
                  ? theme.emerald
                  : step.kind === "overspent"
                    ? theme.rose
                    : theme.resolveCategoryColor(step.label, step.colorSlot);
            const isActive = hoveredIdx === idx;
            const dimmed = hoveredIdx !== null && !isActive;

            return (
              <g key={step.id}>
                {nextStep ? (
                  <motion.line
                    x1={x + barW}
                    x2={padL + (idx + 1) * stepBand + stepBand / 2 - barW / 2}
                    y1={mapY(step.baselineEnd)}
                    y2={mapY(step.baselineEnd)}
                    stroke={theme.borderStrong}
                    strokeWidth={1.25}
                    initial={enabled ? { pathLength: 0, opacity: 0.25 } : false}
                    whileInView={{ pathLength: 1, opacity: 1 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={
                      enabled
                        ? {
                            duration: 0.24,
                            delay: idx * 0.055 + 0.14,
                            ease: CHART_EASE,
                          }
                        : INSTANT_TRANSITION
                    }
                  />
                ) : null}
                <motion.rect
                  x={x}
                  y={yTop}
                  width={barW}
                  height={h}
                  rx={5}
                  fill={barColor}
                  fillOpacity={dimmed ? 0.4 : isActive ? 1 : 0.88}
                  initial={enabled ? { scaleY: 0 } : false}
                  whileInView={{ scaleY: 1 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={
                    enabled
                      ? {
                          duration: CHART_DURATIONS.barGrowSec,
                          delay: idx * 0.055,
                          ease: CHART_EASE,
                        }
                      : INSTANT_TRANSITION
                  }
                  style={{
                    transformOrigin: `${cx}px ${step.delta >= 0 ? yBot : yTop}px`,
                  }}
                  tabIndex={0}
                  role="button"
                  aria-label={`${step.label}: ${formatCurrency(step.delta, currency)} (running ${formatCurrency(step.baselineEnd, currency)})`}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onFocus={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onBlur={() => setHoveredIdx(null)}
                  className="cursor-pointer outline-none focus-visible:stroke-[var(--ea-ink)]"
                />
                <text
                  x={cx}
                  y={yTop - 5}
                  textAnchor="middle"
                  fill={step.kind === "overspent" ? theme.roseText : theme.inkSecondary}
                  fontSize="10"
                  fontWeight="600"
                  className="tabular-nums"
                >
                  {formatChartCurrencyTick(step.delta, currency)}
                </text>
                <text
                  x={cx}
                  y={svgH - 14}
                  textAnchor="middle"
                  fill={theme.inkMuted}
                  fontSize="10.5"
                >
                  {step.label.length > 9 ? `${step.label.slice(0, 8)}…` : step.label}
                </text>
              </g>
            );
          })}
        </svg>

        <FloatingChartTooltip
          visible={Boolean(activeStep)}
          x={cursorPt.x}
          y={cursorPt.y}
          containerWidth={cursorPt.w}
          containerHeight={cursorPt.h}
          header={activeStep?.label}
          rows={
            activeStep
              ? [
                  {
                    key: "step",
                    label:
                      activeStep.kind === "income"
                        ? "Starting Pool"
                        : activeStep.kind === "net"
                          ? "Net Balance"
                          : "Step Outflow",
                    value: formatCurrency(activeStep.delta, currency, {
                      showSign: activeStep.kind !== "income" && activeStep.kind !== "net",
                    }),
                    color:
                      activeStep.kind === "overspent"
                        ? theme.rose
                        : activeStep.kind === "net"
                          ? theme.emerald
                          : theme.primary,
                  },
                  {
                    key: "running",
                    label: "Running Balance",
                    value: formatCurrency(activeStep.baselineEnd, currency),
                    color: theme.inkMuted,
                  },
                ]
              : []
          }
        />
      </div>
    </ChartFrame>
  );
}
