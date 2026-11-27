"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import useSWR from "swr";
import { motion, LayoutGroup } from "framer-motion";
import { useApp } from "@/contexts/AppContext";
import { formatCurrency } from "@/lib/currency";
import { getMonthDropdownOptions, toMonthKey } from "@/lib/dateUtils";
import { buildGuestPreviewSummary } from "@/lib/guest-preview";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import type { DashboardSummary } from "@/lib/types";
import { ChartSyncProvider } from "@/components/charts/kit";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppIcon } from "@/components/ui/Icon";
import { Money } from "@/components/ui/Money";
import { MotionList, MotionListItem } from "@/components/ui/MotionList";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { ChartCardSkeleton, DashboardSkeleton, Skeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/ui/StatCard";
import { SurfaceErrorState } from "@/components/ui/SurfaceState";

const ActivityHeatmap = dynamic(
  () => import("@/components/charts/ActivityHeatmap").then((m) => m.ActivityHeatmap),
  { ssr: false, loading: () => <Skeleton className="h-[180px] w-full rounded-[var(--ea-radius-md)]" /> }
);
const CategoryPolarAreaChart = dynamic(
  () => import("@/components/charts/AdvancedCharts").then((m) => m.CategoryPolarAreaChart),
  { ssr: false, loading: () => <ChartCardSkeleton /> }
);
const CashFlowBarComparison = dynamic(
  () => import("@/components/charts/WealthCharts").then((m) => m.CashFlowBarComparison),
  { ssr: false, loading: () => <ChartCardSkeleton /> }
);
const HealthScoreGauge = dynamic(
  () => import("@/components/charts/WealthCharts").then((m) => m.HealthScoreGauge),
  { ssr: false, loading: () => <Skeleton className="h-[240px] w-full rounded-[var(--ea-radius-md)]" /> }
);
const CashFlowSankeyDiagram = dynamic(
  () => import("@/components/charts/diagrams").then((m) => m.CashFlowSankeyDiagram),
  { ssr: false, loading: () => <ChartCardSkeleton /> }
);
const FinancialHealthRadarDiagram = dynamic(
  () => import("@/components/charts/diagrams").then((m) => m.FinancialHealthRadarDiagram),
  { ssr: false, loading: () => <ChartCardSkeleton /> }
);
const BottomSheet = dynamic(
  () => import("@/components/ui/BottomSheet").then((m) => m.BottomSheet),
  { ssr: false }
);

export default function OverviewPage() {
  const { user, loadingUser, currency, t } = useApp();
  const { enabled } = useMotionSafe();
  const currentMonth = toMonthKey();
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [drillCategory, setDrillCategory] = useState<string | null>(null);

  const monthOptions = useMemo(() => getMonthDropdownOptions(currentMonth, 14, 2), [currentMonth]);

  const { data, isLoading, error, mutate } = useSWR<DashboardSummary>(
    user ? `/api/dashboard?period=this_month&month=${selectedMonth}&currency=${currency}` : null
  );

  if (loadingUser || (user && isLoading && !data && !error)) {
    return <DashboardSkeleton />;
  }

  const summary =
    user && data ? data : buildGuestPreviewSummary(currency, selectedMonth);
  const activeCurrency = summary.currency;

  const isZeroMonth =
    Boolean(user && data) &&
    summary.monthlyIncome === 0 &&
    summary.monthlyExpense === 0 &&
    summary.periodTransactions.length === 0;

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

  const ringRadius = 40;
  const ringCirc = 2 * Math.PI * ringRadius;
  const clampedSavingsRate = Math.max(0, Math.min(100, summary.savingsRate));
  const ringOffset = ringCirc * (1 - clampedSavingsRate / 100);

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

      {error ? (
        <SurfaceErrorState
          message={error instanceof Error ? error.message : "Failed to load executive overview"}
          onRetry={() => void mutate()}
        />
      ) : (
        <ChartSyncProvider>
          <LayoutGroup id="overview-drill">
            {/* Hero Savings-Rate Ring + Net Position Stack */}
          <PageSection stage="kpi" className="grid grid-cols-1 gap-[var(--space-4)] lg:grid-cols-12">
            <Card tier="hero" className="lg:col-span-6 flex flex-wrap items-center justify-between gap-5">
              <div className="flex items-center gap-5 min-w-0">
                <div className="relative h-24 w-24 shrink-0 flex items-center justify-center">
                  <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                    <circle
                      cx="50"
                      cy="50"
                      r={ringRadius}
                      fill="none"
                      stroke="var(--ea-surface)"
                      strokeWidth="8"
                    />
                    <motion.circle
                      cx="50"
                      cy="50"
                      r={ringRadius}
                      fill="none"
                      stroke={summary.netSavings >= 0 ? "var(--color-accent-emerald)" : "var(--color-accent-rose)"}
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={ringCirc}
                      initial={enabled ? { strokeDashoffset: ringCirc } : false}
                      animate={{ strokeDashoffset: ringOffset }}
                      transition={
                        enabled
                          ? { duration: MOTION.durations.draw, ease: MOTION.easings.emphasized }
                          : INSTANT_TRANSITION
                      }
                    />
                  </svg>
                  <div className="absolute text-center">
                    <AnimatedCounter
                      value={summary.savingsRate}
                      suffix="%"
                      className="font-heading text-base font-bold tabular-nums text-[var(--ea-ink)]"
                    />
                    <span className="block ea-eyebrow text-[9px] text-[var(--ea-ink-muted)]">
                      Saved
                    </span>
                  </div>
                </div>

                <div className="min-w-0 space-y-1">
                  <span className="ea-eyebrow text-[var(--ea-primary-text)]">
                    {t("overview.heroNetPosition")}
                  </span>
                  <AnimatedCounter
                    value={summary.netSavings}
                    currency={activeCurrency}
                    className="font-heading text-[length:var(--text-title)] font-bold tracking-tight text-[var(--ea-ink)] block"
                  />
                  <p className="text-[length:var(--text-small)] text-[var(--ea-ink-muted)] tabular-nums">
                    {t("overview.heroSavingsRing")}: {summary.savingsRate}% · Prev:{" "}
                    <Money value={summary.previousPeriod.netSavings} currency={activeCurrency} />
                  </p>
                </div>
              </div>
            </Card>

            <StatCard
              className="lg:col-span-3"
              label="Monthly Cash Flow"
              value={summary.monthlyIncome}
              currency={activeCurrency}
              delta={`${summary.deltas.incomePct >= 0 ? "+" : ""}${summary.deltas.incomePct}% inflow`}
              deltaTone={summary.deltas.incomePct >= 0 ? "emerald" : "amber"}
              iconTone="emerald"
              hint={`Outflows: ${formatCurrency(summary.monthlyExpense, activeCurrency)}`}
              icon={<AppIcon name="trending_up" size={20} />}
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
              iconTone={budgetHealthScore >= 75 ? "emerald" : budgetHealthScore >= 50 ? "amber" : "rose"}
              hint={
                totalBudgetLimit > 0
                  ? `${formatCurrency(totalBudgetSpent, activeCurrency)} of ${formatCurrency(totalBudgetLimit, activeCurrency)}`
                  : "Set monthly category budgets"
              }
              icon={<AppIcon name="pie_chart" size={20} />}
              sparklineTone={budgetHealthScore >= 75 ? "emerald" : "amber"}
            />
          </PageSection>

          {/* Cash-Flow Sankey Routing */}
          <PageSection stage="chart">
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

          {/* 8 / 4 Cash Flow + Expense Distribution */}
          <PageSection stage="section" scrollReveal className="grid grid-cols-1 gap-[var(--space-4)] lg:grid-cols-12">
            <Card tier="standard" className="lg:col-span-8">
              <CardHeader
                title="Monthly Cash Flow"
                subtitle="Rolling 6-month earnings vs expenses"
                action={<Badge tone="emerald">{activeCurrency}</Badge>}
              />
              <div className="mt-4">
                <CashFlowBarComparison data={cashFlowBars} currency={activeCurrency} />
              </div>
            </Card>

            <Card tier="sunken" className="lg:col-span-4">
              <CardHeader
                title="Expense Distribution"
                subtitle="Polar area view — click any wedge or row to inspect entries"
              />
              <div className="mt-4">
                <CategoryPolarAreaChart
                  data={summary.categoryBreakdown}
                  currency={activeCurrency}
                  onSelectCategory={setDrillCategory}
                />
              </div>
              {summary.categoryBreakdown.length > 0 ? (
                <div className="mt-3 pt-3 border-t border-[var(--ea-divider)] space-y-1.5 text-xs">
                  {summary.categoryBreakdown.slice(0, 4).map((c) => {
                    const isDrilling = drillCategory === c.category;
                    return (
                      <motion.button
                        key={c.category}
                        layoutId={enabled && !isDrilling ? `ov-cat-drill-${c.category}` : undefined}
                        type="button"
                        onClick={() => setDrillCategory(c.category)}
                        className="flex w-full items-center justify-between rounded-[var(--radius-control)] px-2 py-1.5 hover:bg-[var(--ea-surface-hover)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer transition-colors"
                      >
                        <span className="font-medium text-[var(--ea-ink)]">{c.category}</span>
                        <span className="tabular-nums text-[var(--ea-ink-secondary)]">
                          <Money value={c.amount} currency={activeCurrency} /> ({c.share}%)
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              ) : null}
            </Card>
          </PageSection>

          {/* Health Meter + 5-Pillar Health Radar */}
          <PageSection stage="section" scrollReveal className="grid grid-cols-1 gap-[var(--space-4)] lg:grid-cols-12">
            <Card tier="standard" className="lg:col-span-6">
              <CardHeader
                title="Financial Health Meter"
                subtitle="Exact sum of 5 pillars"
              />
              <div className="mt-3">
                <HealthScoreGauge breakdown={summary.healthBreakdown} />
              </div>
            </Card>

            <Card tier="sunken" className="lg:col-span-6">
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

          {/* 3-Up Insight Cards Row (or honest zero-data designed state) */}
          <PageSection stage="section" scrollReveal>
            <Card tier="sunken" className="space-y-4">
              <CardHeader
                title="AI Financial Insights"
                subtitle="Verified directly from period aggregates"
                action={<Badge tone="primary">Live Telemetry</Badge>}
              />

              {isZeroMonth ? (
                <EmptyState
                  illustration="chart"
                  title={t("overview.insightsEmptyTitle")}
                  description={t("overview.insightsEmptyDesc")}
                  className="p-6 bg-[var(--ea-surface-2)]/40"
                />
              ) : (
                <>
                  <MotionList className="grid grid-cols-1 gap-4 md:grid-cols-3" stagger={0.055}>
                    {summary.insights.map((ins, idx) => (
                      <MotionListItem key={ins.id} index={idx}>
                        <div className="flex flex-col justify-between rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/50 p-4 space-y-2 h-full">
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
                      </MotionListItem>
                    ))}
                  </MotionList>
                  <div className="flex items-center gap-2.5 rounded-[var(--radius-control)] border border-primary/20 bg-primary/8 px-4 py-3 text-xs text-[var(--ea-ink)]">
                    <motion.span
                      initial={enabled ? { rotate: 15, scale: 0.9, opacity: 0 } : false}
                      whileInView={{ rotate: 0, scale: 1, opacity: 1 }}
                      viewport={{ once: true }}
                      transition={enabled ? SPRINGS.bouncy : INSTANT_TRANSITION}
                      className="inline-flex shrink-0 text-[var(--ea-primary-text)]"
                    >
                      <AppIcon name="auto_awesome" size={20} />
                    </motion.span>
                    <span>
                      <strong>Action Focus:</strong> {summary.contextualTip}
                    </span>
                  </div>
                </>
              )}
            </Card>
          </PageSection>

          {/* Shared Activity Heatmap */}
          <PageSection stage="section" scrollReveal>
            <Card>
              <CardHeader
                title="365-Day Cash Flow Heatmap"
                subtitle="Switch independently between Expenses (rose) and Earnings (emerald)"
              />
              <div className="mt-4 overflow-x-auto pb-1">
                <ActivityHeatmap
                  dailySeries={summary.dailyActivity}
                  currency={activeCurrency}
                  mode="year"
                  defaultSeries="expense"
                />
              </div>
            </Card>
          </PageSection>
          </LayoutGroup>
        </ChartSyncProvider>
      )}

      <BottomSheet
        open={Boolean(drillCategory)}
        onClose={() => setDrillCategory(null)}
        contentLayoutId={drillCategory ? `ov-cat-drill-${drillCategory}` : undefined}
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
                <Money value={tx.amount} currency={tx.currency} />
              </span>
            </div>
          ))}
        </div>
      </BottomSheet>
    </PageIntro>
  );
}
