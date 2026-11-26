"use client";

import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useReducedMotion } from "framer-motion";
import { useApp } from "@/contexts/AppContext";
import {
  computeNiceAxisDomain,
  computeNiceTicks,
  formatChartCurrencyTick,
} from "@/lib/chart-format";
import { formatCurrency } from "@/lib/currency";
import { calculateFireProjection, type FireMode } from "@/lib/finance-math";
import { MOTION } from "@/lib/motion";
import { ChartFrame, ChartTooltip, useChartTheme } from "@/components/charts/kit";
import { Card, CardHeader } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { StatCard } from "@/components/ui/StatCard";

export default function FirePlannerPage() {
  const { currency } = useApp();
  const reduced = useReducedMotion();
  const theme = useChartTheme();
  const [mode, setMode] = useState<FireMode>("regular");
  const [currentNetWorth, setCurrentNetWorth] = useState(1500000);
  const [monthlySavings, setMonthlySavings] = useState(45000);
  const [annualReturnPct, setAnnualReturnPct] = useState(9);
  const [annualSpending, setAnnualSpending] = useState(720000);
  const [currentAge, setCurrentAge] = useState(29);
  const [targetAge, setTargetAge] = useState(45);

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
          subtitle="100% client-side retirement simulation across Lean, Regular, and Fat FIRE tiers."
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
              onChange={(e) => setAnnualReturnPct(Number(e.target.value))}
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
            <CardHeader title="Compounding Horizon" subtitle="Projected portfolio vs FIRE target line" />
            {(() => {
              const domain = computeNiceAxisDomain(
                fire.series.flatMap((s) => [s.projected, s.fireTarget]),
                { fallbackMax: 1000000 }
              );
              const yTicks = computeNiceTicks(domain, 6);
              return (
                <ChartFrame
                  size="md"
                  height={280}
                  className="mt-4"
                  isEmpty={fire.series.length === 0}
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
                  <div className="h-[280px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={fire.series} margin={{ top: 12, right: 12, left: 4, bottom: 0 }}>
                        <defs>
                          <linearGradient id="eaFireFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={theme.primary} stopOpacity={0.22} />
                            <stop offset="92%" stopColor={theme.primary} stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={theme.gridLine} vertical={false} />
                        <XAxis
                          dataKey="age"
                          tickFormatter={(age) => `Age ${age}`}
                          tick={{ fill: theme.inkMuted, fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                          minTickGap={22}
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
                              label={tipProps.label ? `Age ${tipProps.label}` : ""}
                              payload={tipProps.payload as never}
                              currency={currency}
                            />
                          )}
                        />
                        <ReferenceLine
                          y={fire.fireNumber}
                          stroke={theme.amber}
                          strokeDasharray="6 4"
                          label={{ value: "FIRE Target", fill: theme.amberText, fontSize: 11 }}
                        />
                        <Area
                          type="monotone"
                          dataKey="projected"
                          name="Portfolio"
                          stroke={theme.primary}
                          strokeWidth={2}
                          fill="url(#eaFireFill)"
                          activeDot={{ r: 4, fill: theme.primary, stroke: theme.surface, strokeWidth: 2 }}
                          isAnimationActive={!reduced}
                          animationDuration={MOTION.durationsMs.standard}
                          animationEasing="ease-out"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </ChartFrame>
              );
            })()}
          </Card>

          <Card>
            <CardHeader title="Safe Withdrawal Rate Sensitivity" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
              {fire.swrTable.map((row) => (
                <div
                  key={row.swrPct}
                  className="rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/50 p-3.5 text-center"
                >
                  <span className="text-xs font-semibold text-[var(--ea-primary-text)]">{row.swrPct}% SWR</span>
                  <p className="font-heading text-base font-bold tabular-nums mt-1">
                    {formatCurrency(row.fireNumber, currency, { compact: true })}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </PageSection>
    </PageIntro>
  );
}
