"use client";

import { useState, type ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Brush,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip as ChartJsTooltip,
} from "chart.js";
import { Doughnut } from "react-chartjs-2";
import { ChartBarIcon } from "@heroicons/react/24/outline";
import { motion, useReducedMotion } from "framer-motion";
import {
  computeNiceAxisDomain,
  formatChartCurrencyTick,
} from "@/lib/chart-format";
import { formatCurrency } from "@/lib/currency";
import { CHART_SERIES_VARS, readCssToken } from "@/lib/design-tokens";
import type { HealthScoreBreakdown } from "@/lib/finance-math";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/Skeleton";

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, ChartJsTooltip, Legend);

const CHART_PALETTE = CHART_SERIES_VARS;

function ChartEmptyState({
  title,
  hint,
  action,
}: {
  title: string;
  hint: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--ea-border-strong)] bg-[var(--ea-surface-2)]/30 px-6 text-center">
      <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <ChartBarIcon className="h-5 w-5" />
      </div>
      <p className="text-sm font-semibold text-[var(--ea-ink)]">{title}</p>
      <p className="mt-1 max-w-xs text-xs text-[var(--ea-ink-muted)]">{hint}</p>
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

export function ChartErrorState({
  message = "Unable to load chart metrics.",
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex h-[220px] flex-col items-center justify-center rounded-2xl border border-accent-rose/30 bg-accent-rose/5 px-6 text-center">
      <p className="text-sm font-semibold text-[var(--ea-ink)]">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-hover cursor-pointer"
        >
          Retry
        </button>
      ) : null}
    </div>
  );
}

