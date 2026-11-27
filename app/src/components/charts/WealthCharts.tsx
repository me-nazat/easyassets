"use client";

import { useEffect, useState, useMemo, type KeyboardEvent } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Brush,
  CartesianGrid,
  Line,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AnimatePresence, motion, useMotionValue, useSpring } from "framer-motion";
import {
  computeForecastConfidenceBands,
  computeNiceAxisDomain,
  computeNiceTicks,
  formatChartCurrencyTick,
  formatChartTimeTick,
} from "@/lib/chart-format";
import {
  CHART_DURATIONS,
  CHART_EASE,
  CHART_OVERSHOOT_EASE,
  CHART_SPRING,
  resolveRechartsAnimation,
} from "@/lib/chart-motion";
import { formatCurrency } from "@/lib/currency";
import { deriveHealthRadarPillars } from "@/lib/diagram-data";
import { computePercentDelta, type HealthScoreBreakdown } from "@/lib/finance-math";
import { INSTANT_TRANSITION, MOTION, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useOptionalApp } from "@/contexts/AppContext";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Money } from "@/components/ui/Money";
import { Tooltip } from "@/components/ui/Tooltip";
import {
  ChartErrorState,
  ChartFrame,
  ChartLegend,
  ChartSkeleton,
  ChartTooltip,
  getRechartsTooltipWrapperStyle,
  useChartSync,
  useChartTheme,
} from "@/components/charts/kit";

export { ChartErrorState };

interface RechartsHoverPayload {
  activeTooltipIndex?: number | string | null;
  activeLabel?: string | number;
}

/**
 * NetWorthForecastChart
 * - Solid primary curve for historical net worth, dashed emerald overlay for 6M projection
 * - Client-side +-8% drift confidence band expanding smoothly from the pivot marker
 */
export function NetWorthForecastChart({
  data,
  currency,
  loading = false,
  error,
  onRetry,
  emptyActionLabel = "Add an account",
  emptyActionHref = "/accounts",
  onEmptyAction,
}: {
  data: Array<{ month: string; actual: number | null; projected: number | null }>;
  currency: string;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  emptyActionLabel?: string;
  emptyActionHref?: string;
  onEmptyAction?: () => void;
}) {
  const { enabled } = useMotionSafe();
  const app = useOptionalApp();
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

  const pivotPoint = useMemo(
    () => banded.find((d) => d.actual !== null && d.projected !== null) ?? null,
    [banded]
  );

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
      emptyIllustration="networth"
      emptyTitle={app?.t("charts.noNetWorthTitle") ?? "No net worth history yet"}
      emptyHint={
        app?.t("charts.noNetWorthHint") ??
        "Add accounts or asset valuations to chart your historical position and 6-month trajectory."
      }
      emptyActionLabel={emptyActionLabel}
      emptyActionHref={onEmptyAction ? undefined : emptyActionHref}
      onEmptyAction={onEmptyAction}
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
          <AreaChart data={banded} margin={{ top: 14, right: 14, left: 4, bottom: 0 }}>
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
              allowEscapeViewBox={{ x: false, y: false }}
              wrapperStyle={getRechartsTooltipWrapperStyle(enabled)}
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
              fillOpacity={0.12}
              connectNulls
              {...resolveRechartsAnimation(
                enabled && (hasEntered || !animFinished),
                CHART_DURATIONS.areaDrawMs,
                CHART_DURATIONS.areaFillDelayMs
              )}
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
              {...resolveRechartsAnimation(
                enabled,
                animFinished ? 300 : CHART_DURATIONS.areaDrawMs
              )}
              onAnimationEnd={() => setAnimFinished(true)}
            />
            <Area
              type="monotone"
              dataKey="projected"
              name="Projected"
              stroke={theme.emerald}
              strokeWidth={2}
              strokeDasharray="6 4"
              activeDot={{ r: 4, fill: theme.emerald, stroke: theme.surface, strokeWidth: 2 }}
              fill="url(#eaProjFill)"
              connectNulls
              {...resolveRechartsAnimation(
                enabled,
                animFinished ? 320 : CHART_DURATIONS.areaDrawMs + 140
              )}
            />
            {pivotPoint && pivotPoint.actual !== null ? (
              <>
                <ReferenceLine
                  x={pivotPoint.month}
                  stroke={theme.emerald}
                  strokeDasharray="3 3"
                  label={{
                    value: "Projected →",
                    fill: theme.emeraldText,
                    fontSize: 10,
                    position: "insideTopLeft",
                  }}
                />
                <ReferenceDot
                  x={pivotPoint.month}
                  y={pivotPoint.actual}
                  r={5}
                  fill={theme.emerald}
                  stroke={theme.surface}
                  strokeWidth={2}
                />
              </>
            ) : null}
          </AreaChart>
        </ResponsiveContainer>
      </motion.div>
    </ChartFrame>
  );
}

