"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useApp } from "@/contexts/AppContext";
import {
  computeNiceAxisDomain,
  computeNiceTicks,
  formatChartCurrencyTick,
} from "@/lib/chart-format";
import { formatCurrency } from "@/lib/currency";
import { CHART_DURATIONS, resolveRechartsAnimation } from "@/lib/chart-motion";
import { simulateWhatIfYear } from "@/lib/finance-math";
import { useMotionSafe } from "@/lib/motion";
import type { DashboardSummary } from "@/lib/types";
import {
  ChartFrame,
  ChartLegend,
  ChartTooltip,
  getRechartsTooltipWrapperStyle,
  useChartTheme,
} from "@/components/charts/kit";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { RouteSkeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/ui/StatCard";
import { SurfaceErrorState } from "@/components/ui/SurfaceState";

export default function ForecastPage() {
  const { user, currency } = useApp();
  const { enabled } = useMotionSafe();
  const theme = useChartTheme();
  const [showBaseline, setShowBaseline] = useState(true);
  const [showSimulated, setShowSimulated] = useState(true);
  const { data, isLoading, error, mutate } = useSWR<DashboardSummary>(
    user ? `/api/dashboard?currency=${currency}` : null
  );

  const baseNetWorth = data?.netWorth ?? 1200000;
  const baseIncome = data?.monthlyIncome || 120000;
  const baseExpense = data?.monthlyExpense || 72000;

  const [incomeDeltaPct, setIncomeDeltaPct] = useState(0);
  const [diningDeltaPct, setDiningDeltaPct] = useState(0);
  const [transportDeltaPct, setTransportDeltaPct] = useState(0);
  const [shoppingDeltaPct, setShoppingDeltaPct] = useState(0);
  const [extraMonthlySavings, setExtraMonthlySavings] = useState(5000);
  const [oneTimeEvent, setOneTimeEvent] = useState(0);

  const sim = useMemo(
    () =>
      simulateWhatIfYear({
        baseNetWorth,
        monthlyIncome: baseIncome,
        monthlyExpense: baseExpense,
        incomeDeltaPct,
        diningDeltaPct,
        transportDeltaPct,
        shoppingDeltaPct,
        extraMonthlySavings,
        oneTimeEvent,
      }),
    [
      baseNetWorth,
      baseIncome,
      baseExpense,
      incomeDeltaPct,
      diningDeltaPct,
      transportDeltaPct,
      shoppingDeltaPct,
      extraMonthlySavings,
      oneTimeEvent,
    ]
  );

  const sliders = [
    { label: "Income Shift (%)", value: incomeDeltaPct, min: -40, max: 60, step: 1, set: setIncomeDeltaPct, suffix: "%" },
    { label: "Dining Spend (%)", value: diningDeltaPct, min: -60, max: 50, step: 1, set: setDiningDeltaPct, suffix: "%" },
    { label: "Transport Spend (%)", value: transportDeltaPct, min: -60, max: 50, step: 1, set: setTransportDeltaPct, suffix: "%" },
    { label: "Shopping Spend (%)", value: shoppingDeltaPct, min: -60, max: 50, step: 1, set: setShoppingDeltaPct, suffix: "%" },
    { label: `Extra Monthly Savings (${currency})`, value: extraMonthlySavings, min: 0, max: 100000, step: 1000, set: setExtraMonthlySavings, suffix: "" },
    { label: `One-Time Windfall / Expense (${currency})`, value: oneTimeEvent, min: -500000, max: 1000000, step: 5000, set: setOneTimeEvent, suffix: "" },
  ];

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Wealth & Planning"
          title="What-If Financial Simulator"
          subtitle="Zero-latency client-side scenario modeling across 12 months."
          actions={<Badge tone="primary">Client-Side Engine</Badge>}
        />
      </PageSection>

      {user && isLoading && !data ? (
        <RouteSkeleton preset="kpis-charts" />
      ) : error ? (
        <SurfaceErrorState
          message={error instanceof Error ? error.message : "Could not sync ledger baseline"}
          onRetry={() => void mutate()}
        />
      ) : (
        <>

      <PageSection stage="kpi" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <StatCard
          featured
          className="lg:col-span-6"
          label="12-Month Net Worth Delta"
          value={sim.projected12MDelta}
          currency={currency}
          deltaTone={sim.projected12MDelta >= 0 ? "emerald" : "rose"}
          icon={<MaterialIcon name="trending_up" size={20} />}
        />
        <StatCard
          className="lg:col-span-3"
          label="Current Monthly Surplus"
          value={sim.baseSurplus}
          currency={currency}
          deltaTone="neutral"
        />
        <StatCard
          className="lg:col-span-3"
          label="Simulated Surplus"
          value={sim.simulatedSurplus}
          currency={currency}
          deltaTone={sim.simulatedSurplus >= sim.baseSurplus ? "emerald" : "rose"}
        />
      </PageSection>

      <PageSection stage="chart" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-5 space-y-4">
          <CardHeader title="Scenario Levers" subtitle="Adjust habits and income in real time" />
          <div className="space-y-4">
            {sliders.map((s) => (
              <div key={s.label} className="space-y-1">
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-[var(--ea-ink-secondary)]">{s.label}</span>
                  <span className="font-bold tabular-nums text-[var(--ea-ink)]">
                    {s.suffix ? (
                      <AnimatedCounter value={s.value} suffix={s.suffix} />
                    ) : (
                      <AnimatedCounter value={s.value} currency={currency} />
                    )}
                  </span>
                </div>
                <input
                  type="range"
                  min={s.min}
                  max={s.max}
                  step={s.step}
                  value={s.value}
                  onChange={(e) => s.set(Number(e.target.value))}
                  className="w-full accent-primary cursor-pointer"
                />
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader
            title="12-Month Runway & Projection Band"
            subtitle="Baseline path vs simulated cash-flow strategy with ±6% scenario envelope"
          />
          {(() => {
            const bandedMonths = sim.months.map((m, idx) => {
              const spread = Math.round(Math.abs(m.simulated) * Math.min(0.18, 0.025 * Math.sqrt(idx + 1)));
              const lower = m.simulated - spread;
              const upper = m.simulated + spread;
              return {
                ...m,
                runwayBand: [lower, upper] as [number, number],
              };
            });
            const fcDomain = computeNiceAxisDomain(
              bandedMonths.flatMap((m) => [
                showBaseline ? m.baseline : 0,
                showSimulated ? m.runwayBand[0] : 0,
                showSimulated ? m.runwayBand[1] : 0,
              ]),
              { allowNegative: true, fallbackMax: 100000 }
            );
            const fcTicks = computeNiceTicks(fcDomain, 6);
            const hiddenSet = new Set<string>();
            if (!showBaseline) hiddenSet.add("baseline");
            if (!showSimulated) {
              hiddenSet.add("simulated");
              hiddenSet.add("runwayBand");
            }

            return (
              <ChartFrame
                size="lg"
                height={320}
                className="mt-4"
                emptyIllustration="fire"
                isEmpty={bandedMonths.length === 0}
                legend={
                  <ChartLegend
                    items={[
                      { key: "baseline", label: "Current Trajectory", color: theme.inkMuted, active: showBaseline },
                      { key: "simulated", label: "Simulated Path (±Band)", color: theme.emerald, active: showSimulated },
                    ]}
                    onToggle={(k) => {
                      if (k === "baseline") setShowBaseline((v) => (v && !showSimulated ? true : !v));
                      else setShowSimulated((v) => (v && !showBaseline ? true : !v));
                    }}
                  />
                }
                ariaLabel={`12-month forecast trajectory comparing baseline vs simulated surplus (${sim.projected12MDelta >= 0 ? "+" : ""}${formatCurrency(sim.projected12MDelta, currency, { compact: true })} delta)`}
                dataTable={{
                  caption: `12-Month What-If Forecast in ${currency}`,
                  headers: ["Month", "Baseline", "Simulated", "Runway Band"],
                  rows: bandedMonths.map((m) => [
                    m.month,
                    formatCurrency(m.baseline, currency),
                    formatCurrency(m.simulated, currency),
                    `${formatCurrency(m.runwayBand[0], currency, { compact: true })} – ${formatCurrency(m.runwayBand[1], currency, { compact: true })}`,
                  ]),
                }}
              >
                <div className="h-[320px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={bandedMonths} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
                      <defs>
                        <linearGradient id="eaFcBaseline" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={theme.inkMuted} stopOpacity={0.14} />
                          <stop offset="92%" stopColor={theme.inkMuted} stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="eaFcSimulated" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={theme.emerald} stopOpacity={0.22} />
                          <stop offset="92%" stopColor={theme.emerald} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={theme.gridLine} vertical={false} />
                      <XAxis
                        dataKey="month"
                        tick={{ fill: theme.inkMuted, fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        domain={fcDomain}
                        ticks={fcTicks}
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
                            hiddenKeys={hiddenSet}
                          />
                        )}
                      />
                      <Area
                        type="monotone"
                        dataKey="runwayBand"
                        name="Confidence Band"
                        stroke="none"
                        fill={theme.emerald}
                        fillOpacity={showSimulated ? 0.12 : 0}
                        {...resolveRechartsAnimation(
                          enabled,
                          CHART_DURATIONS.areaDrawMs,
                          CHART_DURATIONS.areaFillDelayMs
                        )}
                      />
                      <Area
                        type="monotone"
                        dataKey="baseline"
                        name="Current Trajectory"
                        stroke={theme.inkMuted}
                        strokeWidth={showBaseline ? 2 : 0}
                        strokeOpacity={showBaseline ? 1 : 0}
                        fill="url(#eaFcBaseline)"
                        fillOpacity={showBaseline ? 1 : 0}
                        {...resolveRechartsAnimation(enabled, CHART_DURATIONS.areaDrawMs)}
                      />
                      <Area
                        type="monotone"
                        dataKey="simulated"
                        name="Simulated Path"
                        stroke={theme.emerald}
                        strokeWidth={showSimulated ? 2 : 0}
                        strokeOpacity={showSimulated ? 1 : 0}
                        fill="url(#eaFcSimulated)"
                        fillOpacity={showSimulated ? 1 : 0}
                        activeDot={
                          showSimulated
                            ? { r: 4, fill: theme.emerald, stroke: theme.surface, strokeWidth: 2 }
                            : false
                        }
                        {...resolveRechartsAnimation(enabled, CHART_DURATIONS.areaDrawMs)}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </ChartFrame>
            );
          })()}
        </Card>
      </PageSection>
        </>
      )}
    </PageIntro>
  );
}
