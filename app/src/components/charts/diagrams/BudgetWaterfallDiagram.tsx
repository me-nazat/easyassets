"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  computeNiceAxisDomain,
  computeNiceTicks,
  formatChartCurrencyTick,
} from "@/lib/chart-format";
import { CHART_DURATIONS, CHART_EASE } from "@/lib/chart-motion";
import { formatCurrency } from "@/lib/currency";
import { deriveBudgetWaterfallData } from "@/lib/diagram-data";
import { INSTANT_TRANSITION, MOTION, useMotionSafe } from "@/lib/motion";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { CHART_FONT_FAMILY, ChartFrame, ChartSvgText, FloatingChartTooltip, useChartTheme } from "@/components/charts/kit";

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
  const [cascadeIdx, setCascadeIdx] = useState<number | null>(null);
  const [inViewEntered, setInViewEntered] = useState(false);
  const cascadeTriggeredRef = useRef(false);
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

  useEffect(() => {
    if (!enabled || !inViewEntered || waterfall.isEmpty || waterfall.steps.length === 0) return;
    if (cascadeTriggeredRef.current) return;
    cascadeTriggeredRef.current = true;
    const stepMs = Math.round(CHART_DURATIONS.waterfallStaggerSec * 1000);
    const timers: number[] = [];
    waterfall.steps.forEach((_, idx) => {
      const id = window.setTimeout(() => {
        setCascadeIdx(idx);
      }, idx * stepMs);
      timers.push(id);
    });
    const endId = window.setTimeout(() => {
      setCascadeIdx(null);
    }, waterfall.steps.length * stepMs + MOTION.durationsMs.counterReroll);
    timers.push(endId);
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [enabled, inViewEntered, waterfall.isEmpty, waterfall.steps]);

  const vals = waterfall.steps.flatMap((s) => [s.baselineStart, s.baselineEnd]);
  const hasNegative = vals.some((v) => v < 0);
  const domain = computeNiceAxisDomain(vals, { allowNegative: hasNegative, fallbackMax: 50000 });
  const [domMin, domMax] = domain;
  const yTicks = computeNiceTicks(domain, 6).filter((t) => t >= domMin && t <= domMax);

  const svgW = 700;
  const svgH = 260;
  const padL = 62;
  const padR = 16;
  const padT = 18;
  const padB = 38;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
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
  const rollingStep =
    activeStep ?? (cascadeIdx !== null ? waterfall.steps[cascadeIdx] ?? null : null);
  const runningBalanceTarget = rollingStep ? rollingStep.baselineEnd : waterfall.netRemaining;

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
      <motion.div
        ref={containerRef}
        initial={false}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: 0.15 }}
        onViewportEnter={() => setInViewEntered(true)}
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
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[var(--ea-ink-muted)]">
            {activeStep
              ? `Cascade through ${activeStep.label}`
              : "Sequential cumulative cash-flow cascade"}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/70 px-2.5 py-0.5 font-semibold text-[var(--ea-ink)] tabular-nums">
            <span className="text-[10px] uppercase tracking-wider text-[var(--ea-ink-muted)]">
              Running Balance
            </span>
            <AnimatedCounter
              value={runningBalanceTarget}
              currency={currency}
              durationMs={cascadeIdx !== null && !activeStep ? MOTION.durationsMs.hoverLift : undefined}
            />
          </span>
        </div>
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="ea-chart-svg h-[264px] w-full overflow-visible"
          role="img"
          aria-label="Budget deduction waterfall diagram"
        >
          {/* Horizontal hairline grid + <=6 Y-axis ticks clamped cleanly inside [domMin, domMax] */}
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
                <ChartSvgText
                  x={padL - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fill={theme.inkMuted}
                  fontSize="11"
                  fontFamily={CHART_FONT_FAMILY}
                  className="tabular-nums"
                >
                  {formatChartCurrencyTick(tick, currency)}
                </ChartSvgText>
              </g>
            );
          })}

          {/* Step connector hairlines & floating bars animating left -> right */}
          {(() => {
            const placedLabels: Array<{ x: number; y: number }> = [];
            return waterfall.steps.map((step, idx) => {
              const cx = padL + idx * stepBand + stepBand / 2;
              const x = cx - barW / 2;
              const yTop = Math.min(mapY(step.baselineStart), mapY(step.baselineEnd));
              const yBot = Math.max(mapY(step.baselineStart), mapY(step.baselineEnd));
              const rawH = yBot - yTop;
              const h = Math.max(4, rawH);
              const nextStep = waterfall.steps[idx + 1];
              const barColor =
                step.kind === "income"
                  ? theme.primary
                  : step.kind === "net"
                    ? theme.emerald
                    : step.kind === "overspent"
                      ? theme.rose
                      : theme.resolveCategoryColor(step.label, step.colorSlot);
              const isInCascade = hoveredIdx !== null && idx <= hoveredIdx;
              const dimmed = hoveredIdx !== null && !isInCascade;

              let labelY = yTop - 6;
              for (const prev of placedLabels) {
                if (Math.abs(prev.x - cx) < stepBand * 1.15 && Math.abs(prev.y - labelY) < 13) {
                  labelY = Math.max(12, labelY - 13);
                }
              }
              labelY = Math.max(12, Math.min(svgH - 28, labelY));
              placedLabels.push({ x: cx, y: labelY });

              return (
                <g key={step.id}>
                  {nextStep ? (
                    <motion.line
                      x1={x + barW}
                      x2={padL + (idx + 1) * stepBand + stepBand / 2 - barW / 2}
                      y1={mapY(step.baselineEnd)}
                      y2={mapY(step.baselineEnd)}
                      stroke={hoveredIdx !== null && idx < hoveredIdx ? theme.primary : theme.borderStrong}
                      strokeOpacity={hoveredIdx !== null && idx >= hoveredIdx ? 0.35 : 0.95}
                      strokeWidth={2}
                      initial={enabled ? { pathLength: 0, opacity: 0.25 } : false}
                      whileInView={{ pathLength: 1, opacity: 1 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={
                        enabled
                          ? {
                            duration: MOTION.durations.standard,
                            delay: idx * CHART_DURATIONS.waterfallStaggerSec + MOTION.stagger.chartsDelay,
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
                    fillOpacity={dimmed ? 0.4 : isInCascade ? 1 : 0.9}
                    initial={enabled ? { scaleY: 0 } : false}
                    whileInView={{ scaleY: 1 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={
                      enabled
                        ? {
                          duration: CHART_DURATIONS.barGrowSec,
                          delay: idx * CHART_DURATIONS.waterfallStaggerSec,
                          ease: CHART_EASE,
                        }
                        : INSTANT_TRANSITION
                    }
                    style={{
                      transformOrigin: `${cx}px ${step.delta >= 0 ? yBot : yTop}px`,
                    }}
                    tabIndex={0}
                    role="button"
                    aria-label={`${step.label}: ${formatCurrency(step.delta, currency)} (${step.pctOfIncome}% of income, running ${formatCurrency(step.baselineEnd, currency)})`}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onFocus={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    onBlur={() => setHoveredIdx(null)}
                    className="cursor-pointer outline-none focus-visible:stroke-[var(--ea-ink)]"
                  />
                  <ChartSvgText
                    x={cx}
                    y={labelY}
                    textAnchor="middle"
                    fill={step.kind === "overspent" ? theme.roseText : theme.inkSecondary}
                    fontSize="10"
                    fontWeight="600"
                    fontFamily={CHART_FONT_FAMILY}
                    className="tabular-nums"
                  >
                    {formatChartCurrencyTick(step.delta, currency, { fixedDecimals: 1 })}
                  </ChartSvgText>
                  <ChartSvgText
                    x={cx}
                    y={svgH - 14}
                    textAnchor="middle"
                    fill={theme.inkMuted}
                    fontSize="10.5"
                    fontFamily={CHART_FONT_FAMILY}
                  >
                    {step.label.length > 9 ? `${step.label.slice(0, 8)}…` : step.label}
                  </ChartSvgText>
                </g>
              );
            });
          })()}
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
                {
                  key: "share",
                  label: "Share of Income",
                  value: `${activeStep.pctOfIncome}%`,
                  color: theme.emerald,
                },
              ]
              : []
          }
          footerNote={
            activeStep
              ? `${activeStep.kind === "overspent" ? "Over budget ceiling · " : ""}${activeStep.pctOfIncome}% of total inflows`
              : undefined
          }
        />
      </motion.div>
    </ChartFrame>
  );
}
