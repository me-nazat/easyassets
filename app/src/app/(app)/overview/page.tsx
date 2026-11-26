"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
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
import {
  CashFlowSankeyDiagram,
  FinancialHealthRadarDiagram,
} from "@/components/charts/diagrams";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Badge } from "@/components/ui/Badge";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Card, CardHeader } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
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
    <PageIntro>
      {!user ? (
        <GuestGuard actionLabel="Sign in to inspect your personal executive overview">
          <></>
        </GuestGuard>
      ) : null}

      <PageSection stage="header">
        <PageHeader
          eyebrow="Executive Overview"
          title="Capital Efficiency & Health"
          subtitle="Aggregate monthly performance, verified telemetry insights, and spending intensity."
          actions={
            <select
              aria-label="Select overview month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="h-10 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-3.5 text-xs font-semibold text-[var(--ea-ink)] focus:outline-none focus:border-primary focus:shadow-[var(--ea-focus-ring)] cursor-pointer"
            >
              {monthOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          }
        />
      </PageSection>

      {/* Asymmetric 12-Col Hero + Secondary KPI Bento */}
      <PageSection stage="kpi" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <StatCard
          featured
          className="lg:col-span-6"
          label="Total Saved"
          value={summary.netSavings}
          currency={activeCurrency}
          delta={`${summary.savingsRate}% savings rate`}
          deltaTone={summary.netSavings >= 0 ? "emerald" : "rose"}
          hint={`Previous period: ${formatCurrency(summary.previousPeriod.netSavings, activeCurrency)}`}
          icon={<MaterialIcon name="savings" size={20} />}
          sparkline={summary.sparklines.netSavings}
          sparklineTone={summary.netSavings >= 0 ? "emerald" : "rose"}
        />
        <StatCard
          className="lg:col-span-3"
          label="Monthly Cash Flow"
          value={summary.monthlyIncome}
          currency={activeCurrency}
          delta={`${summary.deltas.incomePct >= 0 ? "+" : ""}${summary.deltas.incomePct}% inflow`}
          deltaTone={summary.deltas.incomePct >= 0 ? "emerald" : "amber"}
          hint={`Outflows: ${formatCurrency(summary.monthlyExpense, activeCurrency)}`}
          icon={<MaterialIcon name="trending_up" size={20} />}
          sparkline={summary.sparklines.income}
          sparklineTone="primary"
        />
        <StatCard
          className="lg:col-span-3"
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
          icon={<MaterialIcon name="pie_chart" size={20} />}
          sparklineTone={budgetHealthScore >= 75 ? "emerald" : "amber"}
        />
      </PageSection>

      {/* 8 / 4 Cash Flow + Expense Distribution */}
      <PageSection stage="chart" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader
            title="Monthly Cash Flow"
            subtitle="Rolling 6-month earnings vs expenses"
            action={<Badge tone="emerald">{activeCurrency}</Badge>}
          />
          <div className="mt-4">
            <CashFlowBarComparison data={cashFlowBars} currency={activeCurrency} />
          </div>
        </Card>

        <Card className="lg:col-span-4">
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
            <div className="mt-3 pt-3 border-t border-[var(--ea-divider)] space-y-1.5 text-xs">
              {summary.categoryBreakdown.slice(0, 4).map((c) => (
                <button
                  key={c.category}
                  type="button"
                  onClick={() => setDrillCategory(c.category)}
                  className="flex w-full items-center justify-between rounded-[var(--radius-control)] px-2 py-1.5 hover:bg-[var(--ea-surface-hover)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer transition-colors"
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
      </PageSection>

      {/* Bespoke Cash-Flow Sankey Diagram (3-column Inflows -> Pool -> Category Outflows & Reserve) */}
      <PageSection stage="section" scrollReveal>
        <Card>
          <CardHeader
            title="Cash-Flow Sankey Routing"
            subtitle="Interactive inflow streams routing into period category spend and retained savings"
            action={<Badge tone="primary">Flow Diagram</Badge>}
          />
          <div className="mt-4">
            <CashFlowSankeyDiagram summary={summary} currency={activeCurrency} />
          </div>
        </Card>
      </PageSection>

      {/* Health Meter (Gauge) + 5-Pillar Health Radar */}
      <PageSection stage="section" scrollReveal className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader
            title="Financial Health Meter"
            subtitle="Exact sum of 5 pillars"
          />
          <div className="mt-3">
            <HealthScoreGauge breakdown={summary.healthBreakdown} />
          </div>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader
            title="Financial Health Radar"
            subtitle="Normalized 5-axis balance profile across your financial pillars"
            action={<Badge tone="emerald">{summary.healthScore} / 100</Badge>}
          />
          <div className="mt-3">
            <FinancialHealthRadarDiagram breakdown={summary.healthBreakdown} />
          </div>
        </Card>
      </PageSection>

      {/* AI Financial Insights */}
      <PageSection stage="section" scrollReveal>
        <Card className="flex flex-col justify-between gap-4">
          <CardHeader
            title="AI Financial Insights"
            subtitle="Verified directly from period aggregates"
            action={<Badge tone="primary">Live Telemetry</Badge>}
          />
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {summary.insights.map((ins, idx) => (
              <div
                key={ins.id}
                className={
                  idx === 0
                    ? "md:col-span-2 flex flex-col justify-between rounded-[var(--ea-radius-md)] border border-[var(--ea-border-strong)] bg-[var(--ea-surface-2)]/70 p-4 space-y-2"
                    : "flex flex-col justify-between rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/40 p-4 space-y-2"
                }
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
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
          <div className="flex items-center gap-2.5 rounded-[var(--radius-control)] border border-primary/20 bg-primary/8 px-4 py-3 text-xs text-[var(--ea-ink)]">
            <MaterialIcon name="auto_awesome" size={20} className="text-[var(--ea-primary-text)]" />
            <span>
              <strong>Action Focus:</strong> {summary.contextualTip}
            </span>
          </div>
        </Card>
      </PageSection>

      {/* Shared Activity Heatmap */}
      <PageSection stage="section" scrollReveal>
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
      </PageSection>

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
              className="flex items-center justify-between rounded-[var(--radius-control)] border border-[var(--ea-border)] p-3 text-sm"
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
    </PageIntro>
  );
}
