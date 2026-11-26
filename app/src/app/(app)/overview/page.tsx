"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import { SparklesIcon } from "@heroicons/react/24/outline";
import { useApp } from "@/contexts/AppContext";
import { formatCurrency } from "@/lib/currency";
import { getMonthDropdownOptions, toMonthKey } from "@/lib/dateUtils";
import { buildGuestPreviewSummary } from "@/lib/guest-preview";
import type { DashboardSummary } from "@/lib/types";
import { ActivityHeatmap } from "@/components/charts/ActivityHeatmap";
import {
  CashFlowBarComparison,
  CategoryAllocationDonut,
  HealthScoreGauge,
} from "@/components/charts/WealthCharts";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Badge } from "@/components/ui/Badge";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Card, CardHeader } from "@/components/ui/Card";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/ui/StatCard";

export default function OverviewPage() {
  const { user, loadingUser, currency } = useApp();
  const currentMonth = toMonthKey();
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [drillCategory, setDrillCategory] = useState<string | null>(null);

  const monthOptions = useMemo(() => getMonthDropdownOptions(currentMonth, 14, 2), [currentMonth]);

  const { data, isLoading } = useSWR<DashboardSummary>(
    user ? `/api/dashboard?period=this_month&month=${selectedMonth}&currency=${currency}` : null
  );

  if (loadingUser || (user && isLoading && !data)) {
    return <DashboardSkeleton />;
  }

  const summary =
    user && data ? data : buildGuestPreviewSummary(currency, selectedMonth);
  const activeCurrency = summary.currency;

  const totalBudgetLimit = summary.budgets.reduce((s, b) => s + b.limit, 0);
  const totalBudgetSpent = summary.budgets.reduce((s, b) => s + b.spent, 0);
  const budgetHealthScore =
    totalBudgetLimit > 0
      ? Math.max(0, Math.min(100, Math.round((1.15 - totalBudgetSpent / totalBudgetLimit) * 100)))
      : summary.monthlyExpense === 0 && summary.monthlyIncome === 0
      ? 0
      : summary.healthBreakdown.budgetAdherence;

  const cashFlowBars = summary.monthlyTrends.slice(-6).map((m) => ({
    label: m.month,
    income: m.income,
    expense: m.expense,
  }));

  const drillTransactions = drillCategory
    ? summary.periodTransactions.filter((t) => t.category === drillCategory)
    : [];

  return (
    <div className="space-y-6">
      {!user ? (
        <GuestGuard actionLabel="Sign in to inspect your personal executive overview">
          <></>
        </GuestGuard>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
            Executive Overview
          </p>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ea-ink)]">
            Capital Efficiency &amp; Health
          </h1>
          <p className="text-sm text-[var(--ea-ink-secondary)]">
            Real-time aggregate performance, AI insights without contradictions, and spending intensity.
          </p>
        </div>

        <select
          aria-label="Select overview month"
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="h-11 rounded-xl border border-[var(--ea-border)] bg-[var(--ea-surface)] px-3.5 text-sm font-semibold text-[var(--ea-ink)]"
        >
          {monthOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* KPI Row: Total Saved / Cash Flow / Budget Health */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Saved"
          value={summary.netSavings}
          currency={activeCurrency}
          delta={`${summary.savingsRate}% savings rate`}
          deltaTone={summary.netSavings >= 0 ? "emerald" : "rose"}
          hint={`Prev period: ${formatCurrency(summary.previousPeriod.netSavings, activeCurrency)}`}
          sparkline={summary.sparklines.netSavings}
          sparklineTone={summary.netSavings >= 0 ? "emerald" : "rose"}
        />
        <StatCard
          label="Monthly Cash Flow"
          value={summary.monthlyIncome}
          currency={activeCurrency}
          delta={`${summary.deltas.incomePct >= 0 ? "+" : ""}${summary.deltas.incomePct}% inflow`}
          deltaTone={summary.deltas.incomePct >= 0 ? "emerald" : "amber"}
          hint={`Outflows: ${formatCurrency(summary.monthlyExpense, activeCurrency)}`}
          sparkline={summary.sparklines.income}
          sparklineTone="primary"
        />
        <StatCard
          label="Budget Health"
          value={budgetHealthScore}
          suffix=" / 100"
          delta={
            summary.budgets.length
              ? `${summary.budgets.length} guardrails`
              : "No caps configured"
          }
          deltaTone={budgetHealthScore >= 75 ? "emerald" : budgetHealthScore >= 50 ? "amber" : "rose"}
          hint={
            totalBudgetLimit > 0
              ? `${formatCurrency(totalBudgetSpent, activeCurrency)} of ${formatCurrency(totalBudgetLimit, activeCurrency)}`
              : "Set monthly category budgets"
          }
        />
      </div>

      {/* Monthly Cash Flow + Expense Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Monthly Cash Flow"
            subtitle="Rolling 6-month earnings vs expenses"
            action={<Badge tone="emerald">{activeCurrency}</Badge>}
          />
          <div className="mt-4">
            <CashFlowBarComparison data={cashFlowBars} currency={activeCurrency} />
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Expense Distribution"
            subtitle="Click any slice to inspect entries"
          />
          <div className="mt-4">
            <CategoryAllocationDonut
              data={summary.categoryBreakdown}
              currency={activeCurrency}
              onSelectCategory={setDrillCategory}
            />
          </div>
          {summary.categoryBreakdown.length > 0 ? (
            <div className="mt-3 space-y-1.5 text-xs">
              {summary.categoryBreakdown.slice(0, 4).map((c) => (
                <button
                  key={c.category}
                  type="button"
                  onClick={() => setDrillCategory(c.category)}
                  className="flex w-full items-center justify-between rounded-lg px-2 py-1 hover:bg-[var(--ea-surface-hover)] cursor-pointer"
                >
                  <span className="font-medium text-[var(--ea-ink)]">{c.category}</span>
                  <span className="tabular-nums text-[var(--ea-ink-secondary)]">
                    {formatCurrency(c.amount, activeCurrency)} ({c.share}%)
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </Card>
      </div>

      {/* AI Financial Insights + Financial Health Meter */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 flex flex-col justify-between">
          <CardHeader
            title="AI Financial Insights"
            subtitle="Verified directly from period aggregates"
            action={<Badge tone="primary">Live Telemetry</Badge>}
          />
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            {summary.insights.map((ins) => (
              <div
                key={ins.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/50 p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ea-ink-muted)]">
                    {ins.title}
                  </span>
                  <Badge tone={ins.tone}>
                    {ins.tone === "emerald"
                      ? "Healthy"
                      : ins.tone === "rose"
                      ? "Alert"
                      : ins.tone === "amber"
                      ? "Watch"
                      : "Info"}
                  </Badge>
                </div>
                <p className="font-heading text-base font-bold text-[var(--ea-ink)] tabular-nums">
                  {ins.headline}
                </p>
                <p className="text-xs leading-relaxed text-[var(--ea-ink-secondary)]">
                  {ins.detail}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-xs text-[var(--ea-ink)]">
            <SparklesIcon className="h-4 w-4 shrink-0 text-primary" />
            <span>
              <strong>Action Focus:</strong> {summary.contextualTip}
            </span>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Financial Health Meter"
            subtitle="Exact sum of 5 pillars"
          />
          <div className="mt-3">
            <HealthScoreGauge breakdown={summary.healthBreakdown} />
          </div>
        </Card>
      </div>

      {/* Shared Activity Heatmap */}
      <Card>
        <CardHeader
          title="365-Day Cash Flow Heatmap"
          subtitle="Switch independently between Expenses (rose) and Earnings (emerald)"
        />
        <div className="mt-4">
          <ActivityHeatmap
            dailySeries={summary.dailyActivity}
            currency={activeCurrency}
            mode="year"
            defaultSeries="expense"
          />
        </div>
      </Card>

      <BottomSheet
        open={Boolean(drillCategory)}
        onClose={() => setDrillCategory(null)}
        title={drillCategory ? `${drillCategory} Expenses` : undefined}
        subtitle={`${drillTransactions.length} entries in ${selectedMonth}`}
      >
        <div className="space-y-2.5">
          {drillTransactions.map((tx) => (
            <div
              key={tx.id}
              className="flex items-center justify-between rounded-xl border border-[var(--ea-border)] p-3 text-sm"
            >
              <div>
                <p className="font-medium text-[var(--ea-ink)]">{tx.description || tx.category}</p>
                <p className="text-xs text-[var(--ea-ink-muted)]">{tx.date}</p>
              </div>
              <span className="font-semibold tabular-nums">
                {formatCurrency(tx.amount, tx.currency)}
              </span>
            </div>
          ))}
        </div>
      </BottomSheet>
    </div>
  );
}
