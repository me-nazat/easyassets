"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  computeNiceAxisDomain,
  computeNiceTicks,
  formatChartCurrencyTick,
} from "@/lib/chart-format";
import { formatCurrency } from "@/lib/currency";
import { deriveDebtComparisonData } from "@/lib/diagram-data";
import { useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import {
  CHART_FONT_FAMILY,
  ChartFrame,
  ChartLegend,
  ChartTooltip,
  ChartXAxisTick,
  CurrencyYAxisTick,
  getRechartsTooltipWrapperStyle,
  useChartTheme,
  useRechartsPathDraw,
} from "@/components/charts/kit";

export function DebtPayoffTimelineDiagram({
  debts,
  extraMonthly,
  strategy,
  currency,
  loading = false,
  error,
  onRetry,
}: {
  debts: ReadonlyArray<{ name: string; balance: number; aprPct: number; minimumPayment: number }>;
  extraMonthly: number;
  strategy: "avalanche" | "snowball";
  currency: string;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
}) {
  const { enabled } = useMotionSafe();
  const theme = useChartTheme();
  const [hiddenKeys, setHiddenKeys] = useState<Set<string>>(() => new Set());
  const {
    containerRef,
    markEntered,
    isDrawing,
    areaAnimProps,
  } = useRechartsPathDraw(enabled);

  const comparison = useMemo(
    () => deriveDebtComparisonData(debts, extraMonthly, strategy),
    [debts, extraMonthly, strategy]
  );

  const chartRows = useMemo(
    () =>
      comparison.series.map((pt) => {
        const flat: Record<string, string | number> = {
          label: pt.label,
          month: pt.month,
          monthsRemaining: pt.monthsRemaining,
          avalanche: pt.avalancheRemaining,
          snowball: pt.snowballRemaining,
        };
        for (const name of comparison.debtNames) {
          flat[`debt_${name}`] = pt.perDebt[name] ?? 0;
        }
        return flat;
      }),
    [comparison]
  );

  const colorMap = useMemo(
    () => theme.assignCategories(comparison.debtNames),
    [theme, comparison.debtNames]
  );

  const vals = chartRows.flatMap((r) => [
    Number(r.avalanche ?? 0),
    Number(r.snowball ?? 0),
  ]);
  const domain = computeNiceAxisDomain(vals, { fallbackMax: 50000 });
  const yTicks = computeNiceTicks(domain, 6);

  const debtFreeMonth = strategy === "avalanche" ? comparison.avalancheMonths : comparison.snowballMonths;
  const altStrategyKey = strategy === "avalanche" ? "snowball" : "avalanche";
  const altLabel = strategy === "avalanche" ? "Snowball Comparison" : "Avalanche Comparison";
  const toggleSeries = (key: string) => {
    setHiddenKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };
  const lastRow = chartRows[chartRows.length - 1];

  const dataTable = useMemo(
    () => ({
      caption: `Debt payoff schedule comparing Avalanche vs Snowball in ${currency}`,
      headers: ["Month", "Avalanche Balance", "Snowball Balance"],
      rows: comparison.series.map((s) => [
        s.label,
        formatCurrency(s.avalancheRemaining, currency),
        formatCurrency(s.snowballRemaining, currency),
      ]),
    }),
    [comparison.series, currency]
  );

  return (
    <ChartFrame
      size="lg"
      height={272}
      loading={loading}
      error={error}
      isEmpty={comparison.isEmpty}
      onRetry={onRetry}
      skeletonKind="area"
      emptyIllustration="debts"
      emptyTitle="No active debt payoff curve yet"
      emptyHint="Add your loans or cards below to model Avalanche vs Snowball payoff milestones."
      emptyActionLabel="Add a debt"
      emptyActionHref="/debts"
      actions={
        !comparison.isEmpty ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-accent-emerald/30 bg-accent-emerald/10 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ea-emerald-text)]">
              Debt-free: {comparison.debtFreeDateLabel}
            </span>
            {comparison.interestSavedVsMinimum > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-[var(--radius-pill)] border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ea-primary-text)] tabular-nums">
                Saves {formatCurrency(comparison.interestSavedVsMinimum, currency, { compact: true })} interest vs minimum-only
              </span>
            ) : null}
          </div>
        ) : undefined
      }
      legend={
        <ChartLegend
          items={[
            ...comparison.debtNames.slice(0, 5).map((n) => ({
              key: `debt_${n}`,
              label: n,
              color: colorMap.get(n) ?? theme.primary,
              active: !hiddenKeys.has(`debt_${n}`),
              shape: "square" as const,
            })),
            {
              key: altStrategyKey,
              label: altLabel,
              color: theme.inkMuted,
              active: !hiddenKeys.has(altStrategyKey),
              shape: "dashed" as const,
            },
          ]}
          onToggle={toggleSeries}
        />
      }
      ariaLabel={`Debt payoff timeline reaching debt-free in ${comparison.debtFreeDateLabel} (${debtFreeMonth} months) under ${strategy} strategy`}
      dataTable={dataTable}
    >
      <motion.div
        ref={containerRef}
        initial={false}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: 0.15 }}
        onViewportEnter={markEntered}
        className={cn("h-[272px] w-full", isDrawing && "ea-chart-drawing")}
      >
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 520, height: 272 }}>
          <AreaChart data={chartRows} margin={{ top: 20, right: 86, left: 4, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={theme.gridLine} vertical={false} />
            <ReferenceLine y={0} stroke={theme.borderStrong} strokeWidth={1.25} />
            <XAxis
              dataKey="label"
              tick={<ChartXAxisTick fill={theme.inkMuted} fontSize={11} />}
              axisLine={false}
              tickLine={false}
              minTickGap={16}
            />
            <YAxis
              domain={domain}
              ticks={yTicks}
              tickFormatter={(v: number) => formatChartCurrencyTick(v, currency)}
              tick={<CurrencyYAxisTick fill={theme.inkMuted} fontSize={11} formatter={(v) => formatChartCurrencyTick(v, currency)} />}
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
                  headerFormatter={(lbl) => `${lbl} · Projected`}
                  footerNote={(_, rows) => {
                    const mRem = Number(rows[0]?.payload?.monthsRemaining ?? debtFreeMonth);
                    return `${mRem} mo remaining · Saves ${formatCurrency(comparison.interestSavedVsMinimum, currency, { compact: true })} interest vs minimum-only`;
                  }}
                />
              )}
            />

            {/* Stacked remaining balance areas per debt */}
            {comparison.debtNames.map((name, idx) => {
              const col = colorMap.get(name) ?? theme.primary;
              const isHidden = hiddenKeys.has(`debt_${name}`);
              return (
                <Area
                  key={name}
                  type="monotone"
                  stackId="debt-stack"
                  dataKey={`debt_${name}`}
                  name={name}
                  stroke={col}
                  strokeWidth={isHidden ? 0 : 1.75}
                  strokeDasharray={idx % 2 === 1 ? "5 2" : undefined}
                  fill={col}
                  fillOpacity={isHidden ? 0 : 0.22}
                  activeDot={
                    !isHidden
                      ? { r: 4.5, fill: col, stroke: col, strokeOpacity: 0.28, strokeWidth: 5 }
                      : false
                  }
                  {...areaAnimProps}
                />
              );
            })}

            {/* Alternative strategy comparison dashed overlay */}
            <Line
              type="monotone"
              dataKey={altStrategyKey}
              name={altLabel}
              stroke={theme.inkMuted}
              strokeWidth={hiddenKeys.has(altStrategyKey) ? 0 : 2}
              strokeOpacity={hiddenKeys.has(altStrategyKey) ? 0 : 0.85}
              strokeDasharray="6 4"
              dot={false}
              activeDot={
                !hiddenKeys.has(altStrategyKey)
                  ? { r: 4.5, fill: theme.inkMuted, stroke: theme.inkMuted, strokeOpacity: 0.25, strokeWidth: 5 }
                  : false
              }
              {...areaAnimProps}
            />

            {lastRow && !hiddenKeys.has(altStrategyKey) ? (
              <ReferenceDot
                x={String(lastRow.label)}
                y={Number(lastRow[altStrategyKey] ?? 0)}
                r={3.5}
                fill={theme.inkMuted}
                stroke={theme.surface}
                strokeWidth={1.5}
                label={{
                  value: strategy === "avalanche" ? "Snowball" : "Avalanche",
                  position: "right",
                  fill: theme.inkMuted,
                  fontSize: 10.5,
                  fontFamily: CHART_FONT_FAMILY,
                }}
              />
            ) : null}

            {lastRow && comparison.debtNames.some((n) => !hiddenKeys.has(`debt_${n}`)) ? (
              <ReferenceDot
                x={String(lastRow.label)}
                y={0}
                r={4}
                fill={theme.primary}
                stroke={theme.surface}
                strokeWidth={1.5}
                label={{
                  value: strategy === "avalanche" ? "Avalanche" : "Snowball",
                  position: "insideBottomRight",
                  fill: theme.primaryText,
                  fontSize: 10.5,
                  fontWeight: 600,
                  fontFamily: CHART_FONT_FAMILY,
                }}
              />
            ) : null}

            {/* Individual debt payoff markers + Debt-Free flag */}
            {comparison.milestones.slice(0, 4).map((ms) => {
              const pt = chartRows.find((r) => Number(r.month) >= ms.month);
              if (!pt) return null;
              return (
                <ReferenceLine
                  key={`${ms.name}-${ms.month}`}
                  x={String(pt.label)}
                  stroke={theme.primary}
                  strokeDasharray="3 3"
                  label={{
                    value: `${ms.name} paid`,
                    fill: theme.primaryText,
                    fontSize: 10,
                    fontFamily: CHART_FONT_FAMILY,
                    position: "insideTopLeft",
                  }}
                />
              );
            })}

            {lastRow ? (
              <ReferenceLine
                x={String(lastRow.label)}
                stroke={theme.emerald}
                strokeWidth={1.5}
                label={{
                  value: `Debt-free: ${comparison.debtFreeDateLabel}`,
                  fill: theme.emeraldText,
                  fontSize: 10.5,
                  fontFamily: CHART_FONT_FAMILY,
                  position: "top",
                }}
              />
            ) : null}
          </AreaChart>
        </ResponsiveContainer>
      </motion.div>
    </ChartFrame>
  );
}