const TOOLTIP_STYLE = {
  backgroundColor: "var(--ea-surface)",
  borderColor: "var(--ea-border-strong)",
  borderRadius: "12px",
  fontSize: "12px",
  color: "var(--ea-ink)",
  boxShadow: "var(--ea-card-shadow)",
};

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
  if (loading) return <Skeleton className="h-[260px] w-full rounded-2xl" />;
  if (error) return <ChartErrorState message={error} onRetry={onRetry} />;

  const numericValues = data.flatMap((d) => [d.actual, d.projected]);
  const hasAnyValues = numericValues.some((v) => typeof v === "number" && v !== 0);
  if (data.length === 0 || !hasAnyValues) {
    return (
      <ChartEmptyState
        title="No net worth history yet"
        hint="Add accounts or asset valuations to chart your historical position and 6-month trajectory."
      />
    );
  }

  const domain = computeNiceAxisDomain(numericValues, { allowNegative: true, fallbackMax: 100000 });

  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id="eaActualFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.32} />
              <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="eaProjFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-accent-emerald)" stopOpacity={0.22} />
              <stop offset="95%" stopColor="var(--color-accent-emerald)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--ea-grid-line)" vertical={false} />
          <XAxis
            dataKey="month"
            tick={{ fill: "var(--ea-ink-muted)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={domain}
            tickFormatter={(v: number) => formatChartCurrencyTick(v, currency)}
            tick={{ fill: "var(--ea-ink-muted)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={68}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value, name) => [
              formatCurrency(Number(value ?? 0), currency),
              String(name ?? "Net Worth"),
            ]}
          />
          <Area
            type="monotone"
            dataKey="actual"
            name="Actual Net Worth"
            stroke="var(--color-primary)"
            strokeWidth={2.5}
            fill="url(#eaActualFill)"
            connectNulls={false}
            animationDuration={550}
          />
          <Area
            type="monotone"
            dataKey="projected"
            name="6M Projection"
            stroke="var(--color-accent-emerald)"
            strokeWidth={2.5}
            strokeDasharray="6 4"
            fill="url(#eaProjFill)"
            connectNulls
            animationDuration={650}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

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
  const [showIncome, setShowIncome] = useState(true);
  const [showExpense, setShowExpense] = useState(true);

  if (loading) return <Skeleton className="h-[280px] w-full rounded-2xl" />;
  if (error) return <ChartErrorState message={error} onRetry={onRetry} />;

  const activeVals = data.flatMap((d) => [
    showIncome ? d.income : 0,
    showExpense ? d.expense : 0,
  ]);
  const hasData = data.some((d) => d.income > 0 || d.expense > 0);
  if (data.length === 0 || !hasData) {
    return (
      <ChartEmptyState
        title="No cash flow trends recorded"
        hint="Log income and expenses across the month to unlock trend lines and period brushing."
      />
    );
  }

  const domain = computeNiceAxisDomain(activeVals, { fallbackMax: 50000 });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setShowIncome((v) => (v && !showExpense ? true : !v))}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer transition-opacity",
            showIncome
              ? "border-accent-emerald/40 bg-accent-emerald/15 text-accent-emerald"
              : "border-[var(--ea-border)] bg-[var(--ea-surface-2)] text-[var(--ea-ink-muted)] opacity-60"
          )}
        >
          <span className="h-2 w-2 rounded-full bg-accent-emerald" />
          Earnings
        </button>
        <button
          type="button"
          onClick={() => setShowExpense((v) => (v && !showIncome ? true : !v))}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer transition-opacity",
            showExpense
              ? "border-accent-rose/40 bg-accent-rose/15 text-accent-rose"
              : "border-[var(--ea-border)] bg-[var(--ea-surface-2)] text-[var(--ea-ink-muted)] opacity-60"
          )}
        >
          <span className="h-2 w-2 rounded-full bg-accent-rose" />
          Expenses
        </button>
      </div>

      <div className="h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
            <defs>
              <linearGradient id="eaTrendIncome" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-accent-emerald)" stopOpacity={0.28} />
                <stop offset="95%" stopColor="var(--color-accent-emerald)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="eaTrendExpense" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-accent-rose)" stopOpacity={0.25} />
                <stop offset="95%" stopColor="var(--color-accent-rose)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--ea-grid-line)" vertical={false} />
            <XAxis
              dataKey="month"
              tick={{ fill: "var(--ea-ink-muted)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              domain={domain}
              tickFormatter={(v: number) => formatChartCurrencyTick(v, currency)}
              tick={{ fill: "var(--ea-ink-muted)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={68}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              formatter={(value, name) => [
                formatCurrency(Number(value ?? 0), currency),
                String(name ?? ""),
              ]}
            />
            {showIncome ? (
              <Area
                type="monotone"
                dataKey="income"
                name="Earnings"
                stroke="var(--color-accent-emerald)"
                strokeWidth={2.2}
                fill="url(#eaTrendIncome)"
                animationDuration={500}
              />
            ) : null}
            {showExpense ? (
              <Area
                type="monotone"
                dataKey="expense"
                name="Expenses"
                stroke="var(--color-accent-rose)"
                strokeWidth={2.2}
                fill="url(#eaTrendExpense)"
                animationDuration={550}
              />
            ) : null}
            <Brush
              dataKey="month"
              height={22}
              stroke="var(--color-primary)"
              fill="var(--ea-surface-2)"
              travellerWidth={8}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function CategoryAllocationDonut({
  data,
  currency,
  onSelectCategory,
  loading = false,
}: {
  data: Array<{ category: string; amount: number; share: number }>;
  currency: string;
  onSelectCategory?: (category: string) => void;
  loading?: boolean;
}) {
  if (loading) return <Skeleton className="h-[220px] w-full rounded-2xl" />;
  const total = data.reduce((s, d) => s + d.amount, 0);
  if (data.length === 0 || total <= 0) {
    return (
      <ChartEmptyState
        title="No expenses categorized"
        hint="Log period expenses to view category share and click-to-inspect drill-downs."
      />
    );
  }

  return (
    <div className="relative h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="amount"
            nameKey="category"
            innerRadius={58}
            outerRadius={86}
            paddingAngle={3}
            animationDuration={550}
            onClick={(_entry, index) => {
              const chosen = data[index];
              if (chosen) {
                onSelectCategory?.(chosen.category);
              }
            }}
          >
            {data.map((entry, idx) => (
              <Cell
                key={entry.category}
                fill={CHART_PALETTE[idx % CHART_PALETTE.length]}
                className="cursor-pointer"
              />
            ))}
          </Pie>
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value, name) => [
              formatCurrency(Number(value ?? 0), currency),
              String(name ?? "Category"),
            ]}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ea-ink-muted)]">
          Total
        </span>
        <span className="font-heading text-sm font-bold tabular-nums text-[var(--ea-ink)]">
          {formatCurrency(total, currency, { compact: true })}
        </span>
      </div>
    </div>
  );
}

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
  if (loading) return <Skeleton className="h-[240px] w-full rounded-2xl" />;
  if (error) return <ChartErrorState message={error} onRetry={onRetry} />;

  const hasData = data.some((d) => d.income > 0 || d.expense > 0);
  if (data.length === 0 || !hasData) {
    return (
      <ChartEmptyState
        title="No cash flow activity"
        hint="Record earnings or expenses in this window to populate the inflow vs outflow bars."
      />
    );
  }

  const domain = computeNiceAxisDomain(
    data.flatMap((d) => [d.income, d.expense]),
    { fallbackMax: 25000 }
  );

  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--ea-grid-line)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: "var(--ea-ink-muted)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={domain}
            tickFormatter={(v: number) => formatChartCurrencyTick(v, currency)}
            tick={{ fill: "var(--ea-ink-muted)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={68}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value, name) => [
              formatCurrency(Number(value ?? 0), currency),
              String(name ?? ""),
            ]}
          />
          <Bar
            dataKey="income"
            name="Income"
            fill="var(--color-accent-emerald)"
            radius={[6, 6, 0, 0]}
            animationDuration={480}
          />
          <Bar
            dataKey="expense"
            name="Expense"
            fill="var(--color-primary)"
            radius={[6, 6, 0, 0]}
            animationDuration={520}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/**
 * Animated Health Score Gauge whose 5 sub-score rows always sum verbatim to the displayed total score.
 */
