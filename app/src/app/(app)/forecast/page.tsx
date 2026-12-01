"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import useSWR from "swr";
import { motion } from "framer-motion";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceDot,
  ReferenceLine,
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
import { shiftMonthKey, toMonthKey } from "@/lib/dateUtils";
import { computePercentDelta, deltaSemantics, simulateWhatIfYear } from "@/lib/finance-math";
import { useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { DashboardSummary } from "@/lib/types";
import {
  CHART_FONT_FAMILY,
  ChartFrame,
  ChartLegend,
  ChartTooltip,
  ChartXAxisTick,
  CurrencyYAxisTick,
  createRechartsTakaLabel,
  getRechartsTooltipWrapperStyle,
  useChartTheme,
  useRechartsPathDraw,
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
  const [showBand, setShowBand] = useState(true);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const scrubTimerRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (scrubTimerRef.current) window.clearTimeout(scrubTimerRef.current);
    };
  }, []);
  const {
    containerRef: fcChartRef,
    markEntered: markFcEntered,
    isDrawing: fcDrawing,
    areaAnimProps: fcAreaAnimProps,
  } = useRechartsPathDraw(enabled, { morphDurationMs: 240, immediate: isScrubbing });

  function handleSliderChange(setter: (val: number) => void, val: number) {
    setIsScrubbing(true);
    if (scrubTimerRef.current) window.clearTimeout(scrubTimerRef.current);
    scrubTimerRef.current = window.setTimeout(() => setIsScrubbing(false), 140);
    setter(val);
  }

  const horizonEndLabel = useMemo(() => {
    const endKey = shiftMonthKey(toMonthKey(), 12);
    const dt = new Date(`${endKey}-01T00:00:00Z`);
    return Number.isNaN(dt.getTime())
      ? "M12"
      : dt.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
  }, []);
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
  const [extraMonthlySavings, setExtraMonthlySavings] = useState(0);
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

  const surplusPct = computePercentDelta(sim.simulatedSurplus, sim.baseSurplus);
  const surplusSem = deltaSemantics("savings", surplusPct, "current surplus");
  const netWorthDeltaPct = computePercentDelta(
    baseNetWorth + sim.projected12MDelta,
    baseNetWorth
  );
  const netWorthSem = deltaSemantics("networth", netWorthDeltaPct, "baseline trajectory");

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Wealth & Planning"
          title="What-If Forecast"
          subtitle="Simulate income shifts, category caps, and extra savings over 12 months."
          actions={<Badge tone="primary">12-Month Scenario</Badge>}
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
          label="12-Month Net Worth Difference"
          value={sim.projected12MDelta}
          currency={currency}
          delta={sim.projected12MDelta === 0 ? "0% change" : `${netWorthSem.formattedPct} vs baseline`}
          deltaTone={sim.projected12MDelta === 0 ? "neutral" : netWorthSem.tone}
          deltaArrow={netWorthSem.arrow}
          deltaTitle={netWorthSem.title}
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
          label="Simulated Monthly Surplus"
          value={sim.simulatedSurplus}
          currency={currency}
          delta={
            sim.simulatedSurplus === sim.baseSurplus
              ? "Matches baseline"
              : `${surplusSem.formattedPct} vs current`
          }
          deltaTone={sim.simulatedSurplus === sim.baseSurplus ? "neutral" : surplusSem.tone}
          deltaArrow={surplusSem.arrow}
          deltaTitle={surplusSem.title}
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
                  onPointerDown={() => setIsScrubbing(true)}
                  onPointerUp={() => {
                    if (scrubTimerRef.current) window.clearTimeout(scrubTimerRef.current);
                    scrubTimerRef.current = window.setTimeout(() => setIsScrubbing(false), 80);
                  }}
                  onPointerCancel={() => setIsScrubbing(false)}
                  onChange={(e) => handleSliderChange(s.set, Number(e.target.value))}
                  className="w-full accent-primary cursor-pointer"
                />
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader
            title="12-Month Runway & Projection Band"
            subtitle={`in ${currency} — baseline path vs simulated cash-flow strategy with ±6% scenario envelope`}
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
            } else if (!showBand) {
              hiddenSet.add("runwayBand");
            }
            const lastPt = bandedMonths[bandedMonths.length - 1];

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
                      {
                        key: "baseline",
                        label: "Current Trajectory",
                        color: theme.inkMuted,
                        active: showBaseline,
                        shape: "dashed",
                      },
                      {
                        key: "simulated",
                        label: "Simulated Path",
                        color: theme.emerald,
                        active: showSimulated,
                        shape: "line",
                      },
                      {
                        key: "runwayBand",
                        label: "±Range Band",
                        color: theme.emerald,
                        active: showSimulated && showBand,
                        shape: "square",
                      },
                    ]}
                    onToggle={(k) => {
                      if (k === "baseline") setShowBaseline((v) => (v && !showSimulated ? true : !v));
                      else if (k === "simulated") setShowSimulated((v) => (v && !showBaseline ? true : !v));
                      else setShowBand((v) => !v);
                    }}
                  />
                }
                ariaLabel={`12-month forecast trajectory comparing baseline vs simulated surplus (${sim.projected12MDelta >= 0 ? "+" : ""}${formatCurrency(sim.projected12MDelta, currency, { compact: true })} difference)`}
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
                <motion.div
                  ref={fcChartRef}
                  initial={false}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true, amount: 0.15 }}
                  onViewportEnter={markFcEntered}
                  className={cn("h-[320px] w-full", fcDrawing && "ea-chart-drawing")}
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={bandedMonths} margin={{ top: 24, right: 112, left: 4, bottom: 0 }}>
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
                      <ReferenceLine y={0} stroke={theme.borderStrong} strokeWidth={1.25} />
                      <XAxis
                        dataKey="month"
                        tick={<ChartXAxisTick fill={theme.inkMuted} fontSize={11} />}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        domain={fcDomain}
                        ticks={fcTicks}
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
                            hiddenKeys={hiddenSet}
                            headerFormatter={(lbl) => `${lbl} · Projected`}
                            footerNote="Projected scenario · Confidence envelope widens (±2.5% × √m)"
                          />
                        )}
                      />
                      <Area
                        type="monotone"
                        dataKey="runwayBand"
                        name="Confidence Band"
                        stroke="none"
                        fill={theme.emerald}
                        fillOpacity={showSimulated && showBand ? 0.12 : 0}
                        {...fcAreaAnimProps}
                      />
                      <Area
                        type="monotone"
                        dataKey="baseline"
                        name="Current Trajectory"
                        stroke={theme.inkMuted}
                        strokeDasharray="5 4"
                        strokeWidth={showBaseline ? 2 : 0}
                        strokeOpacity={showBaseline ? 1 : 0}
                        fill="url(#eaFcBaseline)"
                        fillOpacity={showBaseline ? 1 : 0}
                        activeDot={
                          showBaseline
                            ? { r: 5, fill: theme.inkMuted, stroke: theme.inkMuted, strokeOpacity: 0.28, strokeWidth: 6 }
                            : false
                        }
                        {...fcAreaAnimProps}
                      />
                      <Area
                        type="monotone"
                        dataKey="simulated"
                        name="Simulated Path"
                        stroke={theme.emerald}
                        strokeWidth={showSimulated ? 2.25 : 0}
                        strokeOpacity={showSimulated ? 1 : 0}
                        fill="url(#eaFcSimulated)"
                        fillOpacity={showSimulated ? 1 : 0}
                        activeDot={
                          showSimulated
                            ? { r: 5, fill: theme.emerald, stroke: theme.emerald, strokeOpacity: 0.32, strokeWidth: 6 }
                            : false
                        }
                        {...fcAreaAnimProps}
                      />
                      {lastPt && showBaseline ? (
                        <ReferenceDot
                          x={lastPt.month}
                          y={lastPt.baseline}
                          r={3.5}
                          fill={theme.inkMuted}
                          stroke={theme.surface}
                          strokeWidth={1.5}
                          label={{
                            value: "Baseline",
                            position: "right",
                            fill: theme.inkMuted,
                            fontSize: 10.5,
                            fontFamily: CHART_FONT_FAMILY,
                          }}
                        />
                      ) : null}
                      {lastPt && showSimulated ? (
                        <ReferenceDot
                          x={lastPt.month}
                          y={lastPt.simulated}
                          r={4.5}
                          fill={theme.emerald}
                          stroke={theme.surface}
                          strokeWidth={2}
                          label={createRechartsTakaLabel({
                            text: `${formatChartCurrencyTick(lastPt.simulated, currency, { fixedDecimals: 2 })} in ${horizonEndLabel}`,
                            fill: theme.emeraldText,
                            fontSize: 10.5,
                            fontWeight: 600,
                            dy: -12,
                            textAnchor: "end",
                            clampBounds: { minX: 72, maxX: 540, minY: 14 },
                          })}
                        />
                      ) : null}
                    </AreaChart>
                  </ResponsiveContainer>
                </motion.div>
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
