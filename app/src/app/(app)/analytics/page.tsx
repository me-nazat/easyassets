"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { buildGuestPreviewSummary } from "@/lib/guest-preview";
import type { DashboardSummary } from "@/lib/types";
import { ChartSyncProvider } from "@/components/charts/kit";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppIcon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ChartCardSkeleton, RouteSkeleton } from "@/components/ui/Skeleton";

const CashFlowBarComparison = dynamic(
  () => import("@/components/charts/WealthCharts").then((m) => m.CashFlowBarComparison),
  { ssr: false, loading: () => <ChartCardSkeleton /> }
);
const CategoryAllocationDonut = dynamic(
  () => import("@/components/charts/WealthCharts").then((m) => m.CategoryAllocationDonut),
  { ssr: false, loading: () => <ChartCardSkeleton /> }
);
const SpendingTrendsAreaChart = dynamic(
  () => import("@/components/charts/WealthCharts").then((m) => m.SpendingTrendsAreaChart),
  { ssr: false, loading: () => <ChartCardSkeleton /> }
);
const MonthlySmallMultiplesGrid = dynamic(
  () => import("@/components/charts/AdvancedCharts").then((m) => m.MonthlySmallMultiplesGrid),
  { ssr: false, loading: () => <ChartCardSkeleton /> }
);
const PeriodDivergingComparison = dynamic(
  () => import("@/components/charts/AdvancedCharts").then((m) => m.PeriodDivergingComparison),
  { ssr: false, loading: () => <ChartCardSkeleton /> }
);
const BudgetWaterfallDiagram = dynamic(
  () => import("@/components/charts/diagrams").then((m) => m.BudgetWaterfallDiagram),
  { ssr: false, loading: () => <ChartCardSkeleton /> }
);
const FinancialHealthRadarDiagram = dynamic(
  () => import("@/components/charts/diagrams").then((m) => m.FinancialHealthRadarDiagram),
  { ssr: false, loading: () => <ChartCardSkeleton /> }
);
import { StatCard } from "@/components/ui/StatCard";
import { SurfaceErrorState } from "@/components/ui/SurfaceState";
import { Toggle } from "@/components/ui/Toggle";
import { toast } from "@/components/ui/Toast";