export function HealthScoreGauge({
  breakdown,
}: {
  breakdown: HealthScoreBreakdown;
}) {
  const reduced = useReducedMotion();
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.max(0, Math.min(100, breakdown.score)) / 100);

  const toneColor =
    breakdown.score >= 75
      ? "var(--color-accent-emerald)"
      : breakdown.score >= 45
      ? "var(--color-accent-amber)"
      : "var(--color-accent-rose)";

  const rows = [
    { label: "Savings Rate", pts: breakdown.savingsPoints, max: 30, meta: `${breakdown.savingsRate}%` },
    { label: "Budget Fit", pts: breakdown.budgetPoints, max: 25, meta: `${breakdown.budgetAdherence}%` },
    { label: "Emergency Runway", pts: breakdown.emergencyPoints, max: 20, meta: `${breakdown.emergencyMonths} mo` },
    { label: "Net Worth Trend", pts: breakdown.netWorthPoints, max: 15, meta: `${breakdown.netWorthMomentum >= 0 ? "+" : ""}${breakdown.netWorthMomentum}%` },
    { label: "Consistency", pts: breakdown.consistencyPoints, max: 10, meta: `${breakdown.consistency}%` },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-center">
        <div className="relative flex h-32 w-32 items-center justify-center">
          <svg className="h-32 w-32 -rotate-90" viewBox="0 0 112 112" aria-hidden="true">
            <circle
              cx="56"
              cy="56"
              r={radius}
              fill="none"
              stroke="var(--ea-surface-2)"
              strokeWidth="10"
            />
            <motion.circle
              cx="56"
              cy="56"
              r={radius}
              fill="none"
              stroke={toneColor}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={reduced ? false : { strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: offset }}
              transition={reduced ? { duration: 0 } : { duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            />
          </svg>
          <div className="absolute text-center">
            <span className="font-heading text-3xl font-bold tabular-nums text-[var(--ea-ink)]">
              {breakdown.score}
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--ea-ink-muted)]">
              / 100
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between rounded-xl bg-[var(--ea-surface-2)]/70 px-3 py-1.5 text-xs"
          >
            <div className="flex items-center gap-2">
              <span className="font-medium text-[var(--ea-ink)]">{row.label}</span>
              <span className="text-[11px] text-[var(--ea-ink-muted)] tabular-nums">({row.meta})</span>
            </div>
            <span className="font-bold tabular-nums text-[var(--ea-ink)]">
              {row.pts} <span className="font-normal text-[var(--ea-ink-muted)]">/ {row.max}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TourExpenseDoughnutChartJs({
  items,
  currency = "BDT",
}: {
  items: Array<{ label: string; value: number }>;
  currency?: string;
}) {
  const total = items.reduce((s, i) => s + i.value, 0);
  if (items.length === 0 || total <= 0) {
    return (
      <ChartEmptyState
        title="No trip expenses yet"
        hint="Log shared tour spendings to see category distribution."
      />
    );
  }

  const resolvedPalette = [
    readCssToken("--color-primary"),
    readCssToken("--color-accent-emerald"),
    readCssToken("--color-accent-amber"),
    readCssToken("--ea-chart-sky"),
    readCssToken("--ea-chart-violet"),
    readCssToken("--color-accent-rose"),
  ];
  const labelMuted = readCssToken("--color-text-muted");

  return (
    <div className="h-[220px] w-full flex items-center justify-center">
      <Doughnut
        data={{
          labels: items.map((i) => i.label),
          datasets: [
            {
              data: items.map((i) => i.value),
              backgroundColor: resolvedPalette,
              borderWidth: 0,
            },
          ],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          cutout: "66%",
          plugins: {
            tooltip: {
              callbacks: {
                label: (ctx) =>
                  `${ctx.label}: ${formatCurrency(Number(ctx.parsed ?? 0), currency)}`,
              },
            },
            legend: {
              position: "bottom",
              labels: { color: labelMuted, boxWidth: 10, font: { size: 11 } },
            },
          },
        }}
      />
    </div>
  );
}