/**
 * SpendingTrendsAreaChart
 * - Synchronized hover cursor via ChartSyncContext (paired with Monthly Cash Flow)
 * - Path draws left-to-right; area fill fades in 120ms later
 * - Peak marker callout + subtle prior-period comparison ghost line
 */
export function SpendingTrendsAreaChart({
  data,
  currency,
  loading = false,
  error,
  onRetry,
  emptyActionLabel = "Add a transaction",
  emptyActionHref = "/transactions",
  onEmptyAction,
}: {
  data: Array<{ month: string; income: number; expense: number; net: number }>;
  currency: string;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  emptyActionLabel?: string;
  emptyActionHref?: string;
  onEmptyAction?: () => void;
}) {
  const { enabled } = useMotionSafe();
  const app = useOptionalApp();
  const theme = useChartTheme();
  const { syncState, setHover, clearHover } = useChartSync();
  const [showIncome, setShowIncome] = useState(true);
  const [showExpense, setShowExpense] = useState(true);
  const [showPrevGhost, setShowPrevGhost] = useState(true);
  const [inViewEntered, setInViewEntered] = useState(false);
  const [drawDone, setDrawDone] = useState(false);

  const enriched = useMemo(
    () =>
      data.map((d, idx) => {
        const prev = idx > 0 ? data[idx - 1] : null;
        return {
          ...d,
          normalizedMonth: formatChartTimeTick(d.month, "month"),
          prevExpense: prev ? prev.expense : d.expense,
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
    showPrevGhost ? d.prevExpense : 0,
  ]);
  const domain = computeNiceAxisDomain(activeVals, { fallbackMax: 50000 });
  const yTicks = computeNiceTicks(domain, 6);

  const peakMarker = useMemo(() => {
    if (enriched.length === 0) return null;
    let bestRow = enriched[0];
    let bestVal = showIncome ? bestRow.income : bestRow.expense;
    for (const row of enriched) {
      const candidate = showIncome ? row.income : row.expense;
      if (candidate > bestVal) {
        bestVal = candidate;
        bestRow = row;
      }
    }
    if (bestVal <= 0) return null;
    return {
      month: bestRow.month,
      value: bestVal,
      color: showIncome ? theme.emerald : theme.rose,
      textColor: showIncome ? theme.emeraldText : theme.roseText,
    };
  }, [enriched, showIncome, theme.emerald, theme.emeraldText, theme.rose, theme.roseText]);

  const syncedRow = useMemo(() => {
    if (!syncState.sourceId || syncState.sourceId === "spending-trends") return null;
    if (syncState.activeLabel) {
      const byLabel = enriched.find(
        (r) =>
          r.normalizedMonth === syncState.activeLabel ||
          r.month === syncState.activeLabel
      );
      if (byLabel) return byLabel;
    }
    if (
      syncState.activeIndex !== null &&
      syncState.activeIndex >= 0 &&
      syncState.activeIndex < enriched.length
    ) {
      return enriched[syncState.activeIndex];
    }
    return null;
  }, [syncState, enriched]);

  const hiddenKeys = useMemo(() => {
    const set = new Set<string>();
    if (!showIncome) set.add("income");
    if (!showExpense) set.add("expense");
    if (!showPrevGhost) set.add("prevExpense");
    return set;
  }, [showIncome, showExpense, showPrevGhost]);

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
        { key: "prevExpense", label: "Prev Period", color: theme.inkMuted, active: showPrevGhost },
      ]}
      onToggle={(key) => {
        if (key === "income") {
          setShowIncome((v) => (v && !showExpense ? true : !v));
        } else if (key === "expense") {
          setShowExpense((v) => (v && !showIncome ? true : !v));
        } else {
          setShowPrevGhost((v) => !v);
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
      emptyIllustration="transactions"
      emptyTitle={app?.t("charts.noTrendsTitle") ?? "No cash flow trends recorded"}
      emptyHint={
        app?.t("charts.noTrendsHint") ??
        "Log income and expenses across the month to unlock trend lines and period brushing."
      }
      emptyActionLabel={emptyActionLabel}
      emptyActionHref={onEmptyAction ? undefined : emptyActionHref}
      onEmptyAction={onEmptyAction}
      ariaLabel="12-month earnings vs expenses area trends"
      dataTable={dataTable}
    >
      <motion.div
        className="h-[264px] w-full"
        data-synced-period={syncedRow?.month ?? ""}
        initial={false}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: 0.15 }}
        onViewportEnter={() => setInViewEntered(true)}
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={enriched}
            margin={{ top: 16, right: 12, left: 4, bottom: 0 }}
            onMouseMove={(state: RechartsHoverPayload) => {
              const parsedIdx =
                state?.activeTooltipIndex !== undefined && state?.activeTooltipIndex !== null
                  ? Number(state.activeTooltipIndex)
                  : Number.NaN;
              const rawIdx = Number.isInteger(parsedIdx) && parsedIdx >= 0 ? parsedIdx : null;
              const rawLbl =
                state?.activeLabel !== undefined && state?.activeLabel !== null
                  ? state.activeLabel
                  : rawIdx !== null
                    ? enriched[rawIdx]?.month
                    : undefined;
              if (rawLbl !== undefined && rawLbl !== null) {
                setHover({
                  activeIndex: rawIdx,
                  activeLabel: formatChartTimeTick(rawLbl, "month"),
                  sourceId: "spending-trends",
                });
              }
            }}
            onMouseLeave={() => clearHover("spending-trends")}
          >
            <defs>
              <linearGradient id="eaTrendIncome" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor={theme.emerald}
                  stopOpacity={drawDone || !enabled ? 0.22 : 0.08}
                />
                <stop offset="92%" stopColor={theme.emerald} stopOpacity={0} />
              </linearGradient>
              <linearGradient id="eaTrendExpense" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor={theme.rose}
                  stopOpacity={drawDone || !enabled ? 0.22 : 0.08}
                />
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
              allowEscapeViewBox={{ x: false, y: false }}
              wrapperStyle={getRechartsTooltipWrapperStyle(enabled)}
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
            <Line
              type="monotone"
              dataKey="prevExpense"
              name="Prev Period"
              stroke={theme.inkMuted}
              strokeOpacity={showPrevGhost ? 0.36 : 0}
              strokeDasharray="4 4"
              strokeWidth={showPrevGhost ? 1.5 : 0}
              dot={false}
              activeDot={false}
              {...resolveRechartsAnimation(enabled, CHART_DURATIONS.areaDrawMs)}
            />
            <Area
              type="monotone"
              dataKey="income"
              name="Earnings"
              stroke={theme.emerald}
              strokeWidth={showIncome ? 2 : 0}
              strokeOpacity={showIncome ? 1 : 0}
              fill="url(#eaTrendIncome)"
              fillOpacity={showIncome ? (drawDone || !enabled ? 1 : 0.45) : 0}
              activeDot={
                showIncome
                  ? { r: 4, fill: theme.emerald, stroke: theme.surface, strokeWidth: 2 }
                  : false
              }
              {...resolveRechartsAnimation(
                enabled && (!drawDone || inViewEntered),
                drawDone ? 300 : CHART_DURATIONS.areaDrawMs,
                drawDone ? 0 : CHART_DURATIONS.areaFillDelayMs
              )}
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
              fillOpacity={showExpense ? (drawDone || !enabled ? 1 : 0.45) : 0}
              activeDot={
                showExpense
                  ? { r: 4, fill: theme.rose, stroke: theme.surface, strokeWidth: 2 }
                  : false
              }
              {...resolveRechartsAnimation(
                enabled && (!drawDone || inViewEntered),
                drawDone ? 300 : CHART_DURATIONS.areaDrawMs,
                drawDone ? 0 : CHART_DURATIONS.areaFillDelayMs
              )}
            />
            {peakMarker ? (
              <ReferenceDot
                x={peakMarker.month}
                y={peakMarker.value}
                r={4.5}
                fill={peakMarker.color}
                stroke={theme.surface}
                strokeWidth={2}
                label={{
                  value: "Peak",
                  position: "top",
                  fill: peakMarker.textColor,
                  fontSize: 10,
                  fontWeight: 600,
                }}
              />
            ) : null}
            {syncedRow ? (
              <>
                <ReferenceLine
                  x={syncedRow.month}
                  ifOverflow="visible"
                  stroke={theme.primary}
                  strokeDasharray="3 3"
                  strokeWidth={1.5}
                />
                {showIncome ? (
                  <ReferenceDot
                    x={syncedRow.month}
                    y={syncedRow.income}
                    ifOverflow="visible"
                    r={5}
                    fill={theme.emerald}
                    stroke={theme.surface}
                    strokeWidth={2}
                  />
                ) : null}
                {showExpense ? (
                  <ReferenceDot
                    x={syncedRow.month}
                    y={syncedRow.expense}
                    ifOverflow="visible"
                    r={5}
                    fill={theme.rose}
                    stroke={theme.surface}
                    strokeWidth={2}
                  />
                ) : null}
              </>
            ) : null}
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
 * - Sweeps from 0 -> 360 with rolling AnimatedCounter centre total
 * - Hovered segment lifts +4px radially via CHART_SPRING while siblings dim to 60%
 * - Supports morphIdPrefix layoutId transition into drill-down panel
 */
export function CategoryAllocationDonut({
  data,
  currency,
  onSelectCategory,
  activeDrillCategory,
  morphIdPrefix = "ea-donut-drill",
  loading = false,
  error,
  onRetry,
  emptyActionLabel = "Add a transaction",
  emptyActionHref = "/transactions",
  onEmptyAction,
}: {
  data: Array<{ category: string; amount: number; share: number; deltaPct?: number }>;
  currency: string;
  onSelectCategory?: (category: string) => void;
  activeDrillCategory?: string | null;
  morphIdPrefix?: string;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  emptyActionLabel?: string;
  emptyActionHref?: string;
  onEmptyAction?: () => void;
}) {
  const { enabled } = useMotionSafe();
  const app = useOptionalApp();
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
  const maxShare = Math.max(
    1,
    ...positiveSlices.map((s) => s.share || (s.amount / Math.max(1, total)) * 100)
  );

  const radius = 72;
  const strokeWidth = 15;
  const circumference = 2 * Math.PI * radius;

  const describeArcPath = (
    cx: number,
    cy: number,
    r: number,
    startAngle: number,
    endAngle: number
  ) => {
    const rad = (deg: number) => (deg * Math.PI) / 180;
    const x1 = cx + r * Math.cos(rad(startAngle));
    const y1 = cy + r * Math.sin(rad(startAngle));
    const x2 = cx + r * Math.cos(rad(endAngle));
    const y2 = cy + r * Math.sin(rad(endAngle));
    const largeArc = endAngle - startAngle > 180 ? 1 : 0;
    return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  };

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
      const midRad = (midDeg * Math.PI) / 180;
      cumulativeDeg += sliceDeg;

      return {
        ...item,
        index: idx,
        color: colorMap.get(item.category) ?? theme.primary,
        startDeg,
        endDeg,
        midDeg,
        liftX: Math.cos(midRad) * 4,
        liftY: Math.sin(midRad) * 4,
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
      emptyIllustration="budgets"
      emptyTitle={app?.t("charts.noCategoryTitle") ?? "No expenses categorized"}
      emptyHint={
        app?.t("charts.noCategoryHint") ??
        "Log period expenses to view category share and click-to-inspect drill-downs."
      }
      emptyActionLabel={emptyActionLabel}
      emptyActionHref={onEmptyAction ? undefined : emptyActionHref}
      onEmptyAction={onEmptyAction}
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

              const commonProps = {
                fill: "none" as const,
                stroke: s.color,
                strokeWidth,
                strokeLinecap: (s.useRoundCap ? "round" : "butt") as "round" | "butt",
                pointerEvents: "stroke" as const,
                initial: enabled ? { opacity: 0.2, scale: 0.96, pathLength: 0 } : (false as const),
                animate: {
                  opacity: dimOther ? 0.6 : 1,
                  x: isActive && enabled ? s.liftX : 0,
                  y: isActive && enabled ? s.liftY : 0,
                  scale: isPressed && enabled ? 0.97 : 1,
                  pathLength: 1,
                },
                transition: enabled
                  ? {
                      opacity: CHART_SPRING,
                      x: CHART_SPRING,
                      y: CHART_SPRING,
                      scale: CHART_SPRING,
                      pathLength: {
                        duration: 0.56,
                        delay: s.index * 0.045,
                        ease: CHART_EASE,
                      },
                    }
                  : INSTANT_TRANSITION,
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

          {/* Animated spring center swap with rolling counter total */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="max-w-[114px] px-2 text-center">
              <AnimatePresence mode="wait">
                {activeSlice ? (
                  <motion.div
                    key={activeSlice.category}
                    initial={enabled ? { opacity: 0, scale: 0.94 } : false}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={enabled ? { opacity: 0, scale: 0.94 } : { opacity: 0 }}
                    transition={enabled ? CHART_SPRING : INSTANT_TRANSITION}
                  >
                    <span className="block truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ea-ink-muted)]">
                      {activeSlice.category}
                    </span>
                    <span className="block font-heading text-sm font-bold tabular-nums text-[var(--ea-ink)] mt-0.5">
                      <Money value={activeSlice.amount} currency={currency} compact />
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
                    initial={enabled ? { opacity: 0, scale: 0.94 } : false}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={enabled ? { opacity: 0, scale: 0.94 } : { opacity: 0 }}
                    transition={enabled ? CHART_SPRING : INSTANT_TRANSITION}
                  >
                    <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
                      Total
                    </span>
                    <AnimatedCounter
                      value={total}
                      currency={currency}
                      compact
                      className="block font-heading text-base font-bold tabular-nums text-[var(--ea-ink)] mt-0.5"
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Right-side interactive legend rows supporting layoutId drill-down morph */}
        <div className="sm:col-span-6 space-y-2 min-w-0">
          {slices.slice(0, 6).map((s) => {
            const isActive = hoveredIdx === s.index;
            const isDrillingThis = activeDrillCategory === s.category;
            return (
              <motion.button
                key={s.category}
                layoutId={enabled && !isDrillingThis ? `${morphIdPrefix}-${s.category}` : undefined}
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
                    initial={enabled ? { scaleX: 0 } : false}
                    whileInView={{ scaleX: Math.max(0.04, s.sharePct / maxShare) }}
                    viewport={{ once: true }}
                    transition={
                      enabled
                        ? {
                            duration: 0.45,
                            delay: s.index * CHART_DURATIONS.barStaggerSec,
                            ease: CHART_EASE,
                          }
                        : INSTANT_TRANSITION
                    }
                    style={{ backgroundColor: s.color, transformOrigin: "left center" }}
                    className="h-full w-full rounded-full"
                  />
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </ChartFrame>
  );
}

interface BarCustomShapeProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  index?: number;
  fill?: string;
  fillOpacity?: number;
  payload?: Record<string, unknown>;
}

function createStaggeredBarShape({
  enabled,
  totalCount,
  currency,
  showValues,
  dataKey,
  inkColor,
}: {
  enabled: boolean;
  totalCount: number;
  currency: string;
  showValues: boolean;
  dataKey: string;
  inkColor: string;
}) {
  return function AnimatedStaggerBar(props: BarCustomShapeProps) {
    const rawX = props.x ?? 0;
    const rawY = props.y ?? 0;
    const rawW = Math.max(0, props.width ?? 0);
    const rawH = props.height ?? 0;
    const idx = props.index ?? 0;
    const isNegative = rawH < 0;
    const absH = Math.abs(rawH);
    const rectY = isNegative ? rawY + rawH : rawY;
    const originY = isNegative ? rectY : rectY + absH;
    const isLast = idx === totalCount - 1;
    const val = Number(props.payload?.[dataKey] ?? 0);

    if (rawW <= 0 || absH <= 0.5) return null;

    return (
      <g>
        <motion.rect
          x={rawX}
          y={rectY}
          width={rawW}
          height={absH}
          rx={5}
          fill={props.fill}
          fillOpacity={props.fillOpacity ?? 1}
          initial={enabled ? { scaleY: 0 } : false}
          animate={{ scaleY: 1 }}
          transition={
            enabled
              ? {
                  duration: CHART_DURATIONS.barGrowSec,
                  delay: Math.min(idx, 12) * CHART_DURATIONS.barStaggerSec,
                  ease: isLast ? CHART_OVERSHOOT_EASE : CHART_EASE,
                }
              : INSTANT_TRANSITION
          }
          style={{ transformOrigin: `${rawX + rawW / 2}px ${originY}px` }}
        />
        {showValues && val !== 0 ? (
          <motion.text
            x={rawX + rawW / 2}
            y={isNegative ? rectY + absH + 11 : Math.max(10, rectY - 5)}
            textAnchor="middle"
            fill={inkColor}
            fontSize="9.5"
            fontWeight="600"
            className="tabular-nums pointer-events-none select-none"
            initial={enabled ? { opacity: 0 } : false}
            animate={{ opacity: 0.85 }}
            transition={
              enabled
                ? {
                    duration: 0.22,
                    delay: Math.min(idx, 12) * CHART_DURATIONS.barStaggerSec + 0.14,
                    ease: CHART_EASE,
                  }
                : INSTANT_TRANSITION
            }
          >
            {formatChartCurrencyTick(val, currency)}
          </motion.text>
        ) : null}
      </g>
    );
  };
}

/**
 * CashFlowBarComparison
 * - Staggered grouped bars (32ms stagger, overshoot on last bar, downward growth on negative values)
 * - Fading tabular value labels + crisp zero baseline
 * - Cross-chart hover cursor sync via ChartSyncContext
 */
export function CashFlowBarComparison({
  data,
  currency,
  loading = false,
  error,
  onRetry,
  emptyActionLabel = "Add a transaction",
  emptyActionHref = "/transactions",
  onEmptyAction,
}: {
  data: Array<{ label: string; income: number; expense: number }>;
  currency: string;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  emptyActionLabel?: string;
  emptyActionHref?: string;
  onEmptyAction?: () => void;
}) {
  const { enabled } = useMotionSafe();
  const app = useOptionalApp();
  const theme = useChartTheme();
  const { syncState, setHover, clearHover } = useChartSync();
  const [showIncome, setShowIncome] = useState(true);
  const [showExpense, setShowExpense] = useState(true);

  const normalized = useMemo(
    () =>
      data.map((d) => ({
        ...d,
        normalizedLabel: formatChartTimeTick(d.label, "month"),
      })),
    [data]
  );

  const hasData = data.some((d) => d.income !== 0 || d.expense !== 0);
  const isEmpty = data.length === 0 || !hasData;

  const domain = computeNiceAxisDomain(
    data.flatMap((d) => [showIncome ? d.income : 0, showExpense ? d.expense : 0]),
    { allowNegative: true, fallbackMax: 25000 }
  );
  const yTicks = computeNiceTicks(domain, 6);

  const syncedBarRow = useMemo(() => {
    if (!syncState.sourceId || syncState.sourceId === "cashflow-bars") return null;
    if (syncState.activeLabel) {
      const match = normalized.find(
        (d) =>
          d.normalizedLabel === syncState.activeLabel ||
          d.label === syncState.activeLabel
      );
      if (match) return match;
    }
    if (
      syncState.activeIndex !== null &&
      syncState.activeIndex >= 0 &&
      syncState.activeIndex < normalized.length
    ) {
      return normalized[syncState.activeIndex];
    }
    return null;
  }, [syncState, normalized]);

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

  const showLabels = normalized.length <= 7;
  const incomeShape = useMemo(
    () =>
      createStaggeredBarShape({
        enabled,
        totalCount: normalized.length,
        currency,
        showValues: showLabels && showIncome,
        dataKey: "income",
        inkColor: theme.emeraldText,
      }),
    [enabled, normalized.length, currency, showLabels, showIncome, theme.emeraldText]
  );
  const expenseShape = useMemo(
    () =>
      createStaggeredBarShape({
        enabled,
        totalCount: normalized.length,
        currency,
        showValues: showLabels && showExpense,
        dataKey: "expense",
        inkColor: theme.primaryText,
      }),
    [enabled, normalized.length, currency, showLabels, showExpense, theme.primaryText]
  );

  return (
    <ChartFrame
      size="md"
      height={246}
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
      emptyIllustration="transactions"
      emptyTitle={app?.t("charts.noCashFlowTitle") ?? "No cash flow activity"}
      emptyHint={
        app?.t("charts.noCashFlowHint") ??
        "Record earnings or expenses in this window to populate the inflow vs outflow bars."
      }
      emptyActionLabel={emptyActionLabel}
      emptyActionHref={onEmptyAction ? undefined : emptyActionHref}
      onEmptyAction={onEmptyAction}
      ariaLabel="Period income vs expense bar comparison"
      dataTable={dataTable}
    >
      <div className="h-[246px] w-full" data-synced-period={syncedBarRow?.label ?? ""}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={normalized}
            margin={{ top: 18, right: 12, left: 4, bottom: 0 }}
            onMouseMove={(state: RechartsHoverPayload) => {
              const parsedIdx =
                state?.activeTooltipIndex !== undefined && state?.activeTooltipIndex !== null
                  ? Number(state.activeTooltipIndex)
                  : Number.NaN;
              const rawIdx = Number.isInteger(parsedIdx) && parsedIdx >= 0 ? parsedIdx : null;
              const rawLbl =
                state?.activeLabel !== undefined && state?.activeLabel !== null
                  ? state.activeLabel
                  : rawIdx !== null
                    ? normalized[rawIdx]?.label
                    : undefined;
              if (rawLbl !== undefined && rawLbl !== null) {
                setHover({
                  activeIndex: rawIdx,
                  activeLabel: formatChartTimeTick(rawLbl, "month"),
                  sourceId: "cashflow-bars",
                });
              }
            }}
            onMouseLeave={() => clearHover("cashflow-bars")}
          >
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
            <ReferenceLine y={0} ifOverflow="visible" stroke={theme.borderStrong} strokeWidth={1.25} />
            <RechartsTooltip
              isAnimationActive={false}
              allowEscapeViewBox={{ x: false, y: false }}
              wrapperStyle={getRechartsTooltipWrapperStyle(enabled)}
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
            {syncedBarRow ? (
              <ReferenceLine
                x={syncedBarRow.label}
                ifOverflow="visible"
                stroke={theme.primary}
                strokeDasharray="3 3"
                strokeWidth={1.5}
              />
            ) : null}
            <Bar
              dataKey="income"
              name="Income"
              fill={theme.emerald}
              fillOpacity={showIncome ? 1 : 0}
              shape={incomeShape as never}
              isAnimationActive={false}
            />
            <Bar
              dataKey="expense"
              name="Expense"
              fill={theme.primary}
              fillOpacity={showExpense ? 1 : 0}
              shape={expenseShape as never}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartFrame>
  );
}

/**
 * HealthScoreGauge
 * - Single CHART_SPRING drives both the SVG stroke-dashoffset AND center score readout in lockstep
 * - Tier stroke tone animates cleanly on threshold transitions
 * - 5 sequential pillar bars stagger cleanly below the arc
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
  const { enabled } = useMotionSafe();
  const theme = useChartTheme();
  const { totalScore, pillars } = deriveHealthRadarPillars(breakdown);
  const clampedTarget = Math.max(0, Math.min(100, totalScore));

  const mvScore = useMotionValue(enabled ? 0 : clampedTarget);
  const springScore = useSpring(mvScore, CHART_SPRING);
  const [animatedScore, setAnimatedScore] = useState<number>(clampedTarget);

  useEffect(() => {
    const unsub = springScore.on("change", (latest) => {
      setAnimatedScore(Math.max(0, Math.min(100, latest)));
    });
    return () => unsub();
  }, [springScore]);

  useEffect(() => {
    if (!enabled) {
      mvScore.jump(clampedTarget);
    } else {
      mvScore.set(clampedTarget);
    }
  }, [clampedTarget, enabled, mvScore]);

  if (loading) return <ChartSkeleton kind="gauge" size="lg" />;
  if (error) return <ChartErrorState message={error} onRetry={onRetry} size="lg" />;

  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const arc270 = circumference * 0.75;
  const displayedScore = enabled ? animatedScore : clampedTarget;
  const currentOffset = arc270 * (1 - displayedScore / 100);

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
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={`${arc270} ${circumference}`}
              strokeDashoffset={currentOffset}
              transform="rotate(135 62 62)"
              animate={{ stroke: toneColor }}
              transition={enabled ? { duration: 0.35, ease: CHART_EASE } : INSTANT_TRANSITION}
            />
          </svg>
          <div className="absolute text-center pt-1">
            <span className="font-heading text-3xl font-bold tabular-nums text-[var(--ea-ink)]">
              {Math.round(displayedScore)}
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
              / 100
            </span>
          </div>
        </div>
      </div>

      {/* Sequential 5 pillar bars */}
      <div className="space-y-2">
        {pillars.map((pillar, idx) => {
          const fillRatio = pillar.max > 0 ? Math.min(1, Math.max(0, pillar.score / pillar.max)) : 0;
          return (
            <Tooltip key={pillar.key} content={pillar.description} side="top" className="w-full block">
              <motion.div
                initial={enabled ? { opacity: 0, y: 6 } : false}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={
                  enabled
                    ? { duration: 0.3, delay: idx * 0.045, ease: CHART_EASE }
                    : INSTANT_TRANSITION
                }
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
                    initial={enabled ? { scaleX: 0 } : false}
                    whileInView={{ scaleX: fillRatio }}
                    viewport={{ once: true }}
                    transition={
                      enabled
                        ? {
                            duration: 0.45,
                            delay: 0.25 + idx * 0.045,
                            ease: CHART_EASE,
                          }
                        : INSTANT_TRANSITION
                    }
                    style={{ backgroundColor: toneColor, transformOrigin: "left center" }}
                    className="h-full w-full rounded-full"
                  />
                </div>
              </motion.div>
            </Tooltip>
          );
        })}
      </div>
    </div>
  );
}
