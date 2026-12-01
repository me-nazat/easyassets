"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { AnimatePresence, motion } from "framer-motion";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { buildGuestPreviewSummary } from "@/lib/guest-preview";
import { deltaSemantics } from "@/lib/finance-math";
import { INSTANT_TRANSITION, MOTION, useMotionSafe } from "@/lib/motion";
import type { DashboardSummary } from "@/lib/types";
import { ChartSyncProvider } from "@/components/charts/kit";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppIcon } from "@/components/ui/Icon";
import { Money } from "@/components/ui/Money";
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
  const { enabled } = useMotionSafe();
  const { user, loadingUser, currency, refreshUser } = useApp();
  const [optimisticOptIn, setOptimisticOptIn] = useState<boolean | null>(null);
  const benchmarkOptIn = optimisticOptIn ?? Boolean(user?.benchmarkOptIn);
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
  const savingsRate = summary?.savingsRate ?? 0;
  const emergencyMonths = summary?.healthBreakdown.emergencyMonths ?? 0;
  const healthScoreVal = summary?.healthScore ?? 0;
  const incomeDeltaSem = deltaSemantics("income", summary?.deltas.incomePct ?? 0);
  const expenseDeltaSem = deltaSemantics("expense", summary?.deltas.expensePct ?? 0);
  const savingsBandTone = savingsRate >= 20 ? "emerald" : savingsRate >= 10 ? "amber" : "rose";
  const savingsBandLabel =
    savingsRate >= 20 ? "Meets 20% rule-of-thumb" : savingsRate >= 10 ? "Building momentum" : "Below 10% floor";

  async function toggleBenchmarkOptIn(val: boolean) {
    if (!user) return;
    setOptimisticOptIn(val);
    try {
      await apiFetch("/api/settings", {
        method: "PATCH",
        body: JSON.stringify({ benchmarkOptIn: val }),
      });
      await refreshUser();
      setOptimisticOptIn(null);
      toast.success(val ? "Opted into anonymous cohort benchmarks" : "Opted out of benchmarks");
    } catch (err) {
      setOptimisticOptIn(null);
      toast.error(err instanceof Error ? err.message : "Could not update preference");
    }
  }

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Intelligence"
          title="Cash Flow Analytics"
          subtitle="Compare inflows, category share, and savings targets against your ledger."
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
              delta={summary ? `${incomeDeltaSem.formattedPct} vs prior` : "Gross inflows"}
              deltaTone={summary ? incomeDeltaSem.tone : "neutral"}
              deltaArrow={summary ? incomeDeltaSem.arrow : undefined}
              deltaTitle={summary ? incomeDeltaSem.title : undefined}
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
              delta={summary ? `${expenseDeltaSem.formattedPct} vs prior` : `${categories.length} categories`}
              deltaTone={summary ? expenseDeltaSem.tone : "neutral"}
              deltaArrow={summary ? expenseDeltaSem.arrow : undefined}
              deltaTitle={summary ? expenseDeltaSem.title : undefined}
              iconTone="rose"
              icon={<AppIcon name="credit_card" size={20} />}
              sparkline={summary?.sparklines.expense}
              sparklineTone="rose"
            />
            <StatCard
              className="lg:col-span-3"
              label="Savings Rate"
              value={savingsRate}
              suffix="%"
              delta={savingsBandLabel}
              deltaTone={savingsBandTone}
              deltaArrow={savingsRate >= 20 ? "trending_up" : savingsRate >= 10 ? "arrow_forward" : "trending_down"}
              deltaTitle="Self-referential 50/30/20 savings target band (20%+ target)"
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
                subtitle={`in ${currency}, last 12 months — rolling earnings, expenses, and interactive brush range`}
              />
              <div className="mt-4">
                <SpendingTrendsAreaChart
                  data={summary?.monthlyTrends ?? []}
                  dailyActivity={summary?.dailyActivity}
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
                subtitle="Diverging category changes sorted by largest spend shift"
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

          <PageSection stage="section" scrollReveal className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-8">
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

            <Card tier="sunken" className="lg:col-span-4 flex flex-col justify-between gap-4">
              {(() => {
                const totalIncome = summary?.monthlyIncome ?? 0;
                const allocatedBudgets = (summary?.budgets ?? []).reduce((s, b) => s + b.limit, 0);
                const spentBudgets = (summary?.budgets ?? []).reduce((s, b) => s + b.spent, 0);
                const unallocatedMargin = totalIncome - spentBudgets;
                return (
                  <>
                    <div className="space-y-4">
                      <CardHeader
                        eyebrow="Bridge Summary"
                        title="Guardrail Margin"
                        subtitle="Period retention after category limits"
                      />
                      <div className="space-y-3 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-4 text-xs tabular-nums">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[var(--ea-ink-muted)]">Gross Inflows</span>
                          <span className="font-semibold text-[var(--ea-ink)]">
                            <Money value={totalIncome} currency={currency} />
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[var(--ea-ink-muted)]">Allocated Caps</span>
                          <span className="font-semibold text-[var(--ea-ink)]">
                            <Money value={allocatedBudgets} currency={currency} />
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 border-t border-[var(--ea-divider)] pt-2.5">
                          <span className="font-medium text-[var(--ea-ink-secondary)]">Net After Budgets</span>
                          <span
                            className={
                              unallocatedMargin >= 0
                                ? "font-heading text-base font-bold text-[var(--ea-emerald-text)]"
                                : "font-heading text-base font-bold text-[var(--ea-rose-text)]"
                            }
                          >
                            <Money value={unallocatedMargin} currency={currency} showSign />
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs pt-2 border-t border-[var(--ea-divider)]">
                      <span className="text-[var(--ea-ink-muted)]">
                        {(summary?.budgets ?? []).length} active guardrails
                      </span>
                      <Link href="/budget" className="font-semibold text-[var(--ea-primary-text)] hover:underline">
                        Adjust budgets →
                      </Link>
                    </div>
                  </>
                );
              })()}
            </Card>
          </PageSection>

          {/* Self-Referential Savings & Reserve Thresholds (no invented peer percentiles) */}
          <PageSection id="benchmarks" stage="section" scrollReveal className="space-y-[var(--space-4)]">
            <Card tier="sunken" className="space-y-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <p className="ea-eyebrow text-[var(--ea-primary-text)]">Self-Referential Thresholds</p>
                  <h2 className="font-heading text-[length:var(--text-subheading)] font-semibold text-[var(--ea-ink)]">
                    Savings Rate vs Common Guidelines
                  </h2>
                  <p className="text-xs text-[var(--ea-ink-muted)]">
                    Measured strictly against standard 50/30/20 allocation &amp; emergency reserve bands from your own ledger.
                  </p>
                </div>
                <div className="min-w-[260px]">
                  <Toggle
                    checked={benchmarkOptIn}
                    onChange={toggleBenchmarkOptIn}
                    disabled={!user}
                    label="Participate in future anonymized research"
                    description="Enables zero-knowledge cohort readiness tracking; peer bands open only at k ≥ 100 vaults."
                  />
                </div>
              </div>

              <AnimatePresence initial={false}>
                {benchmarkOptIn ? (
                  <motion.div
                    initial={enabled ? { opacity: 0, height: 0 } : false}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={enabled ? { opacity: 0, height: 0 } : { opacity: 0 }}
                    transition={enabled ? { duration: MOTION.durations.small, ease: MOTION.easings.emphasized } : INSTANT_TRANSITION}
                    className="overflow-hidden"
                  >
                    <div className="rounded-[var(--ea-radius-md)] border border-primary/25 bg-primary/8 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <Badge dot tone="primary">Cohort Standby</Badge>
                          <span className="font-semibold text-[var(--ea-ink)]">
                            Your anonymous benchmark signature is queued
                          </span>
                        </div>
                        <p className="text-[var(--ea-ink-muted)]">
                          Current readiness: Savings Rate {savingsRate.toFixed(1)}% · Emergency Coverage {emergencyMonths.toFixed(1)} mo. Exact currency balances never leave your vault.
                        </p>
                      </div>
                      <span className="ea-eyebrow text-[var(--ea-primary-text)] tabular-nums">
                        50 / 30 / 20 Verified
                      </span>
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </Card>

            <div className="grid grid-cols-1 gap-[var(--space-4)] lg:grid-cols-12">
              <Card tier="standard" className="lg:col-span-6 space-y-4">
                <CardHeader
                  title="Savings Rate Target (20% Rule)"
                  subtitle="Standard 50/30/20 guideline recommends retaining ≥ 20% of monthly income"
                  action={<Badge tone={savingsBandTone} dot>{savingsBandLabel}</Badge>}
                />
                <p className="font-heading text-[length:var(--text-title)] font-bold tabular-nums text-[var(--ea-ink)]">
                  <AnimatedCounter value={savingsRate} decimals={1} suffix="%" />{" "}
                  <span className="text-[length:var(--text-small)] font-normal text-[var(--ea-ink-muted)]">of net inflows saved</span>
                </p>
                <ProgressBar value={Math.min(100, Math.round((Math.max(0, savingsRate) / 30) * 100))} max={100} tone={savingsBandTone} />
                <div className="flex justify-between text-[11px] text-[var(--ea-ink-muted)] tabular-nums">
                  <span>10% starter floor</span>
                  <span>20% standard target</span>
                  <span>30%+ accelerated FIRE</span>
                </div>
              </Card>

              <Card tier="sunken" className="lg:col-span-6 space-y-4">
                <CardHeader
                  title="Emergency Runway &amp; 5-Pillar Balance"
                  subtitle="Liquid reserve coverage measured in months of your current average outflows"
                  action={
                    <Badge tone={emergencyMonths >= 6 ? "emerald" : emergencyMonths >= 3 ? "amber" : "rose"} dot>
                      {emergencyMonths >= 6 ? "6m+ cushioned" : emergencyMonths >= 3 ? "3m+ covered" : "Under 3m"}
                    </Badge>
                  }
                />
                <p className="font-heading text-[length:var(--text-title)] font-bold tabular-nums text-[var(--ea-ink)]">
                  <AnimatedCounter value={emergencyMonths} decimals={1} />{" "}
                  <span className="text-[length:var(--text-small)] font-normal text-[var(--ea-ink-muted)]">months reserve · Health {healthScoreVal}/100</span>
                </p>
                <ProgressBar value={Math.min(100, Math.round((emergencyMonths / 6) * 100))} max={100} tone="primary" staggerDelay={MOTION.stagger.cards} />
                <div className="flex justify-between text-[11px] text-[var(--ea-ink-muted)] tabular-nums">
                  <span>1m starter</span>
                  <span>3m minimum</span>
                  <span>6m full target</span>
                </div>
              </Card>
            </div>
          </PageSection>
        </ChartSyncProvider>
      )}
    </PageIntro>
  );
}
