"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
import { calculateFireProjection, type FireMode } from "@/lib/finance-math";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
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
import { Money } from "@/components/ui/Money";
import { Card, CardHeader } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { MotionList, MotionListItem } from "@/components/ui/MotionList";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { StatCard } from "@/components/ui/StatCard";

export default function FirePlannerPage() {
  const { currency } = useApp();
  const { enabled } = useMotionSafe();
  const theme = useChartTheme();
  const [mode, setMode] = useState<FireMode>("regular");
  const [currentNetWorth, setCurrentNetWorth] = useState(1500000);
  const [monthlySavings, setMonthlySavings] = useState(45000);
  const [annualReturnPct, setAnnualReturnPct] = useState(9);
  const [annualSpending, setAnnualSpending] = useState(720000);
  const [currentAge, setCurrentAge] = useState(29);
  const [targetAge, setTargetAge] = useState(45);
  const [showPortfolio, setShowPortfolio] = useState(true);
  const [showTarget, setShowTarget] = useState(true);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const scrubTimerRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (scrubTimerRef.current) window.clearTimeout(scrubTimerRef.current);
    };
  }, []);
  const {
    containerRef: fireChartRef,
    markEntered: markFireEntered,
    isDrawing: fireDrawing,
    areaAnimProps: fireAreaAnimProps,
  } = useRechartsPathDraw(enabled, { morphDurationMs: 240, immediate: isScrubbing });

  const fire = useMemo(
    () =>
      calculateFireProjection({
        currentNetWorth,
        monthlySavings,
        annualReturnPct,
        annualSpending,
        currentAge,
        targetAge,
        mode,
      }),
    [currentNetWorth, monthlySavings, annualReturnPct, annualSpending, currentAge, targetAge, mode]
  );

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Wealth & Planning"
          title="FIRE Independence Planner"
          subtitle="Calculate your financial independence timeline across Lean, Regular, and Fat tiers."
          actions={
            <SegmentedControl
              layoutId="fire-mode"
              value={mode}
              onChange={setMode}
              options={[
                { value: "lean", label: "Lean (0.75×)" },
                { value: "regular", label: "Regular (1×)" },
                { value: "fat", label: "Fat (1.5×)" },
              ]}
            />
          }
        />
      </PageSection>

      <PageSection stage="kpi" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <StatCard
          featured
          className="lg:col-span-6"
          label="Target FIRE Number"
          value={fire.fireNumber}
          currency={currency}
          delta={`${mode} tier`}
          deltaTone="primary"
          icon={<MaterialIcon name="local_fire_department" size={20} />}
        />
        <StatCard
          className="lg:col-span-3"
          label="Years to FIRE"
          value={fire.yearsToFire}
          suffix=" yrs"
          delta="Compounding horizon"
          deltaTone="emerald"
        />
        <StatCard
          className="lg:col-span-3"
          label={`Required Monthly (Age ${targetAge})`}
          value={fire.requiredMonthlySavings}
          currency={currency}
          delta={`${annualReturnPct}% return`}
          deltaTone="amber"
        />
      </PageSection>

      <PageSection stage="chart" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-4 space-y-4">
          <CardHeader title="Assumptions" />
          <Input
            label={`Current Net Worth (${currency})`}
            type="number"
            value={currentNetWorth}
            onChange={(e) => setCurrentNetWorth(Number(e.target.value) || 0)}
          />
          <Input
            label={`Monthly Savings (${currency})`}
            type="number"
            value={monthlySavings}
            onChange={(e) => setMonthlySavings(Number(e.target.value) || 0)}
          />
          <Input
            label={`Annual Retirement Spend (${currency})`}
            type="number"
            value={annualSpending}
            onChange={(e) => setAnnualSpending(Number(e.target.value) || 0)}
          />
          <div>
            <div className="flex justify-between text-xs font-medium mb-1">
              <span className="text-[var(--ea-ink-secondary)]">Expected Annual Return</span>
              <span className="font-bold tabular-nums">{annualReturnPct}%</span>
            </div>
            <input
              type="range"
              min={3}
              max={15}
              step={0.5}
              value={annualReturnPct}
              onPointerDown={() => setIsScrubbing(true)}
              onPointerUp={() => {
                if (scrubTimerRef.current) window.clearTimeout(scrubTimerRef.current);
                scrubTimerRef.current = window.setTimeout(() => setIsScrubbing(false), 80);
              }}
              onPointerCancel={() => setIsScrubbing(false)}
              onChange={(e) => {
                setIsScrubbing(true);
                if (scrubTimerRef.current) window.clearTimeout(scrubTimerRef.current);
                scrubTimerRef.current = window.setTimeout(() => setIsScrubbing(false), 140);
                setAnnualReturnPct(Number(e.target.value));
              }}
              className="w-full accent-primary cursor-pointer"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Current Age"
              type="number"
              value={currentAge}
              onChange={(e) => setCurrentAge(Number(e.target.value) || 18)}
            />
            <Input
              label="Target Age"
              type="number"
              value={targetAge}
              onChange={(e) => setTargetAge(Number(e.target.value) || 40)}
            />
          </div>
        </Card>

        <div className="lg:col-span-8 space-y-5">
          <Card>
            <CardHeader title="Compounding Horizon" subtitle={`in ${currency} — projected portfolio vs FIRE target line`} />
            {(() => {
              const domain = computeNiceAxisDomain(
                fire.series.flatMap((s) => [
                  showPortfolio ? s.projected : 0,
                  showTarget ? s.fireTarget : 0,
                ]),
                { fallbackMax: 1000000 }
              );
              const yTicks = computeNiceTicks(domain, 6);
              const lastPt = fire.series[fire.series.length - 1];
              const hiddenSet = new Set<string>();
              if (!showPortfolio) hiddenSet.add("projected");

              return (
                <ChartFrame
                  size="md"
                  height={280}
                  className="mt-4"
                  emptyIllustration="fire"
                  isEmpty={fire.series.length === 0 || annualSpending <= 0}
                  emptyActionLabel="Adjust savings inputs"
                  onEmptyAction={() => setAnnualSpending(720000)}
                  error={
                    targetAge <= currentAge
                      ? "Target age must be greater than current age to model compounding."
                      : undefined
                  }
                  onRetry={() => setTargetAge(Math.max(currentAge + 10, 45))}
                  legend={
                    <ChartLegend
                      items={[
                        {
                          key: "projected",
                          label: "Portfolio Trajectory",
                          color: theme.primary,
                          active: showPortfolio,
                          shape: "line",
                        },
                        {
                          key: "target",
                          label: "FIRE Target",
                          color: theme.amber,
                          active: showTarget,
                          shape: "dashed",
                        },
                      ]}
                      onToggle={(k) => {
                        if (k === "projected") setShowPortfolio((v) => (v && !showTarget ? true : !v));
                        else setShowTarget((v) => (v && !showPortfolio ? true : !v));
                      }}
                    />
                  }
                  ariaLabel={`FIRE portfolio compounding trajectory to target ${formatCurrency(fire.fireNumber, currency, { compact: true })}`}
                  dataTable={{
                    caption: `FIRE Compounding Horizon (${mode}) in ${currency}`,
                    headers: ["Age", "Year", "Projected Portfolio", "FIRE Target"],
                    rows: fire.series.map((pt) => [
                      pt.age,
                      pt.year,
                      formatCurrency(pt.projected, currency),
                      formatCurrency(pt.fireTarget, currency),
                    ]),
                  }}
                >
                  <motion.div
                    ref={fireChartRef}
                    initial={false}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true, amount: 0.15 }}
                    onViewportEnter={markFireEntered}
                    className={cn("h-[280px] w-full", fireDrawing && "ea-chart-drawing")}
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={fire.series} margin={{ top: 16, right: 76, left: 4, bottom: 0 }}>
                        <defs>
                          <linearGradient id="eaFireFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={theme.primary} stopOpacity={0.22} />
                            <stop offset="92%" stopColor={theme.primary} stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={theme.gridLine} vertical={false} />
                        <ReferenceLine y={0} stroke={theme.borderStrong} strokeWidth={1.25} />
                        <XAxis
                          dataKey="age"
                          tickFormatter={(age) => `Age ${age}`}
                          tick={<ChartXAxisTick fill={theme.inkMuted} fontSize={11} stringFormatter={(age) => `Age ${age}`} />}
                          axisLine={false}
                          tickLine={false}
                          minTickGap={22}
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
                              label={tipProps.label ? `Age ${tipProps.label} · Projected` : ""}
                              payload={tipProps.payload as never}
                              currency={currency}
                              hiddenKeys={hiddenSet}
                            />
                          )}
                        />
                        {showTarget ? (
                          <ReferenceLine
                            y={fire.fireNumber}
                            stroke={theme.amber}
                            strokeDasharray="6 4"
                            strokeWidth={1.75}
                            label={createRechartsTakaLabel({
                              text: `FIRE Target · ${formatChartCurrencyTick(fire.fireNumber, currency)}`,
                              fill: theme.amberText,
                              fontSize: 10.5,
                              fontWeight: 600,
                              dx: 8,
                              dy: -8,
                              textAnchor: "start",
                              clampBounds: { minX: 72, maxX: 480, minY: 14 },
                            })}
                          />
                        ) : null}
                        <Area
                          type="monotone"
                          dataKey="projected"
                          name="Portfolio"
                          stroke={theme.primary}
                          strokeWidth={showPortfolio ? 2 : 0}
                          strokeOpacity={showPortfolio ? 1 : 0}
                          fill="url(#eaFireFill)"
                          fillOpacity={showPortfolio ? 1 : 0}
                          activeDot={
                            showPortfolio
                              ? { r: 5, fill: theme.primary, stroke: theme.primary, strokeOpacity: 0.3, strokeWidth: 6 }
                              : false
                          }
                          {...fireAreaAnimProps}
                        />
                        {lastPt && showPortfolio ? (
                          <ReferenceDot
                            x={lastPt.age}
                            y={lastPt.projected}
                            r={4.5}
                            fill={theme.primary}
                            stroke={theme.surface}
                            strokeWidth={2}
                            label={{
                              value: "Portfolio",
                              position: "right",
                              fill: theme.primaryText,
                              fontSize: 11,
                              fontWeight: 600,
                              fontFamily: CHART_FONT_FAMILY,
                            }}
                          />
                        ) : null}
                      </AreaChart>
                    </ResponsiveContainer>
                  </motion.div>
                </ChartFrame>
              );
            })()}
          </Card>

          <Card>
            <CardHeader
              title="Safe Withdrawal Rate Sensitivity"
              action={
                <motion.span
                  key={`${mode}-${fire.yearsToFire <= targetAge - currentAge}`}
                  initial={enabled ? { scale: 0.85, opacity: 0 } : false}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={enabled ? SPRINGS.bouncy : INSTANT_TRANSITION}
                  className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-primary/25 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-[var(--ea-primary-text)]"
                >
                  {enabled ? (
                    <motion.span
                      animate={{ scale: [1, 1.35, 1], opacity: [0.9, 0.35, 0.9] }}
                      transition={{
                        duration: MOTION.durations.ambientPulse,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                      className="h-2 w-2 rounded-full bg-accent-emerald"
                    />
                  ) : (
                    <span className="h-2 w-2 rounded-full bg-accent-emerald" />
                  )}
                  <span>
                    {fire.yearsToFire <= targetAge - currentAge
                      ? `On track by age ${currentAge + Math.ceil(fire.yearsToFire)}`
                      : <>Threshold <Money value={fire.fireNumber} currency={currency} compact /></>}
                  </span>
                </motion.span>
              }
            />
            <MotionList className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4" stagger={MOTION.stagger.cards}>
              {fire.swrTable.map((row, idx) => (
                <MotionListItem key={row.swrPct} index={idx} stagger={MOTION.stagger.cards}>
                  <div className="rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/50 p-3.5 text-center h-full">
                    <span className="text-xs font-semibold text-[var(--ea-primary-text)]">{row.swrPct}% SWR</span>
                    <p className="font-heading text-base font-bold tabular-nums mt-1">
                      <Money value={row.fireNumber} currency={currency} compact />
                    </p>
                  </div>
                </MotionListItem>
              ))}
            </MotionList>
          </Card>
        </div>
      </PageSection>
    </PageIntro>
  );
}
