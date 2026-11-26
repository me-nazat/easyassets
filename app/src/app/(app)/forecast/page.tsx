"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useApp } from "@/contexts/AppContext";
import { computeNiceAxisDomain, formatChartCurrencyTick } from "@/lib/chart-format";
import { formatCurrency } from "@/lib/currency";
import { simulateWhatIfYear } from "@/lib/finance-math";
import type { DashboardSummary } from "@/lib/types";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";

export default function ForecastPage() {
  const { user, currency } = useApp();
  const { data } = useSWR<DashboardSummary>(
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ea-ink)]">
            What-If Financial Simulator
          </h1>
          <p className="text-sm text-[var(--ea-ink-secondary)]">
            Zero-latency client-side scenario modeling across 12 months.
          </p>
        </div>
        <Badge tone="primary">Client-Side Engine</Badge>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Current Monthly Surplus" value={sim.baseSurplus} currency={currency} />
        <StatCard
          label="Simulated Surplus"
          value={sim.simulatedSurplus}
          currency={currency}
          deltaTone={sim.simulatedSurplus >= sim.baseSurplus ? "emerald" : "rose"}
        />
        <StatCard
          label="12-Month Net Worth Delta"
          value={sim.projected12MDelta}
          currency={currency}
          deltaTone={sim.projected12MDelta >= 0 ? "emerald" : "rose"}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 space-y-4">
          <CardHeader title="Scenario Levers" subtitle="Adjust habits and income in real time" />
          <div className="space-y-4">
            {sliders.map((s) => (
              <div key={s.label} className="space-y-1">
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-[var(--ea-ink-secondary)]">{s.label}</span>
                  <span className="font-bold tabular-nums text-[var(--ea-ink)]">
                    {s.suffix ? `${s.value}${s.suffix}` : formatCurrency(s.value, currency)}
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
            title="12-Month Trajectory Comparison"
            subtitle="Baseline path vs simulated cash-flow strategy"
          />
          <div className="h-[340px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sim.months} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--ea-grid-line)" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: "var(--ea-ink-muted)", fontSize: 11 }} />
                <YAxis
                  domain={computeNiceAxisDomain(
                    sim.months.flatMap((m) => [m.baseline, m.simulated]),
                    { allowNegative: true, fallbackMax: 100000 }
                  )}
                  tickFormatter={(v: number) => formatChartCurrencyTick(v, currency)}
                  tick={{ fill: "var(--ea-ink-muted)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={68}
                />
                <Tooltip formatter={(v) => formatCurrency(Number(v ?? 0), currency)} />
                <Area
                  type="monotone"
                  dataKey="baseline"
                  name="Current Trajectory"
                  stroke="var(--color-text-muted)"
                  fill="var(--color-text-muted)"
                  fillOpacity={0.12}
                />
                <Area
                  type="monotone"
                  dataKey="simulated"
                  name="Simulated Path"
                  stroke="var(--color-accent-emerald)"
                  strokeWidth={2.5}
                  fill="var(--color-accent-emerald)"
                  fillOpacity={0.22}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}