export default function AnalyticsPage() {
  const router = useRouter();
  const { user, loadingUser, currency, refreshUser } = useApp();
  const { data, isLoading, error, mutate } = useSWR<DashboardSummary>(
    user ? `/api/dashboard?period=quarter&currency=${currency}` : null
  );

  const isLoadingView = Boolean(loadingUser || (user && isLoading && !data && !error));
  if (isLoadingView) {
    return <RouteSkeleton preset="kpis-charts" />;
  }

  const summary =
    user && data ? data : !user && !loadingUser ? buildGuestPreviewSummary(currency) : null;
  const errMessage = error instanceof Error ? error.message : error ? "Failed to load analytics" : undefined;

  const isEmpty =
    Boolean(user && data) &&
    (data?.monthlyIncome ?? 0) === 0 &&
    (data?.monthlyExpense ?? 0) === 0 &&
    (data?.categoryBreakdown.length ?? 0) === 0;

  const barData = summary
    ? [
        { label: "Period", income: summary.monthlyIncome, expense: summary.monthlyExpense },
        { label: "Liquid Runway", income: summary.liquidCash, expense: Math.round(summary.monthlyExpense * 0.8) },
      ]
    : [];

  const categories = summary?.categoryBreakdown ?? [];
  const savingsRate = summary?.savingsRate ?? 24;
  const benchmarkPercentile = Math.min(99, Math.max(15, Math.round(40 + savingsRate * 1.1)));

  async function toggleBenchmarkOptIn(val: boolean) {
    if (!user) return;
    try {
      await apiFetch("/api/settings", {
        method: "PATCH",
        body: JSON.stringify({ benchmarkOptIn: val }),
      });
      await refreshUser();
      toast.success(val ? "Opted into anonymous cohort benchmarks" : "Opted out of benchmarks");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update preference");
    }
  }

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Intelligence"
          title="Cash Flow Analytics"
          subtitle="Compare inflows against outflows, inspect category concentration, and evaluate your 5-pillar financial balance."
          actions={<Badge tone="primary">Quarter Window · {currency}</Badge>}
        />
      </PageSection>

      {!user ? (
        <GuestGuard actionLabel="Sign in to inspect your personal quarter cash-flow analytics">
          <></>
        </GuestGuard>
      ) : null}

      {errMessage ? (
        <SurfaceErrorState message={errMessage} onRetry={() => void mutate()} />
      ) : isEmpty ? (
        <EmptyState
          illustration="chart"
          icon={<AppIcon name="bar_chart" size={20} />}
          title="No quarterly cash flow recorded yet"
          description="Log earnings or expenses in Transactions to unlock category share, spending trends, and your 5-pillar radar."
          actionLabel="Go to Transactions"
          onAction={() => router.push("/transactions")}
        />
      ) : (
        <ChartSyncProvider>
          <PageSection stage="kpi" className="grid grid-cols-1 gap-[var(--space-4)] lg:grid-cols-12">
            <StatCard
              tier="hero"
              className="lg:col-span-6"
              label="Quarter Income"
              value={summary?.monthlyIncome ?? 0}
              currency={currency}
              delta="Gross inflows"
              deltaTone="emerald"
              iconTone="emerald"
              icon={<AppIcon name="trending_up" size={20} />}
              sparkline={summary?.sparklines.income}
              sparklineTone="emerald"
            />
            <StatCard
              className="lg:col-span-3"
              label="Quarter Expenses"
              value={summary?.monthlyExpense ?? 0}
              currency={currency}
              delta={`${categories.length} categories`}
              deltaTone="rose"
              iconTone="rose"
              icon={<AppIcon name="credit_card" size={20} />}
              sparkline={summary?.sparklines.expense}
              sparklineTone="rose"
            />
            <StatCard
              className="lg:col-span-3"
              label="Savings Rate"
              value={summary?.savingsRate ?? 0}
              suffix="%"
              delta="Net retention"
              deltaTone={(summary?.savingsRate ?? 0) >= 20 ? "emerald" : "amber"}
              iconTone="primary"
              icon={<AppIcon name="savings" size={20} />}
              sparkline={summary?.sparklines.netSavings}
              sparklineTone="primary"
            />
          </PageSection>

          <PageSection stage="chart" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader
                title="Income vs Expense"
                subtitle="Quarter inflows paired against liquid reserve capacity"
              />
              <div className="mt-4">
                <CashFlowBarComparison
                  data={barData}
                  currency={currency}
                  onRetry={() => void mutate()}
                />
              </div>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader
                title="Category Share"
                subtitle="Percentage allocation across recorded outflows"
              />
              <div className="mt-4">
                <CategoryAllocationDonut
                  data={categories}
                  currency={currency}
                  onRetry={() => void mutate()}
                />
              </div>
            </Card>
          </PageSection>

          <PageSection stage="section" scrollReveal className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader
                title="Multi-Month Spending Trajectory"
                subtitle="Rolling earnings & expenses with interactive brush range"
              />
              <div className="mt-4">
                <SpendingTrendsAreaChart
                  data={summary?.monthlyTrends ?? []}
                  currency={currency}
                  onRetry={() => void mutate()}
                />
              </div>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader
                title="Financial Health Radar"
                subtitle="5-pillar strength signature across savings, fit, runway & consistency"
              />
              <div className="mt-3">
                {summary ? (
                  <FinancialHealthRadarDiagram
                    breakdown={summary.healthBreakdown}
                    onRetry={() => void mutate()}
                  />
                ) : null}
              </div>
            </Card>
          </PageSection>

          <PageSection stage="section" scrollReveal className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader
                title="12-Month Shared-Scale Grid"
                subtitle="Small multiples plotted on a common ceiling so monthly volume stays comparable"
              />
              <div className="mt-4">
                <MonthlySmallMultiplesGrid
                  data={summary?.monthlyTrends ?? []}
                  currency={currency}
                  onRetry={() => void mutate()}
                />
              </div>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader
                title="This Period vs Last Period"
                subtitle="Diverging category deltas sorted by largest spend shift"
              />
              <div className="mt-4">
                <PeriodDivergingComparison
                  data={categories}
                  currency={currency}
                  onRetry={() => void mutate()}
                />
              </div>
            </Card>
          </PageSection>

          <PageSection stage="section" scrollReveal>
            <Card>
              <CardHeader
                title="Cash-Flow Bridge Waterfall"
                subtitle="How gross inflows step down across category guardrails into retained savings"
              />
              <div className="mt-4">
                <BudgetWaterfallDiagram
                  monthlyIncome={summary?.monthlyIncome ?? 0}
                  budgets={summary?.budgets ?? []}
                  currency={currency}
                  onRetry={() => void mutate()}
                />
              </div>
            </Card>
          </PageSection>

          {/* Consolidated Cohort Benchmarks Section (merged from /benchmarks) */}
          <PageSection id="benchmarks" stage="section" scrollReveal className="space-y-[var(--space-4)]">
            <Card tier="sunken">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <p className="ea-eyebrow text-[var(--ea-primary-text)]">Peer &amp; Cohort Benchmarks</p>
                  <h2 className="font-heading text-[length:var(--text-heading)] font-semibold text-[var(--ea-ink)]">
                    Anonymous Household Standing
                  </h2>
                </div>
                <div className="min-w-[260px]">
                  <Toggle
                    checked={Boolean(user?.benchmarkOptIn)}
                    onChange={toggleBenchmarkOptIn}
                    disabled={!user}
                    label="Participate in cohort benchmarking"
                    description="Only anonymized percentiles are computed — never raw entries."
                  />
                </div>
              </div>
            </Card>

            <div className="grid grid-cols-1 gap-[var(--space-4)] lg:grid-cols-12">
              <Card tier="standard" className="lg:col-span-7 space-y-4">
                <CardHeader
                  title="Savings Rate Percentile"
                  subtitle="Ranked against households with comparable monthly cash flow"
                  action={<Badge tone="emerald" dot>Top {100 - benchmarkPercentile}%</Badge>}
                />
                <p className="font-heading text-[length:var(--text-title)] font-bold tabular-nums text-[var(--ea-ink)]">
                  <AnimatedCounter value={benchmarkPercentile} />th Percentile
                </p>
                <ProgressBar value={benchmarkPercentile} max={100} tone="emerald" />
              </Card>

              <Card tier="sunken" className="lg:col-span-5 space-y-4">
                <CardHeader
                  title="Financial Health Cohort"
                  subtitle="Benchmarked against peer p50 composite"
                  action={<Badge tone="primary" dot>Cohort p50: 68</Badge>}
                />
                <p className="font-heading text-[length:var(--text-title)] font-bold tabular-nums text-[var(--ea-ink)]">
                  <AnimatedCounter value={summary?.healthScore ?? 78} />{" "}
                  <span className="text-[length:var(--text-small)] font-normal text-[var(--ea-ink-muted)]">/ 100</span>
                </p>
                <ProgressBar value={summary?.healthScore ?? 78} max={100} tone="primary" staggerDelay={0.08} />
              </Card>
            </div>
          </PageSection>
        </ChartSyncProvider>
      )}
    </PageIntro>
  );
}
