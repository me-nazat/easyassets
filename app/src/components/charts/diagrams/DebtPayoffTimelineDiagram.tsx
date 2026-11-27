"use client";

import { useMemo } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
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
import { CHART_DURATIONS, resolveRechartsAnimation } from "@/lib/chart-motion";
import { deriveDebtComparisonData } from "@/lib/diagram-data";
import { useMotionSafe } from "@/lib/motion";
import {
  ChartFrame,
  ChartLegend,
  ChartTooltip,
  getRechartsTooltipWrapperStyle,
  useChartTheme,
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
      legend={
        <ChartLegend
          items={[
            ...comparison.debtNames.slice(0, 5).map((n) => ({
              key: n,
              label: n,
              color: colorMap.get(n) ?? theme.primary,
              active: true,
            })),
            {
              key: altStrategyKey,
              label: altLabel,
              color: theme.inkMuted,
              active: true,
            },
          ]}
        />
      }
      ariaLabel={`Debt payoff timeline reaching zero in ${debtFreeMonth} months under ${strategy} strategy`}
      dataTable={dataTable}
    >
      <div className="h-[272px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartRows} margin={{ top: 16, right: 20, left: 4, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={theme.gridLine} vertical={false} />
            <XAxis
              dataKey="label"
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
                />
              )}
            />

            {/* Stacked remaining balance areas per debt */}
            {comparison.debtNames.map((name) => {
              const col = colorMap.get(name) ?? theme.primary;
              return (
                <Area
                  key={name}
                  type="monotone"
                  stackId="debt-stack"
                  dataKey={`debt_${name}`}
                  name={name}
                  stroke={col}
                  strokeWidth={1.75}
                  fill={col}
                  fillOpacity={0.22}
                  {...resolveRechartsAnimation(enabled, CHART_DURATIONS.areaDrawMs)}
                />
              );
            })}

            {/* Alternative strategy comparison dashed overlay */}
            <Line
              type="monotone"
              dataKey={altStrategyKey}
              name={altLabel}
              stroke={theme.inkMuted}
              strokeWidth={2}
              strokeDasharray="5 4"
              dot={false}
              {...resolveRechartsAnimation(enabled, CHART_DURATIONS.areaDrawMs + 120)}
            />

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
                    position: "insideTopLeft",
                  }}
                />
              );
            })}

            {chartRows.length > 0 ? (
              <ReferenceLine
                x={String(chartRows[chartRows.length - 1].label)}
                stroke={theme.emerald}
                strokeWidth={1.5}
                label={{
                  value: `Debt-Free (${debtFreeMonth}m)`,
                  fill: theme.emeraldText,
                  fontSize: 10.5,
                  position: "top",
                }}
              />
            ) : null}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </ChartFrame>
  );
}
