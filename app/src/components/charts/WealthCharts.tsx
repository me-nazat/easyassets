"use client";

import { useMemo, useState, type KeyboardEvent } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Brush,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  computeForecastConfidenceBands,
  computeNiceAxisDomain,
  computeNiceTicks,
  formatChartCurrencyTick,
  formatChartTimeTick,
} from "@/lib/chart-format";
import { formatCurrency } from "@/lib/currency";
import { deriveHealthRadarPillars } from "@/lib/diagram-data";
import { computePercentDelta, type HealthScoreBreakdown } from "@/lib/finance-math";
import { INSTANT_TRANSITION, MOTION } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Tooltip } from "@/components/ui/Tooltip";
import {
  ChartErrorState,
  ChartFrame,
  ChartLegend,
  ChartSkeleton,
  ChartTooltip,
  useChartTheme,
} from "@/components/charts/kit";

export { ChartErrorState };

/**
 * NetWorthForecastChart
 * - Solid primary curve for historical net worth, dashed emerald curve for 6M AI projection
 * - Client-side +-8% monthly drift confidence envelope shaded at 10% tint
 * - Smooth 280ms morph when slicing between 1M/3M/6M/1Y/ALL (no remount flash)
 */
export function NetWorthForecastChart({
  data,
  currency,
  loading = false,
  error,
  onRetry,
}: {
  data: Array<{ month: string; actual: number | null; projected: number | null }>;
  currency: string;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
}) {
  const reduced = useReducedMotion();
  const theme = useChartTheme();
  const [hasEntered, setHasEntered] = useState(false);
  const [animFinished, setAnimFinished] = useState(false);

  const banded = useMemo(() => computeForecastConfidenceBands(data, 0.08), [data]);

  const numericValues = useMemo(
    () =>
      banded.flatMap((d) => [
        d.actual,
        d.projected,
        d.confidenceLower,
        d.confidenceUpper,
      ]),
    [banded]
  );
  const hasAnyValues = numericValues.some((v) => typeof v === "number" && v !== 0);
  const isEmpty = data.length === 0 || !hasAnyValues;

  const domain = computeNiceAxisDomain(numericValues, {
    allowNegative: true,
    fallbackMax: 100000,
  });
  const yTicks = computeNiceTicks(domain, 6);

  const dataTable = useMemo(
    () => ({
      caption: `Net worth actuals and 6-month projection in ${currency}`,
      headers: ["Period", "Actual", "Projected", "Range (±8% drift)"],
      rows: banded.map((pt) => [
        pt.month,
        pt.actual !== null ? formatCurrency(pt.actual, currency) : "—",
        pt.projected !== null ? formatCurrency(pt.projected, currency) : "—",
        pt.confidenceLower !== null && pt.confidenceUpper !== null
          ? `${formatCurrency(pt.confidenceLower, currency, { compact: true })} – ${formatCurrency(pt.confidenceUpper, currency, { compact: true })}`
          : "—",
      ]),
    }),
    [banded, currency]
  );

  return (
    <ChartFrame
      size="md"
      height={260}
      loading={loading}
      error={error}
      isEmpty={isEmpty}
      onRetry={onRetry}
      skeletonKind="area"
      emptyTitle="No net worth history yet"
      emptyHint="Add accounts or asset valuations to chart your historical position and 6-month trajectory."
      ariaLabel="Historical net worth and 6-month projected trajectory with +-8% confidence envelope"
      dataTable={dataTable}
    >
      <motion.div
        className="h-[260px] w-full"
        initial={false}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: 0.15 }}
        onViewportEnter={() => setHasEntered(true)}
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={banded} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
            <defs>
              <linearGradient id="eaActualFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={theme.primary} stopOpacity={0.22} />
                <stop offset="92%" stopColor={theme.primary} stopOpacity={0} />
              </linearGradient>
              <linearGradient id="eaProjFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={theme.emerald} stopOpacity={0.18} />
                <stop offset="92%" stopColor={theme.emerald} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={theme.gridLine} vertical={false} />
            <XAxis
              dataKey="month"
              tickFormatter={(v) => formatChartTimeTick(v, "month")}
              tick={{ fill: theme.inkMuted, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
              minTickGap={18}
            />
            <YAxis
              domain={domain}
              ticks={yTicks}
              tickFormatter={(v: number) => formatChartCurrencyTick(v, currency)}
              tick={{ fill: theme.inkMuted, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={66}
            />
            <RechartsTooltip
              isAnimationActive={false}
              cursor={{ stroke: theme.borderStrong, strokeDasharray: "4 4", strokeWidth: 1 }}
              content={(tipProps) => (
                <ChartTooltip
                  active={tipProps.active}
                  label={tipProps.label as string | number | undefined}
                  payload={tipProps.payload as never}
                  currency={currency}
                />
              )}
            />
            <Area
              type="monotone"
              dataKey="confidenceBand"
              name="±8% Confidence"
              stroke="none"
              fill={theme.emerald}
              fillOpacity={0.1}
              connectNulls
              isAnimationActive={!reduced && (hasEntered || !animFinished)}
              animationDuration={MOTION.durationsMs.standard}
              animationEasing="ease-out"
            />
            <Area
              type="monotone"
              dataKey="actual"
              name="Actual Net Worth"
              stroke={theme.primary}
              strokeWidth={2}
              activeDot={{ r: 4, fill: theme.primary, stroke: theme.surface, strokeWidth: 2 }}
              fill="url(#eaActualFill)"
              connectNulls={false}
              isAnimationActive={!reduced}
              animationDuration={animFinished ? MOTION.durationsMs.standard : MOTION.durationsMs.chart}
              animationEasing="ease-out"
              onAnimationEnd={() => setAnimFinished(true)}
            />
            <Area
              type="monotone"
              dataKey="projected"
              name="6M Projection"
              stroke={theme.emerald}
              strokeWidth={2}
              strokeDasharray="6 4"
              activeDot={{ r: 4, fill: theme.emerald, stroke: theme.surface, strokeWidth: 2 }}
              fill="url(#eaProjFill)"
              connectNulls
              isAnimationActive={!reduced}
              animationDuration={animFinished ? MOTION.durationsMs.standard : MOTION.durationsMs.hero}
              animationEasing="ease-out"
            />
          </AreaChart>
        </ResponsiveContainer>
      </motion.div>
    </ChartFrame>
  );
}

/**
 * SpendingTrendsAreaChart
 * - Dual series Earnings (emerald) & Expenses (rose), animated 900ms draw-in on first view + 400ms fill fade
 * - Unified ChartLegend toggle morphs series over 280ms without remounting
 * - Horizontal gridlines, <=6 currency ticks, slim Brush, and per-row MoM delta tooltip
 */
export function SpendingTrendsAreaChart({
  data,
  currency,
  loading = false,
  error,
  onRetry,
}: {
  data: Array<{ month: string; income: number; expense: number; net: number }>;
  currency: string;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
}) {
  const reduced = useReducedMotion();
  const theme = useChartTheme();
  const [showIncome, setShowIncome] = useState(true);
  const [showExpense, setShowExpense] = useState(true);
  const [inViewEntered, setInViewEntered] = useState(false);
  const [drawDone, setDrawDone] = useState(false);

  const enriched = useMemo(
    () =>
      data.map((d, idx) => {
        const prev = idx > 0 ? data[idx - 1] : null;
        return {
          ...d,
          incomeDeltaPct: prev ? computePercentDelta(d.income, prev.income) : null,
          expenseDeltaPct: prev ? computePercentDelta(d.expense, prev.expense) : null,
        };
      }),
    [data]
  );

  const hasData = data.some((d) => d.income > 0 || d.expense > 0);
  const isEmpty = data.length === 0 || !hasData;

  const activeVals = enriched.flatMap((d) => [
    showIncome ? d.income : 0,
    showExpense ? d.expense : 0,
  ]);
  const domain = computeNiceAxisDomain(activeVals, { fallbackMax: 50000 });
  const yTicks = computeNiceTicks(domain, 6);

  const hiddenKeys = useMemo(() => {
    const set = new Set<string>();
    if (!showIncome) set.add("income");
    if (!showExpense) set.add("expense");
    return set;
  }, [showIncome, showExpense]);

  const dataTable = useMemo(
    () => ({
      caption: `Monthly earnings and expenses trends in ${currency}`,
      headers: ["Month", "Earnings", "Expenses", "Net"],
      rows: enriched.map((row) => [
        formatChartTimeTick(row.month, "month"),
        formatCurrency(row.income, currency),
        formatCurrency(row.expense, currency),
        formatCurrency(row.net, currency, { showSign: true }),
      ]),
    }),
    [enriched, currency]
  );

  const legendEl = (
    <ChartLegend
      items={[
        { key: "income", label: "Earnings", color: theme.emerald, active: showIncome },
        { key: "expense", label: "Expenses", color: theme.rose, active: showExpense },
      ]}
      onToggle={(key) => {
        if (key === "income") {
          setShowIncome((v) => (v && !showExpense ? true : !v));
        } else {
          setShowExpense((v) => (v && !showIncome ? true : !v));
        }
      }}
    />
  );

  return (
    <ChartFrame
      size="md"
      height={264}
      loading={loading}
      error={error}
      isEmpty={isEmpty}
      onRetry={onRetry}
      skeletonKind="area"
      legend={legendEl}
      emptyTitle="No cash flow trends recorded"
      emptyHint="Log income and expenses across the month to unlock trend lines and period brushing."
      ariaLabel="12-month earnings vs expenses area trends"
      dataTable={dataTable}
    >
      <motion.div
        className="h-[264px] w-full"
        initial={false}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: 0.15 }}
        onViewportEnter={() => setInViewEntered(true)}
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={enriched} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
            <defs>
              <linearGradient id="eaTrendIncome" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={theme.emerald} stopOpacity={drawDone || reduced ? 0.22 : 0.08} />
                <stop offset="92%" stopColor={theme.emerald} stopOpacity={0} />
              </linearGradient>
              <linearGradient id="eaTrendExpense" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={theme.rose} stopOpacity={drawDone || reduced ? 0.22 : 0.08} />
                <stop offset="92%" stopColor={theme.rose} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={theme.gridLine} vertical={false} />
            <XAxis
              dataKey="month"
              tickFormatter={(v) => formatChartTimeTick(v, "month")}
              tick={{ fill: theme.inkMuted, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              minTickGap={16}
            />
            <YAxis
              domain={domain}
              ticks={yTicks}
              tickFormatter={(v: number) => formatChartCurrencyTick(v, currency)}
              tick={{ fill: theme.inkMuted, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={66}
            />
            <RechartsTooltip
              isAnimationActive={false}
              cursor={{ stroke: theme.borderStrong, strokeDasharray: "4 4", strokeWidth: 1 }}
              content={(tipProps) => (
                <ChartTooltip
                  active={tipProps.active}
                  label={tipProps.label as string | number | undefined}
                  payload={tipProps.payload as never}
                  currency={currency}
                  hiddenKeys={hiddenKeys}
                  resolveDeltaPct={(entry) => {
                    const row = entry.payload as
                      | { incomeDeltaPct?: number | null; expenseDeltaPct?: number | null }
                      | undefined;
                    if (entry.dataKey === "income") return row?.incomeDeltaPct ?? null;
                    if (entry.dataKey === "expense") return row?.expenseDeltaPct ?? null;
                    return null;
                  }}
                />
              )}
            />
            <Area
              type="monotone"
              dataKey="income"
              name="Earnings"
              stroke={theme.emerald}
              strokeWidth={showIncome ? 2 : 0}
              strokeOpacity={showIncome ? 1 : 0}
              fill="url(#eaTrendIncome)"
              fillOpacity={showIncome ? (drawDone || reduced ? 1 : 0.45) : 0}
              activeDot={
                showIncome
                  ? { r: 4, fill: theme.emerald, stroke: theme.surface, strokeWidth: 2 }
                  : false
              }
              isAnimationActive={!reduced && (!drawDone || inViewEntered)}
              animationDuration={drawDone ? MOTION.durationsMs.standard : MOTION.durationsMs.draw}
              animationEasing="ease-out"
              onAnimationEnd={() => setDrawDone(true)}
            />
            <Area
              type="monotone"
              dataKey="expense"
              name="Expenses"
              stroke={theme.rose}
              strokeWidth={showExpense ? 2 : 0}
              strokeOpacity={showExpense ? 1 : 0}
              fill="url(#eaTrendExpense)"
              fillOpacity={showExpense ? (drawDone || reduced ? 1 : 0.45) : 0}
              activeDot={
                showExpense
                  ? { r: 4, fill: theme.rose, stroke: theme.surface, strokeWidth: 2 }
                  : false
              }
              isAnimationActive={!reduced && (!drawDone || inViewEntered)}
              animationDuration={drawDone ? MOTION.durationsMs.standard : MOTION.durationsMs.draw}
              animationEasing="ease-out"
            />
            <Brush
              dataKey="month"
              height={22}
              stroke={theme.borderStrong}
              fill={theme.surface2}
              travellerWidth={8}
              tickFormatter={(v) => formatChartTimeTick(v, "month")}
            />
          </AreaChart>
        </ResponsiveContainer>
      </motion.div>
    </ChartFrame>
  );
}

/**
 * CategoryAllocationDonut
 * - Custom SVG Donut with rounded segment caps & crisp 4px inter-slice gaps (zero Chart.js)
 * - Active hover/focus slice expands +3px radius with snappy spring & swaps center detail cleanly
 * - Right-side interactive legend rows with animated horizontal share bars
 */
export function CategoryAllocationDonut({
  data,
  currency,
  onSelectCategory,
  loading = false,
  error,
  onRetry,
}: {
  data: Array<{ category: string; amount: number; share: number; deltaPct?: number }>;
  currency: string;
  onSelectCategory?: (category: string) => void;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
}) {
  const reduced = useReducedMotion();
  const theme = useChartTheme();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [pressedIdx, setPressedIdx] = useState<number | null>(null);

  const positiveSlices = useMemo(() => data.filter((d) => d.amount > 0), [data]);
  const total = useMemo(
    () => positiveSlices.reduce((s, d) => s + d.amount, 0),
    [positiveSlices]
  );
  const colorMap = useMemo(
    () => theme.assignCategories(positiveSlices.map((d) => d.category)),
    [theme, positiveSlices]
  );

  const isEmpty = positiveSlices.length === 0 || total <= 0;
  const maxShare = Math.max(1, ...positiveSlices.map((s) => s.share || (s.amount / Math.max(1, total)) * 100));

  const radius = 72;
  const strokeWidth = 15;
  const circumference = 2 * Math.PI * radius;

  const describeArcPath = (cx: number, cy: number, r: number, startAngle: number, endAngle: number) => {
    const rad = (deg: number) => (deg * Math.PI) / 180;
    const x1 = cx + r * Math.cos(rad(startAngle));
    const y1 = cy + r * Math.sin(rad(startAngle));
    const x2 = cx + r * Math.cos(rad(endAngle));
    const y2 = cy + r * Math.sin(rad(endAngle));
    const largeArc = endAngle - startAngle > 180 ? 1 : 0;
    return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  };

  // Build non-overlapping rounded-cap slice arc segments with ~4px clear visual gap
  const slices = useMemo(() => {
    const count = positiveSlices.length;
    if (count === 0 || total <= 0) return [];
    const gapDeg = count > 1 ? ((strokeWidth + 4) / circumference) * 360 : 0;

    let cumulativeDeg = -90;
    return positiveSlices.map((item, idx) => {
      const frac = item.amount / total;
      const sliceDeg = frac * 360;
      const useRoundCap = count === 1 || sliceDeg > gapDeg + 6;
      const deductDeg = count === 1 ? 0 : useRoundCap ? gapDeg : Math.min(sliceDeg * 0.35, 4);
      const startDeg = cumulativeDeg + deductDeg / 2;
      const endDeg = Math.max(startDeg + 2, cumulativeDeg + sliceDeg - deductDeg / 2);
      const midDeg = (startDeg + endDeg) / 2;
      cumulativeDeg += sliceDeg;

      return {
        ...item,
        index: idx,
        color: colorMap.get(item.category) ?? theme.primary,
        startDeg,
        endDeg,
        midDeg,
        isFullCircle: count === 1,
        useRoundCap,
        sharePct: item.share || Math.round(frac * 1000) / 10,
      };
    });
  }, [positiveSlices, total, circumference, strokeWidth, colorMap, theme.primary]);

  const activeSlice = hoveredIdx !== null ? slices[hoveredIdx] ?? null : null;

  const dataTable = useMemo(
    () => ({
      caption: `Expense category breakdown in ${currency}`,
      headers: ["Category", "Amount", "Share"],
      rows: slices.map((s) => [s.category, formatCurrency(s.amount, currency), `${s.sharePct}%`]),
    }),
    [slices, currency]
  );

  const summaryAria = slices[0]
    ? `Spend concentrated on ${slices[0].category} ${slices[0].sharePct}%, across ${slices.length} categories totaling ${formatCurrency(total, currency)}.`
    : "Category expense distribution donut";

  return (
    <ChartFrame
      size="md"
      height={224}
      loading={loading}
      error={error}
      isEmpty={isEmpty}
      onRetry={onRetry}
      skeletonKind="donut"
      emptyTitle="No expenses categorized"
      emptyHint="Log period expenses to view category share and click-to-inspect drill-downs."
      ariaLabel={summaryAria}
      dataTable={dataTable}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 items-center">
        <div className="relative mx-auto flex h-[210px] w-[210px] sm:col-span-6 items-center justify-center">
          <svg
            viewBox="0 0 200 200"
            className="h-[200px] w-[200px] overflow-visible"
            role="img"
            aria-label={summaryAria}
          >
            <circle
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke={theme.gridLine}
              strokeWidth={strokeWidth}
              opacity={0.45}
            />
            {slices.map((s) => {
              const isActive = hoveredIdx === s.index;
              const isPressed = pressedIdx === s.index;
              const dimOther = hoveredIdx !== null && !isActive;
              const targetScale = isPressed && !reduced ? 0.97 : isActive && !reduced ? 1.042 : 1;

              const commonProps = {
                fill: "none" as const,
                stroke: s.color,
                strokeWidth,
                strokeLinecap: (s.useRoundCap ? "round" : "butt") as "round" | "butt",
                pointerEvents: "stroke" as const,
                initial: reduced ? (false as const) : { opacity: 0, scale: 0.96 },
                animate: {
                  opacity: dimOther ? 0.42 : 1,
                  scale: targetScale,
                },
                transition: reduced ? INSTANT_TRANSITION : MOTION.springs.snappy,
                style: { transformOrigin: "100px 100px" },
                tabIndex: 0,
                role: "button" as const,
                "data-mid-deg": s.midDeg.toFixed(1),
                "aria-label": `${s.category}: ${formatCurrency(s.amount, currency)} (${s.sharePct}%)`,
                onMouseEnter: () => setHoveredIdx(s.index),
                onFocus: () => setHoveredIdx(s.index),
                onMouseLeave: () => setHoveredIdx(null),
                onBlur: () => setHoveredIdx(null),
                onClick: () => {
                  setPressedIdx(s.index);
                  window.setTimeout(() => setPressedIdx(null), MOTION.durationsMs.toast);
                  onSelectCategory?.(s.category);
                },
                onKeyDown: (e: KeyboardEvent<SVGElement>) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectCategory?.(s.category);
                  }
                },
                className: "cursor-pointer outline-none focus-visible:stroke-[var(--ea-ink)]",
              };

              if (s.isFullCircle) {
                return (
                  <motion.circle
                    key={s.category}
                    cx="100"
                    cy="100"
                    r={radius}
                    {...commonProps}
                  />
                );
              }

              return (
                <motion.path
                  key={s.category}
                  d={describeArcPath(100, 100, radius, s.startDeg, s.endDeg)}
                  {...commonProps}
                />
              );
            })}
          </svg>

          {/* Animated spring center swap */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="max-w-[114px] px-2 text-center">
              <AnimatePresence mode="wait">
                {activeSlice ? (
                  <motion.div
                    key={activeSlice.category}
                    initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
                    transition={reduced ? INSTANT_TRANSITION : MOTION.springs.snappy}
                  >
                    <span className="block truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ea-ink-muted)]">
                      {activeSlice.category}
                    </span>
                    <span className="block font-heading text-sm font-bold tabular-nums text-[var(--ea-ink)] mt-0.5">
                      {formatCurrency(activeSlice.amount, currency, { compact: true })}
                    </span>
                    <span className="block text-[10px] font-semibold tabular-nums text-[var(--ea-primary-text)]">
                      {activeSlice.sharePct}% share
                      {typeof activeSlice.deltaPct === "number"
                        ? ` · ${activeSlice.deltaPct >= 0 ? "+" : ""}${activeSlice.deltaPct}%`
                        : ""}
                    </span>
                  </motion.div>
                ) : (
                  <motion.div
                    key="total"
                    initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
                    transition={reduced ? INSTANT_TRANSITION : MOTION.springs.snappy}
                  >
                    <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
                      Total
                    </span>
                    <span className="block font-heading text-base font-bold tabular-nums text-[var(--ea-ink)] mt-0.5">
                      {formatCurrency(total, currency, { compact: true })}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Right-side interactive legend rows with animated share bars */}
        <div className="sm:col-span-6 space-y-2 min-w-0">
          {slices.slice(0, 6).map((s) => {
            const isActive = hoveredIdx === s.index;
            return (
              <button
                key={s.category}
                type="button"
                onMouseEnter={() => setHoveredIdx(s.index)}
                onFocus={() => setHoveredIdx(s.index)}
                onMouseLeave={() => setHoveredIdx(null)}
                onBlur={() => setHoveredIdx(null)}
                onClick={() => onSelectCategory?.(s.category)}
                className={cn(
                  "w-full rounded-[var(--ea-radius-sm)] border px-2.5 py-1.5 text-left transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]",
                  isActive
                    ? "border-[var(--ea-border-interactive)] bg-[var(--ea-surface-2)]"
                    : "border-transparent hover:bg-[var(--ea-surface-2)]/65"
                )}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: s.color }}
                      aria-hidden="true"
                    />
                    <span className="truncate font-medium text-[var(--ea-ink)]">
                      {s.category}
                    </span>
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums text-[var(--ea-ink-secondary)]">
                    {s.sharePct}%
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--ea-surface-2)]">
                  <motion.div
                    initial={reduced ? false : { scaleX: 0 }}
                    whileInView={{ scaleX: Math.max(0.04, s.sharePct / maxShare) }}
                    viewport={{ once: true }}
                    transition={
                      reduced
                        ? INSTANT_TRANSITION
                        : {
                            duration: MOTION.durations.large,
                            delay: s.index * MOTION.stagger.fast,
                            ease: MOTION.easings.emphasized,
                          }
                    }
                    style={{ backgroundColor: s.color, transformOrigin: "left center" }}
                    className="h-full w-full rounded-full"
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </ChartFrame>
  );
}

/**
 * CashFlowBarComparison
 * - Unified Recharts vertical grouped bar chart comparing Inflows vs Outflows
 * - Clickable Chip Legend morphing series visibility without remount
 */
export function CashFlowBarComparison({
  data,
  currency,
  loading = false,
  error,
  onRetry,
}: {
  data: Array<{ label: string; income: number; expense: number }>;
  currency: string;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
}) {
  const reduced = useReducedMotion();
  const theme = useChartTheme();
  const [showIncome, setShowIncome] = useState(true);
  const [showExpense, setShowExpense] = useState(true);

  const hasData = data.some((d) => d.income > 0 || d.expense > 0);
  const isEmpty = data.length === 0 || !hasData;

  const domain = computeNiceAxisDomain(
    data.flatMap((d) => [showIncome ? d.income : 0, showExpense ? d.expense : 0]),
    { fallbackMax: 25000 }
  );
  const yTicks = computeNiceTicks(domain, 6);

  const hiddenKeys = useMemo(() => {
    const s = new Set<string>();
    if (!showIncome) s.add("income");
    if (!showExpense) s.add("expense");
    return s;
  }, [showIncome, showExpense]);

  const dataTable = useMemo(
    () => ({
      caption: `Income vs expense comparison in ${currency}`,
      headers: ["Period", "Income", "Expense"],
      rows: data.map((row) => [
        row.label,
        formatCurrency(row.income, currency),
        formatCurrency(row.expense, currency),
      ]),
    }),
    [data, currency]
  );

  return (
    <ChartFrame
      size="md"
      height={240}
      loading={loading}
      error={error}
      isEmpty={isEmpty}
      onRetry={onRetry}
      skeletonKind="bar"
      legend={
        <ChartLegend
          items={[
            { key: "income", label: "Income", color: theme.emerald, active: showIncome },
            { key: "expense", label: "Expense", color: theme.primary, active: showExpense },
          ]}
          onToggle={(k) => {
            if (k === "income") setShowIncome((v) => (v && !showExpense ? true : !v));
            else setShowExpense((v) => (v && !showIncome ? true : !v));
          }}
        />
      }
      emptyTitle="No cash flow activity"
      emptyHint="Record earnings or expenses in this window to populate the inflow vs outflow bars."
      ariaLabel="Period income vs expense bar comparison"
      dataTable={dataTable}
    >
      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={theme.gridLine} vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: theme.inkMuted, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              domain={domain}
              ticks={yTicks}
              tickFormatter={(v: number) => formatChartCurrencyTick(v, currency)}
              tick={{ fill: theme.inkMuted, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={66}
            />
            <RechartsTooltip
              isAnimationActive={false}
              cursor={{ fill: theme.surface2, opacity: 0.45 }}
              content={(tipProps) => (
                <ChartTooltip
                  active={tipProps.active}
                  label={tipProps.label as string | number | undefined}
                  payload={tipProps.payload as never}
                  currency={currency}
                  hiddenKeys={hiddenKeys}
                />
              )}
            />
            <Bar
              dataKey="income"
              name="Income"
              fill={theme.emerald}
              fillOpacity={showIncome ? 1 : 0}
              radius={[6, 6, 0, 0]}
              isAnimationActive={!reduced}
              animationDuration={MOTION.durationsMs.chart}
              animationEasing="ease-out"
            />
            <Bar
              dataKey="expense"
              name="Expense"
              fill={theme.primary}
              fillOpacity={showExpense ? 1 : 0}
              radius={[6, 6, 0, 0]}
              isAnimationActive={!reduced}
              animationDuration={MOTION.durationsMs.hero}
              animationEasing="ease-out"
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartFrame>
  );
}

/**
 * HealthScoreGauge
 * - 270° radial arc gauge with hairline track and 900ms emphasized stroke animation
 * - Center AnimatedCounter guarantees total score === Σ 5 weighted pillars
 * - 5 sequential pillar bars (40ms stagger after arc lands) with explanatory Tooltip chips
 */
export function HealthScoreGauge({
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
  const reduced = useReducedMotion();
  const theme = useChartTheme();

  if (loading) return <ChartSkeleton kind="gauge" size="lg" />;
  if (error) return <ChartErrorState message={error} onRetry={onRetry} size="lg" />;

  const { totalScore, pillars } = deriveHealthRadarPillars(breakdown);

  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const arc270 = circumference * 0.75;
  const valueOffset = arc270 * (1 - Math.max(0, Math.min(100, totalScore)) / 100);

  const toneColor =
    totalScore >= 75
      ? theme.emerald
      : totalScore >= 45
        ? theme.amber
        : theme.rose;

  return (
    <div className="space-y-4" data-chart-state="ready">
      <div className="flex items-center justify-center">
        <div className="relative flex h-36 w-36 items-center justify-center">
          <svg
            className="h-36 w-36"
            viewBox="0 0 124 124"
            aria-label={`Financial health score ${totalScore} out of 100`}
            role="img"
          >
            <circle
              cx="62"
              cy="62"
              r={radius}
              fill="none"
              stroke={theme.gridLine}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={`${arc270} ${circumference}`}
              transform="rotate(135 62 62)"
            />
            <motion.circle
              cx="62"
              cy="62"
              r={radius}
              fill="none"
              stroke={toneColor}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={`${arc270} ${circumference}`}
              transform="rotate(135 62 62)"
              initial={reduced ? false : { strokeDashoffset: arc270 }}
              whileInView={{ strokeDashoffset: valueOffset }}
              viewport={{ once: true }}
              transition={
                reduced
                  ? INSTANT_TRANSITION
                  : { duration: MOTION.durations.draw, ease: MOTION.easings.emphasized }
              }
            />
          </svg>
          <div className="absolute text-center pt-1">
            <AnimatedCounter
              value={totalScore}
              className="font-heading text-3xl font-bold tabular-nums text-[var(--ea-ink)]"
            />
            <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
              / 100
            </span>
          </div>
        </div>
      </div>

      {/* Sequential 5 pillar bars staggered 40ms after 900ms gauge arc lands */}
      <div className="space-y-2">
        {pillars.map((pillar, idx) => {
          const fillRatio = pillar.max > 0 ? Math.min(1, Math.max(0, pillar.score / pillar.max)) : 0;
          return (
            <Tooltip key={pillar.key} content={pillar.description} side="top" className="w-full block">
              <div
                tabIndex={0}
                className="w-full rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/65 px-3 py-2 text-xs transition-colors hover:border-[var(--ea-border-interactive)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-help"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-medium text-[var(--ea-ink)] truncate">
                      {pillar.label}
                    </span>
                    <span className="text-[11px] text-[var(--ea-ink-muted)] tabular-nums">
                      ({pillar.metricLabel})
                    </span>
                  </div>
                  <span className="font-bold tabular-nums text-[var(--ea-ink)] shrink-0">
                    {pillar.score}{" "}
                    <span className="font-normal text-[var(--ea-ink-muted)]">/ {pillar.max}</span>
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--ea-surface)]">
                  <motion.div
                    initial={reduced ? false : { scaleX: 0 }}
                    whileInView={{ scaleX: fillRatio }}
                    viewport={{ once: true }}
                    transition={
                      reduced
                        ? INSTANT_TRANSITION
                        : {
                            duration: MOTION.durations.standard,
                            delay: MOTION.durations.draw + idx * MOTION.stagger.cards,
                            ease: MOTION.easings.emphasized,
                          }
                    }
                    style={{ backgroundColor: toneColor, transformOrigin: "left center" }}
                    className="h-full w-full rounded-full"
                  />
                </div>
              </div>
            </Tooltip>
          );
        })}
      </div>
    </div>
  );
}
