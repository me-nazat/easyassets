"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { AnimatePresence, motion } from "framer-motion";
import { useApp } from "@/contexts/AppContext";
import { prepareCategoryDonutSeries } from "@/lib/chart-format";
import { apiFetch } from "@/lib/client-api";
import { formatCurrency } from "@/lib/currency";
import {
  formatDisplayDate,
  getMonthBounds,
  getMonthDropdownOptions,
  shiftMonthKey,
  toMonthKey,
} from "@/lib/dateUtils";
import { deltaSemantics } from "@/lib/finance-math";
import { buildGuestPreviewSummary } from "@/lib/guest-preview";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import type { DashboardSummary } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ChartSyncProvider } from "@/components/charts/kit";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppIcon } from "@/components/ui/Icon";
import { Money } from "@/components/ui/Money";
import { MotionList, MotionListItem } from "@/components/ui/MotionList";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { ChartCardSkeleton, RouteSkeleton, Skeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/ui/StatCard";
import { SurfaceErrorState } from "@/components/ui/SurfaceState";
import { Toggle } from "@/components/ui/Toggle";
import { toast } from "@/components/ui/Toast";

const ActivityHeatmap = dynamic(
  () => import("@/components/charts/ActivityHeatmap").then((m) => m.ActivityHeatmap),
  { ssr: false, loading: () => <Skeleton className="h-[180px] w-full rounded-[var(--ea-radius-md)]" /> }
);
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
const CategoryPolarAreaChart = dynamic(
  () => import("@/components/charts/AdvancedCharts").then((m) => m.CategoryPolarAreaChart),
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

type AnalyticsPeriod = "this_month" | "quarter" | "year";

interface CalendarTxRow {
  id: number;
  type: "expense" | "earning" | "transfer";
  amountMajor: number;
  currency: string;
  category: string;
  description: string;
  date: string;
}

function getInsightBadgeLabel(tone: "emerald" | "rose" | "amber" | "neutral" | "primary"): string {
  if (tone === "emerald") return "Healthy";
  if (tone === "rose") return "Alert";
  if (tone === "amber") return "Watch";
  return "Info";
}

function getScoreTone(score: number): "emerald" | "amber" | "rose" {
  if (score >= 75) return "emerald";
  if (score >= 50) return "amber";
  return "rose";
}

function AnalyticsInsightsCard({
  summary,
  isZeroActivity,
  enabled,
}: {
  summary: DashboardSummary | null;
  isZeroActivity: boolean;
  enabled: boolean;
}) {
  const insights = summary?.insights ?? [];

  return (
    <Card tier="sunken" className="lg:col-span-4 flex flex-col justify-between gap-4">
      <div className="space-y-4">
        <CardHeader
          title="AI Financial Insights"
          subtitle="Verified directly from period aggregates"
          action={<Badge tone="primary">Live Telemetry</Badge>}
        />

        {isZeroActivity || insights.length === 0 ? (
          <EmptyState
            illustration="chart"
            title="Insights unlock once activity begins"
            description="Record earnings or expenses in this window to surface peak spend, surplus velocity, and budget adherence signals."
            className="p-6 bg-[var(--ea-surface-2)]/40"
          />
        ) : (
          <MotionList className="space-y-3" stagger={MOTION.stagger.cards}>
            {insights.slice(0, 3).map((ins, idx) => (
              <MotionListItem key={ins.id} index={idx}>
                <div
                  className={
                    idx === 0
                      ? "rounded-[var(--ea-radius-md)] border border-primary/25 bg-[var(--ea-surface)] p-3.5 space-y-1.5"
                      : "rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/45 p-3 space-y-1"
                  }
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="ea-eyebrow text-[var(--ea-ink-muted)]">{ins.title}</span>
                    <Badge tone={ins.tone}>{getInsightBadgeLabel(ins.tone)}</Badge>
                  </div>
                  <p className="font-heading text-sm font-bold text-[var(--ea-ink)] tabular-nums">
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

      {!isZeroActivity && summary?.contextualTip ? (
        <div className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-primary/20 bg-primary/8 px-3.5 py-3 text-xs text-[var(--ea-ink)]">
          <motion.span
            initial={enabled ? { rotate: 12, scale: 0.9, opacity: 0 } : false}
            whileInView={{ rotate: 0, scale: 1, opacity: 1 }}
            viewport={{ once: true }}
            transition={enabled ? SPRINGS.bouncy : INSTANT_TRANSITION}
            className="inline-flex shrink-0 text-[var(--ea-primary-text)] mt-0.5"
          >
            <AppIcon name="auto_awesome" size={20} />
          </motion.span>
          <span className="leading-relaxed">
            <strong>Action Focus:</strong> {summary.contextualTip}
          </span>
        </div>
      ) : null}
    </Card>
  );
}

function MonthlyCalendarSection({
  userSignedIn,
  loadingUser,
  currency,
  dailyActivity,
  onRetry,
}: {
  userSignedIn: boolean;
  loadingUser: boolean;
  currency: string;
  dailyActivity: ReadonlyArray<{ date: string; earning: number; expense: number }>;
  onRetry: () => void;
}) {
  const currentMonth = toMonthKey();
  const [calendarMonth, setCalendarMonth] = useState(currentMonth);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const monthOptions = useMemo(
    () => getMonthDropdownOptions(currentMonth, 11, 0),
    [currentMonth]
  );
  const activeMonthMeta = useMemo(
    () =>
      monthOptions.find((m) => m.value === calendarMonth) ?? {
        value: calendarMonth,
        label: calendarMonth,
        monthUpper: calendarMonth,
        year: calendarMonth.slice(0, 4),
      },
    [monthOptions, calendarMonth]
  );

  const earliestMonth = monthOptions[monthOptions.length - 1]?.value ?? currentMonth;
  const latestMonth = monthOptions[0]?.value ?? currentMonth;
  const canStepPrev = calendarMonth > earliestMonth;
  const canStepNext = calendarMonth < latestMonth;

  const calBounds = useMemo(() => getMonthBounds(calendarMonth), [calendarMonth]);
  const { data: calTxData } = useSWR<{ transactions: CalendarTxRow[] }>(
    userSignedIn ? `/api/transactions?startDate=${calBounds.start}&endDate=${calBounds.end}` : null
  );

  const guestCalendarSummary = useMemo(
    () =>
      !userSignedIn && !loadingUser
        ? buildGuestPreviewSummary(currency, calendarMonth)
        : null,
    [userSignedIn, loadingUser, currency, calendarMonth]
  );

  const calendarDailySeries = useMemo(() => {
    if (!userSignedIn && guestCalendarSummary) {
      return guestCalendarSummary.dailyActivity;
    }
    return dailyActivity;
  }, [userSignedIn, guestCalendarSummary, dailyActivity]);

  const monthActiveDays = useMemo(() => {
    return calendarDailySeries
      .filter(
        (d) =>
          d.date.startsWith(calendarMonth) && (d.earning > 0 || d.expense > 0)
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [calendarDailySeries, calendarMonth]);

  const monthTotals = useMemo(() => {
    const inflow = monthActiveDays.reduce((sum, d) => sum + d.earning, 0);
    const outflow = monthActiveDays.reduce((sum, d) => sum + d.expense, 0);
    return {
      inflow: Math.round(inflow * 100) / 100,
      outflow: Math.round(outflow * 100) / 100,
      net: Math.round((inflow - outflow) * 100) / 100,
    };
  }, [monthActiveDays]);

  const selectedDaySummary = useMemo(() => {
    if (!selectedDay) return null;
    const hit = calendarDailySeries.find((d) => d.date === selectedDay);
    const inflow = hit?.earning ?? 0;
    const outflow = hit?.expense ?? 0;
    return {
      date: selectedDay,
      inflow,
      outflow,
      net: Math.round((inflow - outflow) * 100) / 100,
    };
  }, [selectedDay, calendarDailySeries]);

  const selectedDayEntries = useMemo(() => {
    if (!selectedDay) return [];
    if (userSignedIn) {
      return (calTxData?.transactions ?? [])
        .filter((tx) => tx.date === selectedDay)
        .map((tx) => ({
          id: tx.id,
          type: tx.type,
          amount: tx.amountMajor,
          currency: tx.currency,
          category: tx.category,
          description: tx.description,
        }));
    }
    return (guestCalendarSummary?.periodTransactions ?? [])
      .filter((tx) => tx.date === selectedDay)
      .map((tx) => ({
        id: tx.id,
        type: tx.type,
        amount: tx.amount,
        currency: tx.currency,
        category: tx.category,
        description: tx.description,
      }));
  }, [selectedDay, userSignedIn, calTxData, guestCalendarSummary]);

  function stepMonth(delta: -1 | 1) {
    const candidate = shiftMonthKey(calendarMonth, delta);
    if (candidate < earliestMonth || candidate > latestMonth) return;
    setCalendarMonth(candidate);
    setSelectedDay(null);
  }

  const activeSummary = selectedDaySummary ?? {
    inflow: monthTotals.inflow,
    outflow: monthTotals.outflow,
    net: monthTotals.net,
  };

  return (
    <PageSection stage="section" scrollReveal className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <Card className="lg:col-span-7">
        <CardHeader
          title="Monthly Calendar View"
          subtitle={`Daily inflow & outflow intensity for ${activeMonthMeta.label} — click any date to inspect`}
          action={
            <div className="inline-flex items-center gap-1 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-1">
              <IconButton
                label="Previous calendar month"
                disabled={!canStepPrev}
                onClick={() => stepMonth(-1)}
                className="h-8 w-8 text-[var(--ea-ink-secondary)]"
              >
                <AppIcon name="chevron_left" size={20} />
              </IconButton>
              <select
                aria-label="Select calendar month"
                value={calendarMonth}
                onChange={(e) => {
                  setCalendarMonth(e.target.value);
                  setSelectedDay(null);
                }}
                className="ea-focus-outline h-8 bg-transparent px-2 text-xs font-semibold text-[var(--ea-ink)] cursor-pointer rounded-[var(--ea-radius-sm)]"
              >
                {monthOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <IconButton
                label="Next calendar month"
                disabled={!canStepNext}
                onClick={() => stepMonth(1)}
                className="h-8 w-8 text-[var(--ea-ink-secondary)]"
              >
                <AppIcon name="chevron_right" size={20} />
              </IconButton>
            </div>
          }
        />
        <div className="mt-4">
          <ActivityHeatmap
            dailySeries={calendarDailySeries}
            currency={currency}
            mode="month"
            monthKey={calendarMonth}
            defaultSeries="expense"
            variant="neutral"
            selectedDate={selectedDay}
            rippleOriginDate={selectedDay}
            onSelectDate={(date) => setSelectedDay((prev) => (prev === date ? null : date))}
            onRetry={onRetry}
          />
        </div>
      </Card>

      <Card tier="sunken" className="lg:col-span-5 flex flex-col justify-between gap-4">
        <div className="space-y-4">
          <CardHeader
            eyebrow="Daily Inflow / Outflow"
            title={selectedDay ? formatDisplayDate(selectedDay) : activeMonthMeta.label}
            subtitle={
              selectedDay
                ? "Day-level inflows, outflows, and recorded entries"
                : `${monthActiveDays.length} active ${monthActiveDays.length === 1 ? "day" : "days"} recorded`
            }
            action={
              selectedDay ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedDay(null)}
                >
                  All Days
                </Button>
              ) : (
                <Badge tone={monthTotals.net >= 0 ? "emerald" : "rose"}>
                  {monthTotals.net >= 0 ? "Net Surplus" : "Net Deficit"}
                </Badge>
              )
            }
          />

          <div className="grid grid-cols-3 gap-2.5 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-3 text-xs tabular-nums">
            <div className="min-w-0">
              <span className="ea-eyebrow text-[var(--ea-ink-muted)] block">Inflow</span>
              <span className="mt-0.5 block truncate font-heading text-sm font-bold text-[var(--ea-emerald-text)]">
                +<Money value={activeSummary.inflow} currency={currency} compact />
              </span>
            </div>
            <div className="min-w-0">
              <span className="ea-eyebrow text-[var(--ea-ink-muted)] block">Outflow</span>
              <span className="mt-0.5 block truncate font-heading text-sm font-bold text-[var(--ea-rose-text)]">
                −<Money value={activeSummary.outflow} currency={currency} compact />
              </span>
            </div>
            <div className="min-w-0">
              <span className="ea-eyebrow text-[var(--ea-ink-muted)] block">Net</span>
              <span
                className={cn(
                  "mt-0.5 block truncate font-heading text-sm font-bold",
                  activeSummary.net >= 0
                    ? "text-[var(--ea-emerald-text)]"
                    : "text-[var(--ea-rose-text)]"
                )}
              >
                <Money value={activeSummary.net} currency={currency} compact showSign />
              </span>
            </div>
          </div>

          {selectedDay ? (
            <div className="max-h-[248px] overflow-y-auto space-y-2 pr-1">
              {selectedDayEntries.length > 0 ? (
                selectedDayEntries.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[var(--ea-ink)]">
                        {tx.description || tx.category}
                      </p>
                      <span className="text-[11px] text-[var(--ea-ink-muted)]">{tx.category}</span>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 font-semibold tabular-nums",
                        tx.type === "earning"
                          ? "text-[var(--ea-emerald-text)]"
                          : "text-[var(--ea-rose-text)]"
                      )}
                    >
                      {tx.type === "earning" ? "+" : "−"}
                      <Money value={tx.amount} currency={tx.currency} />
                    </span>
                  </div>
                ))
              ) : (
                <div className="rounded-[var(--radius-control)] border border-dashed border-[var(--ea-border)] bg-[var(--ea-surface)]/60 p-4 text-center text-xs text-[var(--ea-ink-muted)]">
                  {activeSummary.inflow > 0 || activeSummary.outflow > 0
                    ? `Net daily flow of ${formatCurrency(activeSummary.net, currency, { showSign: true })} recorded on ${formatDisplayDate(selectedDay)}.`
                    : `No inflows or outflows recorded on ${formatDisplayDate(selectedDay)}.`}
                </div>
              )}
            </div>
          ) : monthActiveDays.length === 0 ? (
            <div className="rounded-[var(--radius-control)] border border-dashed border-[var(--ea-border)] bg-[var(--ea-surface)]/60 p-5 text-center text-xs text-[var(--ea-ink-muted)]">
              No daily entries recorded in {activeMonthMeta.label}.
            </div>
          ) : (
            <div className="max-h-[248px] overflow-y-auto space-y-1.5 pr-1">
              {monthActiveDays.map((day) => {
                const netDay = day.earning - day.expense;
                return (
                  <button
                    key={day.date}
                    type="button"
                    onClick={() => setSelectedDay(day.date)}
                    className="ea-focus-outline flex w-full items-center justify-between gap-2 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)]/80 px-3 py-2 text-left text-xs hover:border-[var(--ea-border-interactive)] hover:bg-[var(--ea-surface)] transition-colors cursor-pointer"
                  >
                    <span className="font-medium text-[var(--ea-ink)] tabular-nums">
                      {formatDisplayDate(day.date)}
                    </span>
                    <span className="flex items-center gap-2.5 tabular-nums shrink-0">
                      {day.earning > 0 ? (
                        <span className="text-[var(--ea-emerald-text)] font-semibold">
                          +<Money value={day.earning} currency={currency} compact />
                        </span>
                      ) : null}
                      {day.expense > 0 ? (
                        <span className="text-[var(--ea-rose-text)] font-semibold">
                          −<Money value={day.expense} currency={currency} compact />
                        </span>
                      ) : null}
                      <span
                        className={cn(
                          "font-semibold text-[11px]",
                          netDay >= 0 ? "text-[var(--ea-ink-secondary)]" : "text-[var(--ea-rose-text)]"
                        )}
                      >
                        (<Money value={netDay} currency={currency} compact showSign />)
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between text-xs pt-2 border-t border-[var(--ea-divider)]">
          <span className="text-[var(--ea-ink-muted)]">
            Edit or log entries per day
          </span>
          <Link href="/my-month" className="font-semibold text-[var(--ea-primary-text)] hover:underline">
            Open in My Month →
          </Link>
        </div>
      </Card>
    </PageSection>
  );
}

export default function AnalyticsPage() {
  const router = useRouter();
  const { enabled } = useMotionSafe();
  const { user, loadingUser, currency, refreshUser } = useApp();
  const [period, setPeriod] = useState<AnalyticsPeriod>("quarter");
  const [cashFlowView, setCashFlowView] = useState<"6m" | "compare">("6m");
  const [categoryView, setCategoryView] = useState<"donut" | "polar">("donut");
  const [drillCategory, setDrillCategory] = useState<string | null>(null);
  const [optimisticOptIn, setOptimisticOptIn] = useState<boolean | null>(null);
  const benchmarkOptIn = optimisticOptIn ?? Boolean(user?.benchmarkOptIn);

  const { data, isLoading, error, mutate } = useSWR<DashboardSummary>(
    user ? `/api/dashboard?period=${period}&currency=${currency}` : null
  );

  const isLoadingView = Boolean(loadingUser || (user && isLoading && !data && !error));
  if (isLoadingView) {
    return <RouteSkeleton preset="kpis-charts" />;
  }

  const summary =
    user && data ? data : !user && !loadingUser ? buildGuestPreviewSummary(currency, undefined, period) : null;
  const activeCurrency = summary?.currency ?? currency;
  const errMessage = error instanceof Error ? error.message : error ? "Failed to load analytics" : undefined;

  const hasAnyPeriodFlow =
    (data?.monthlyIncome ?? 0) > 0 ||
    (data?.monthlyExpense ?? 0) > 0 ||
    (data?.categoryBreakdown.length ?? 0) > 0;
  const hasAnyHistoricalFlow =
    (data?.dailyActivity.length ?? 0) > 0 ||
    (data?.monthlyTrends.some((m) => m.income > 0 || m.expense > 0) ?? false);
  const isEmpty = Boolean(user && data) && !hasAnyPeriodFlow && !hasAnyHistoricalFlow;
  const isZeroPeriod = Boolean(user && data) && !hasAnyPeriodFlow;

  const periodPrefix =
    period === "this_month" ? "Monthly" : period === "year" ? "Annual" : "Quarter";

  const barData = summary
    ? cashFlowView === "6m"
      ? summary.monthlyTrends.slice(-6).map((m) => ({
          label: m.month,
          income: m.income,
          expense: m.expense,
        }))
      : [
          {
            label: "Prior Period",
            income: summary.previousPeriod.income,
            expense: summary.previousPeriod.expense,
          },
          {
            label: summary.periodLabel || periodPrefix,
            income: summary.monthlyIncome,
            expense: summary.monthlyExpense,
          },
        ]
    : [];

  const categories = summary?.categoryBreakdown ?? [];
  const donutSeries = prepareCategoryDonutSeries(categories, 5);
  const topFiveCategories = new Set(
    donutSeries.filter((c) => c.category !== "Other").map((c) => c.category)
  );
  const drillTransactions = drillCategory
    ? (summary?.periodTransactions ?? []).filter((tx) => {
        if (tx.type !== "expense") return false;
        if (drillCategory === "Other") return !topFiveCategories.has(tx.category);
        return tx.category === drillCategory;
      })
    : [];

  const savingsRate = summary?.savingsRate ?? 0;
  const emergencyMonths = summary?.healthBreakdown.emergencyMonths ?? 0;
  const healthScoreVal = summary?.healthScore ?? 0;
  const incomeDeltaSem = deltaSemantics("income", summary?.deltas.incomePct ?? 0);
  const expenseDeltaSem = deltaSemantics("expense", summary?.deltas.expensePct ?? 0);
  const savingsBandTone = savingsRate >= 20 ? "emerald" : savingsRate >= 10 ? "amber" : "rose";
  const savingsBandLabel =
    savingsRate >= 20
      ? "Meets 20% rule-of-thumb"
      : savingsRate >= 10
        ? "Building momentum"
        : "Below 10% floor";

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
          subtitle="Trace cash-flow routing, category share, daily cadence, and savings targets against your ledger."
          actions={
            <>
              <SegmentedControl<AnalyticsPeriod>
                layoutId="analytics-period"
                value={period}
                onChange={setPeriod}
                options={[
                  { value: "this_month", label: "Month" },
                  { value: "quarter", label: "Quarter" },
                  { value: "year", label: "Year" },
                ]}
              />
              <Badge tone="primary">
                {summary?.periodLabel ?? "Quarter Window"} · {activeCurrency}
              </Badge>
            </>
          }
        />
      </PageSection>

      {!user ? (
        <GuestGuard actionLabel="Sign in to inspect your personal cash-flow analytics">
          <></>
        </GuestGuard>
      ) : null}

      {errMessage ? (
        <SurfaceErrorState message={errMessage} onRetry={() => void mutate()} />
      ) : isEmpty ? (
        <EmptyState
          illustration="chart"
          icon={<AppIcon name="bar_chart" size={20} />}
          title="No cash flow recorded yet"
          description="Log earnings or expenses in Transactions to unlock cash-flow routing, category share, spending trends, and your 5-pillar radar."
          actionLabel="Go to Transactions"
          onAction={() => router.push("/transactions")}
        />
      ) : (
        <ChartSyncProvider>
          <PageSection stage="kpi" className="grid grid-cols-1 gap-[var(--space-4)] lg:grid-cols-12">
            <StatCard
              tier="hero"
              className="lg:col-span-6"
              label={`${periodPrefix} Income`}
              value={summary?.monthlyIncome ?? 0}
              currency={activeCurrency}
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
              label={`${periodPrefix} Expenses`}
              value={summary?.monthlyExpense ?? 0}
              currency={activeCurrency}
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
                subtitle={
                  cashFlowView === "6m"
                    ? "Rolling 6-month earnings vs expenses synced with trajectory hover"
                    : "Current window inflows and outflows compared against the prior window"
                }
                action={
                  <SegmentedControl<"6m" | "compare">
                    layoutId="analytics-cf-view"
                    value={cashFlowView}
                    onChange={setCashFlowView}
                    options={[
                      { value: "6m", label: "6M Flow" },
                      { value: "compare", label: "vs Prior" },
                    ]}
                  />
                }
              />
              <div className="mt-4">
                <CashFlowBarComparison
                  data={barData}
                  currency={activeCurrency}
                  onRetry={() => void mutate()}
                />
              </div>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader
                title="Category Share"
                subtitle="Click any slice or wedge to inspect matching period entries"
                action={
                  <SegmentedControl<"donut" | "polar">
                    layoutId="analytics-cat-view"
                    value={categoryView}
                    onChange={setCategoryView}
                    options={[
                      { value: "donut", label: "Donut" },
                      { value: "polar", label: "Polar" },
                    ]}
                  />
                }
              />
              <div className="mt-4">
                {categoryView === "donut" ? (
                  <CategoryAllocationDonut
                    data={categories}
                    currency={activeCurrency}
                    onSelectCategory={setDrillCategory}
                    activeDrillCategory={drillCategory}
                    morphIdPrefix="analytics-donut-drill"
                    onRetry={() => void mutate()}
                  />
                ) : (
                  <CategoryPolarAreaChart
                    data={categories}
                    currency={activeCurrency}
                    onSelectCategory={setDrillCategory}
                    onRetry={() => void mutate()}
                  />
                )}
              </div>
            </Card>
          </PageSection>

          {/* Consolidated from Overview: Cash-Flow Sankey Routing + AI Financial Insights */}
          <PageSection stage="section" scrollReveal className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-8">
              <CardHeader
                title="Cash-Flow Sankey Routing"
                subtitle="Interactive inflow streams routing into period category spend and retained savings"
                action={<Badge tone="primary">Flow Diagram</Badge>}
              />
              <div className="mt-4">
                <CashFlowSankeyDiagram
                  summary={summary}
                  currency={activeCurrency}
                  onRetry={() => void mutate()}
                />
              </div>
            </Card>

            <AnalyticsInsightsCard
              summary={summary}
              isZeroActivity={isZeroPeriod}
              enabled={enabled}
            />
          </PageSection>

          <PageSection stage="section" scrollReveal className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader
                title="Multi-Month Spending Trajectory"
                subtitle={`in ${activeCurrency}, last 12 months — rolling earnings, expenses, and interactive brush range`}
              />
              <div className="mt-4">
                <SpendingTrendsAreaChart
                  data={summary?.monthlyTrends ?? []}
                  dailyActivity={summary?.dailyActivity}
                  currency={activeCurrency}
                  onRetry={() => void mutate()}
                />
              </div>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader
                title="Financial Health Radar"
                subtitle="5-pillar strength signature across savings, fit, runway & consistency"
                action={
                  <Badge tone={getScoreTone(healthScoreVal)}>
                    {healthScoreVal} / 100
                  </Badge>
                }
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
                  currency={activeCurrency}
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
                  currency={activeCurrency}
                  onRetry={() => void mutate()}
                />
              </div>
            </Card>
          </PageSection>

          <MonthlyCalendarSection
            userSignedIn={Boolean(user)}
            loadingUser={loadingUser}
            currency={activeCurrency}
            dailyActivity={summary?.dailyActivity ?? []}
            onRetry={() => void mutate()}
          />

          {/* Self-Referential Thresholds + Full-Width Annual Cash Flow Heatmap + Target Cards */}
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

            <Card>
              <CardHeader
                title="Annual Cash Flow Heatmap"
                subtitle="365-day activity across expenses and earnings"
              />
              <div className="mt-4 relative overflow-x-auto pb-1">
                <ActivityHeatmap
                  dailySeries={summary?.dailyActivity ?? []}
                  currency={activeCurrency}
                  mode="year"
                  defaultSeries="expense"
                  onRetry={() => void mutate()}
                />
              </div>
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

      <BottomSheet
        open={Boolean(drillCategory)}
        onClose={() => setDrillCategory(null)}
        contentLayoutId={drillCategory ? `analytics-donut-drill-${drillCategory}` : undefined}
        title={drillCategory ? `${drillCategory} Expenses` : undefined}
        subtitle={`${drillTransactions.length} ${drillTransactions.length === 1 ? "entry" : "entries"} in ${summary?.periodLabel ?? periodPrefix}`}
      >
        <div className="space-y-2.5">
          {drillTransactions.length === 0 ? (
            <p className="py-6 text-center text-xs text-[var(--ea-ink-muted)]">
              No itemized entries matched {drillCategory} in this window.
            </p>
          ) : (
            drillTransactions.map((tx) => (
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
            ))
          )}
        </div>
      </BottomSheet>
    </PageIntro>
  );
}
