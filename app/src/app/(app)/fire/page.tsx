"use client";

import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useApp } from "@/contexts/AppContext";
import { computeNiceAxisDomain, formatChartCurrencyTick } from "@/lib/chart-format";
import { formatCurrency } from "@/lib/currency";
import { calculateFireProjection, type FireMode } from "@/lib/finance-math";
import { Card, CardHeader } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { StatCard } from "@/components/ui/StatCard";

export default function FirePlannerPage() {
  const { currency } = useApp();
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ea-ink)]">
            FIRE Independence Planner
          </h1>
          <p className="text-sm text-[var(--ea-ink-secondary)]">
            100% client-side retirement simulation across Lean, Regular, and Fat FIRE tiers.
          </p>
        </div>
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
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Target FIRE Number" value={fire.fireNumber} currency={currency} />
        <StatCard label="Years to FIRE" value={fire.yearsToFire} suffix=" yrs" />
        <StatCard
          label={`Required Monthly Savings (Age ${targetAge})`}
          value={fire.requiredMonthlySavings}
          currency={currency}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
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
              <span>Expected Annual Return</span>
              <span className="font-bold tabular-nums">{annualReturnPct}%</span>
            </div>
            <input
              type="range"
              min={3}
              max={15}
              step={0.5}
              value={annualReturnPct}
              onChange={(e) => setAnnualReturnPct(Number(e.target.value))}
              className="w-full accent-primary"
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

        <div className="lg:col-span-8 space-y-6">
          <Card>
            <CardHeader title="Compounding Horizon" subtitle="Projected portfolio vs FIRE target line" />
            <div className="h-[280px] w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={fire.series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--ea-grid-line)" vertical={false} />
                  <XAxis dataKey="age" tick={{ fill: "var(--ea-ink-muted)", fontSize: 11 }} />
                  <YAxis
                    domain={computeNiceAxisDomain(
                      fire.series.flatMap((s) => [s.projected, s.fireTarget]),
                      { fallbackMax: 1000000 }
                    )}
                    tickFormatter={(v: number) => formatChartCurrencyTick(v, currency)}
                    tick={{ fill: "var(--ea-ink-muted)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={68}
                  />
                  <Tooltip formatter={(v) => formatCurrency(Number(v ?? 0), currency)} />
                  <ReferenceLine
                    y={fire.fireNumber}
                    stroke="var(--color-accent-amber)"
                    strokeDasharray="6 4"
                    label={{ value: "FIRE Target", fill: "var(--color-accent-amber)", fontSize: 11 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="projected"
                    name="Portfolio"
                    stroke="var(--color-primary)"
                    strokeWidth={2.5}
                    fill="var(--color-primary)"
                    fillOpacity={0.2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <CardHeader title="Safe Withdrawal Rate Sensitivity" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
              {fire.swrTable.map((row) => (
                <div
                  key={row.swrPct}
                  className="rounded-xl border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/50 p-3 text-center"
                >
                  <span className="text-xs font-semibold text-primary">{row.swrPct}% SWR</span>
                  <p className="font-heading text-base font-bold tabular-nums mt-1">
                    {formatCurrency(row.fireNumber, currency, { compact: true })}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
