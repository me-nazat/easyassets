"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import useSWR from "swr";
import { motion, LayoutGroup } from "framer-motion";
import { useApp } from "@/contexts/AppContext";
import { formatChartTimeSeriesLabels, prepareCategoryDonutSeries } from "@/lib/chart-format";
import { formatCurrency } from "@/lib/currency";
import { getMonthDropdownOptions, toMonthKey } from "@/lib/dateUtils";
import { getCategoryColorVar } from "@/lib/design-tokens";
import { deltaSemantics } from "@/lib/finance-math";
import { buildGuestPreviewSummary } from "@/lib/guest-preview";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import type { DashboardSummary } from "@/lib/types";
import { Sparkline } from "@/components/charts/Sparkline";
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
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ChartCardSkeleton, DashboardSkeleton, Skeleton } from "@/components/ui/Skeleton";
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

  const overviewCategorySeries = prepareCategoryDonutSeries(summary.categoryBreakdown, 5);
  const topFiveCategories = new Set(
    overviewCategorySeries.filter((c) => c.category !== "Other").map((c) => c.category)
  );
  const drillTransactions = drillCategory
    ? drillCategory === "Other"
      ? summary.periodTransactions.filter((t) => !topFiveCategories.has(t.category))
      : summary.periodTransactions.filter((t) => t.category === drillCategory)
    : [];

  const ringRadius = 40;
  const ringCirc = 2 * Math.PI * ringRadius;
  const clampedSavingsRate = Math.max(0, Math.min(100, summary.savingsRate));
  const ringOffset = ringCirc * (1 - clampedSavingsRate / 100);
  const inflowSem = deltaSemantics("income", summary.deltas.incomePct);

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
          subtitle="Analyze cash flow, savings velocity, and category allocation in one view."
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
            {/* ONE Unified 12-Col Hero Band: Savings Rate Ring + Reconciled Balances + Merged Flow/Budget */}
            <PageSection stage="kpi">
              <Card tier="hero" className="grid grid-cols-1 gap-[var(--space-6)] lg:grid-cols-12 items-center">
                {/* Left (5 cols): Savings Rate Ring + Reconciled Liquid vs Net Worth */}
                <div className="lg:col-span-5 flex flex-wrap sm:flex-nowrap items-center gap-5 min-w-0">
                  <div className="relative h-28 w-28 shrink-0 flex items-center justify-center">
                    <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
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
                        className="font-heading text-lg font-bold tabular-nums text-[var(--ea-ink)]"
                      />
                      <span className="block ea-eyebrow text-[var(--ea-ink-muted)]">
                        Saved
                      </span>
                    </div>
                  </div>

                  <div className="min-w-0 flex-1 space-y-2">
                    <span
                      title={t("overview.heroNetPositionExplain")}
                      className="ea-eyebrow text-[var(--ea-primary-text)] cursor-help block"
                    >
                      {t("overview.heroNetPosition")}
                    </span>
                    <AnimatedCounter
                      value={summary.liquidCash}
                      currency={activeCurrency}
                      className="font-heading text-[length:calc(var(--text-title)*1.12)] leading-[1.1] font-bold tracking-[-0.025em] text-[var(--ea-ink)] block"
                    />
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--ea-ink-secondary)] tabular-nums">
                      <span>
                        Net Worth:{" "}
                        <Link href="/networth" className="font-semibold text-[var(--ea-ink)] hover:text-[var(--ea-primary-text)] hover:underline">
                          <Money value={summary.netWorth} currency={activeCurrency} compact />
                        </Link>
                      </span>
                      <span className="text-[var(--ea-border-strong)]">·</span>
                      <span>
                        Period Surplus: <Money value={summary.netSavings} currency={activeCurrency} compact showSign />
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--ea-ink-muted)] leading-snug">
                      Liquid bank/wallet cash shown above; total net worth includes assets minus debt.
                    </p>
                  </div>
                </div>

                {/* Middle (4 cols): Merged Cash Flow + Budget Health Sub-Panel (no dead lower voids) */}
                <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                  <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-sunken)] p-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <span className="ea-eyebrow text-[var(--ea-ink-muted)] block">
                        Monthly Cash Flow
                      </span>
                      <p className="font-heading text-base font-bold tabular-nums text-[var(--ea-ink)]">
                        <Money value={summary.monthlyIncome} currency={activeCurrency} compact />{" "}
                        <span className="text-xs font-medium text-[var(--ea-ink-muted)]">in</span>
                      </p>
                      <p className="text-[11px] text-[var(--ea-ink-secondary)] tabular-nums">
                        Outflows: <Money value={summary.monthlyExpense} currency={activeCurrency} compact />
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <Badge tone={inflowSem.tone}>{inflowSem.formattedPct}</Badge>
                      <Sparkline
                        values={summary.sparklines.income}
                        labels={formatChartTimeSeriesLabels(
                          summary.monthlyTrends.slice(-summary.sparklines.income.length).map((m) => m.month),
                          "month"
                        )}
                        tone="emerald"
                        width={68}
                        height={20}
                        animate={enabled}
                        currency={activeCurrency}
                      />
                    </div>
                  </div>

                  <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-sunken)] p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="ea-eyebrow text-[var(--ea-ink-muted)]">
                        Budget Health
                      </span>
                      <Badge
                        tone={
                          summary.budgets.length === 0
                            ? "neutral"
                            : budgetHealthScore >= 75
                              ? "emerald"
                              : budgetHealthScore >= 50
                                ? "amber"
                                : "rose"
                        }
                      >
                        {budgetHealthScore} / 100
                      </Badge>
                    </div>
                    <ProgressBar
                      value={totalBudgetLimit > 0 ? Math.min(100, Math.round((totalBudgetSpent / totalBudgetLimit) * 100)) : 0}
                      max={100}
                      tone={budgetHealthScore >= 75 ? "emerald" : budgetHealthScore >= 50 ? "amber" : "rose"}
                    />
                    <p className="text-[11px] text-[var(--ea-ink-secondary)] tabular-nums">
                      {totalBudgetLimit > 0
                        ? `${formatCurrency(totalBudgetSpent, activeCurrency)} of ${formatCurrency(totalBudgetLimit, activeCurrency)} (${summary.budgets.length} guardrails)`
                        : "Configure category guardrails under Budget"}
                    </p>
                  </div>
                </div>

                {/* Right (3 cols): Health Score & Action Callout */}
                <div className="lg:col-span-3 rounded-[var(--ea-radius-md)] border border-primary/20 bg-primary/6 p-4 space-y-2.5 self-stretch flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <span className="ea-eyebrow text-[var(--ea-primary-text)]">
                      Health Callout
                    </span>
                    <Badge tone={summary.healthScore >= 75 ? "emerald" : summary.healthScore >= 50 ? "amber" : "rose"}>
                      {summary.healthScore} pts
                    </Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--ea-ink)]">
                    {summary.contextualTip}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs font-semibold">
                    <Link href="/budget" className="text-[var(--ea-primary-text)] hover:underline whitespace-nowrap">
                      Tune budgets →
                    </Link>
                    <Link href="/forecast" className="text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] hover:underline whitespace-nowrap">
                      Simulate 12M
                    </Link>
                  </div>
                </div>
              </Card>
            </PageSection>

            {/* 8 / 4 Cash-Flow Sankey Routing + Expense Distribution */}
            <PageSection stage="chart" className="grid grid-cols-1 gap-[var(--space-4)] lg:grid-cols-12">
              <Card className="lg:col-span-8">
                <CardHeader
                  title="Cash-Flow Sankey Routing"
                  subtitle="Interactive inflow streams routing into period category spend and retained savings"
                  action={<Badge tone="primary">Flow Diagram</Badge>}
                />
                <div className="mt-4">
                  <CashFlowSankeyDiagram summary={summary} currency={activeCurrency} />
                </div>
              </Card>

              <Card tier="sunken" className="lg:col-span-4 flex flex-col justify-between">
                <div>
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
                </div>
                {overviewCategorySeries.length > 0 ? (
                  <div className="mt-3 pt-3 border-t border-[var(--ea-divider)] space-y-1.5 text-xs" data-donut-legend="synced">
                    {overviewCategorySeries.map((c) => {
                      const isDrilling = drillCategory === c.category;
                      const swatchColor =
                        c.category === "Other" ? "var(--ea-ink-muted)" : getCategoryColorVar(c.category);
                      return (
                        <motion.button
                          key={c.category}
                          layoutId={enabled && !isDrilling ? `ov-cat-drill-${c.category}` : undefined}
                          type="button"
                          whileHover={enabled ? { x: 2, transition: SPRINGS.snappy } : undefined}
                          whileTap={enabled ? { scale: 0.985, transition: SPRINGS.snappy } : undefined}
                          onClick={() => setDrillCategory(c.category)}
                          className="ea-focus-outline flex w-full items-center justify-between gap-2 rounded-[var(--radius-control)] px-2 py-1.5 hover:bg-[var(--ea-surface-hover)] cursor-pointer transition-colors duration-[var(--duration-hover)]"
                        >
                          <span className="inline-flex items-center gap-2 min-w-0 font-medium text-[var(--ea-ink)]">
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: swatchColor }}
                              aria-hidden="true"
                            />
                            <span className="truncate">{c.category}</span>
                          </span>
                          <span className="shrink-0 tabular-nums text-[var(--ea-ink-secondary)]">
                            <Money value={c.amount} currency={activeCurrency} compact /> ({c.share}%)
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>
                ) : null}
              </Card>
            </PageSection>

            {/* 6 / 6 Financial Health Radar + Asymmetric AI Insights */}
            <PageSection stage="section" scrollReveal className="grid grid-cols-1 gap-[var(--space-4)] lg:grid-cols-12">
              <Card tier="standard" className="lg:col-span-6 space-y-4">
                <CardHeader
                  title="Financial Health Radar"
                  subtitle="Normalized 5-axis balance profile paired with composite pillar score"
                  action={<Badge tone="emerald">{summary.healthScore} / 100</Badge>}
                />
                <div className="mt-2">
                  <FinancialHealthRadarDiagram breakdown={summary.healthBreakdown} />
                </div>
                <div className="pt-3 border-t border-[var(--ea-divider)]">
                  <HealthScoreGauge breakdown={summary.healthBreakdown} />
                </div>
              </Card>

              <Card tier="sunken" className="lg:col-span-6 flex flex-col justify-between gap-4">
                <div className="space-y-4">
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
                    <MotionList className="space-y-3" stagger={MOTION.stagger.cards}>
                      {summary.insights.map((ins, idx) => (
                        <MotionListItem key={ins.id} index={idx}>
                          <div
                            className={
                              idx === 0
                                ? "rounded-[var(--ea-radius-md)] border border-primary/25 bg-[var(--ea-surface)] p-4 space-y-2"
                                : "rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/45 p-3.5 space-y-1.5"
                            }
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="ea-eyebrow text-[var(--ea-ink-muted)]">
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
                  )}
                </div>

                {!isZeroMonth ? (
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
                ) : null}
              </Card>
            </PageSection>

            {/* 5 / 7 Rolling Cash Flow Bar + 365-Day Heatmap */}
            <PageSection stage="section" scrollReveal className="grid grid-cols-1 gap-[var(--space-4)] lg:grid-cols-12">
              <Card tier="standard" className="lg:col-span-5">
                <CardHeader
                  title="Monthly Cash Flow"
                  subtitle="Rolling 6-month earnings vs expenses"
                  action={<Badge tone="emerald">{activeCurrency}</Badge>}
                />
                <div className="mt-4">
                  <CashFlowBarComparison data={cashFlowBars} currency={activeCurrency} />
                </div>
              </Card>

              <Card className="lg:col-span-7">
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
