"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { AnimatePresence, LayoutGroup, motion, Reorder, useDragControls } from "framer-motion";
import { useApp } from "@/contexts/AppContext";
import { sliceNetWorthTimeline, type NetWorthRange } from "@/lib/chart-format";
import { apiFetch } from "@/lib/client-api";
import { getMonthDropdownOptions, toIsoDate, toMonthKey, type DashboardPeriod } from "@/lib/dateUtils";
import { buildGuestPreviewSummary } from "@/lib/guest-preview";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import type { DashboardSummary } from "@/lib/types";
import { Sparkline } from "@/components/charts/Sparkline";
import { ChartSyncProvider } from "@/components/charts/kit";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { EmptyState } from "@/components/ui/EmptyState";
import { MaterialIcon, AppIcon } from "@/components/ui/Icon";
import { Money } from "@/components/ui/Money";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { PrivacyAmount } from "@/components/ui/PrivacyAmount";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { ChartCardSkeleton, DashboardSkeleton, Skeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/ui/StatCard";
import { SurfaceErrorState } from "@/components/ui/SurfaceState";
import { Table } from "@/components/ui/Table";
import { Tabs } from "@/components/ui/Tabs";
import { Toggle } from "@/components/ui/Toggle";
import { toast } from "@/components/ui/Toast";

const CashFlowBarComparison = dynamic(
  () => import("@/components/charts/WealthCharts").then((m) => m.CashFlowBarComparison),
  { ssr: false, loading: () => <ChartCardSkeleton /> }
);
const CategoryAllocationDonut = dynamic(
  () => import("@/components/charts/WealthCharts").then((m) => m.CategoryAllocationDonut),
  { ssr: false, loading: () => <ChartCardSkeleton /> }
);
const HealthScoreGauge = dynamic(
  () => import("@/components/charts/WealthCharts").then((m) => m.HealthScoreGauge),
  { ssr: false, loading: () => <Skeleton className="h-[240px] w-full rounded-[var(--ea-radius-md)]" /> }
);
const NetWorthForecastChart = dynamic(
  () => import("@/components/charts/WealthCharts").then((m) => m.NetWorthForecastChart),
  { ssr: false, loading: () => <ChartCardSkeleton /> }
);
const SpendingTrendsAreaChart = dynamic(
  () => import("@/components/charts/WealthCharts").then((m) => m.SpendingTrendsAreaChart),
  { ssr: false, loading: () => <ChartCardSkeleton /> }
);
const ActivityHeatmap = dynamic(
  () => import("@/components/charts/ActivityHeatmap").then((m) => m.ActivityHeatmap),
  { ssr: false, loading: () => <Skeleton className="h-[180px] w-full rounded-[var(--ea-radius-md)]" /> }
);
const BudgetBulletBar = dynamic(
  () => import("@/components/charts/diagrams").then((m) => m.BudgetBulletBar),
  { ssr: false, loading: () => <Skeleton className="h-10 w-full rounded-[var(--ea-radius-sm)]" /> }
);
const BottomSheet = dynamic(
  () => import("@/components/ui/BottomSheet").then((m) => m.BottomSheet),
  { ssr: false }
);
const QuickAddModal = dynamic(
  () => import("@/components/layout/QuickAddModal").then((m) => m.QuickAddModal),
  { ssr: false }
);
const ZeroDataOnboardingCard = dynamic(
  () => import("@/components/ui/ZeroDataOnboardingCard").then((m) => m.ZeroDataOnboardingCard),
  { ssr: false, loading: () => <Skeleton className="h-[256px] w-full rounded-[var(--ea-radius-lg)]" /> }
);

type WidgetKey =
  | "kpis"
  | "trends_health"
  | "networth_categories"
  | "heatmap"
  | "alerts_hub"
  | "recent";

const DEFAULT_WIDGET_ORDER: Array<{ key: WidgetKey; label: string; visible: boolean }> = [
  { key: "kpis", label: "Net Worth Banner & 4-Up KPIs", visible: true },
  { key: "trends_health", label: "Spending Trends & Health Score", visible: true },
  { key: "networth_categories", label: "Net Worth Forecast & Category Mix", visible: true },
  { key: "heatmap", label: "365-Day Cash Flow Heatmap", visible: true },
  { key: "alerts_hub", label: "Budget Guardrails & Intelligence Hub", visible: true },
  { key: "recent", label: "Recent Ledger Transactions", visible: true },
];

const NEWS_FEED = [
  {
    headline: "Bangladesh Bank maintains policy corridor to anchor inflation expectations",
    source: "Macro Desk",
    sentiment: "Neutral" as const,
    tone: "neutral" as const,
  },
  {
    headline: "Global USD/BDT corridor holds steady; export remittance inflows rise 11% YoY",
    source: "FX Monitor",
    sentiment: "Bullish" as const,
    tone: "emerald" as const,
  },
  {
    headline: "Short-duration treasury & Sanchaypatra yields stay attractive for liquidity tiers",
    source: "Fixed Income",
    sentiment: "Watch" as const,
    tone: "amber" as const,
  },
];

type DashboardDensity = "comfortable" | "compact";

interface ParsedDashboardPrefs {
  widgets: typeof DEFAULT_WIDGET_ORDER;
  density: DashboardDensity;
}

function getTimeGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return "Good morning";
  if (hr < 17) return "Good afternoon";
  return "Good evening";
}

function normalizeWidgetList(arr: unknown): typeof DEFAULT_WIDGET_ORDER {
  if (!Array.isArray(arr)) return DEFAULT_WIDGET_ORDER;
  const byKey = new Map(DEFAULT_WIDGET_ORDER.map((w) => [w.key, w]));
  const normalized: typeof DEFAULT_WIDGET_ORDER = [];
  for (const item of arr) {
    if (!item || typeof item !== "object") continue;
    const rec = item as { key?: WidgetKey; visible?: boolean };
    if (!rec.key) continue;
    const def = byKey.get(rec.key);
    if (def) {
      normalized.push({ key: def.key, label: def.label, visible: Boolean(rec.visible) });
      byKey.delete(rec.key);
    }
  }
  for (const remaining of byKey.values()) normalized.push(remaining);
  return normalized;
}

function parseSavedLayout(raw: string | null | undefined): ParsedDashboardPrefs {
  if (!raw) return { widgets: DEFAULT_WIDGET_ORDER, density: "comfortable" };
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return { widgets: normalizeWidgetList(parsed), density: "comfortable" };
    }
    if (parsed && typeof parsed === "object") {
      const obj = parsed as { widgets?: unknown; density?: unknown };
      const density: DashboardDensity = obj.density === "compact" ? "compact" : "comfortable";
      return { widgets: normalizeWidgetList(obj.widgets), density };
    }
    return { widgets: DEFAULT_WIDGET_ORDER, density: "comfortable" };
  } catch {
    return { widgets: DEFAULT_WIDGET_ORDER, density: "comfortable" };
  }
}

function NetWorthHeroSparkline({
  values,
  enabled,
  currency,
}: {
  values: ReadonlyArray<number>;
  enabled: boolean;
  currency: string;
}) {
  return (
    <Sparkline
      values={values}
      tone="primary"
      width={160}
      height={44}
      showReferenceLine
      deltaTint
      tooltip
      animate={enabled}
      currency={currency}
    />
  );
}

function DashboardWidgetSlot({
  itemKey,
  label,
  reorderMode,
  enabled,
  onDragFinish,
  children,
}: {
  itemKey: WidgetKey;
  label: string;
  reorderMode: boolean;
  enabled: boolean;
  onDragFinish: () => void;
  children: React.ReactNode;
}) {
  const dragControls = useDragControls();
  return (
    <Reorder.Item
      value={itemKey}
      dragListener={false}
      dragControls={dragControls}
      layout={enabled ? "position" : undefined}
      whileDrag={enabled ? { scale: 1.01, zIndex: 30 } : undefined}
      transition={enabled ? SPRINGS.smooth : INSTANT_TRANSITION}
      onDragEnd={onDragFinish}
      className="relative"
    >
      {reorderMode ? (
        <div className="mb-2 flex items-center justify-between gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              if (enabled) dragControls.start(e);
            }}
            aria-label={`Drag to reorder ${label}`}
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ea-border-interactive)] bg-[var(--ea-surface-2)] px-3 py-1 text-[11px] font-semibold text-[var(--ea-primary-text)] cursor-grab active:cursor-grabbing touch-none shadow-sm"
          >
            <MaterialIcon name="drag_indicator" size={20} className="!w-4 !h-4" />
            <span>Drag · {label}</span>
          </button>
        </div>
      ) : null}
      {children}
    </Reorder.Item>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const { enabled } = useMotionSafe();
  const { user, loadingUser, currency, rates, refreshUser, t } = useApp();
  const currentMonth = toMonthKey();
  const todayIso = toIsoDate();

  const [period, setPeriod] = useState<DashboardPeriod>("this_month");
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [customRange, setCustomRange] = useState({
    start: `${currentMonth}-01`,
    end: todayIso,
  });
  const [nwRange, setNwRange] = useState<NetWorthRange>("1Y");
  const [hubTab, setHubTab] = useState<"rates" | "news" | "growth">("rates");
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [reorderMode, setReorderMode] = useState(false);
  const [drillCategory, setDrillCategory] = useState<string | null>(null);
  const [savingLayout, setSavingLayout] = useState(false);
  const [headerMeta, setHeaderMeta] = useState<{ today: string; greeting: string }>({
    today: "Overview",
    greeting: "Welcome",
  });

  useEffect(() => {
    const formatted = new Date().toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHeaderMeta({ today: formatted, greeting: getTimeGreeting() });
  }, []);

  const monthOptions = useMemo(() => getMonthDropdownOptions(currentMonth, 12, 2), [currentMonth]);

  const queryUrl = useMemo(() => {
    if (!user) return null;
    const params = new URLSearchParams({
      period,
      month: selectedMonth,
      currency,
    });
    if (period === "custom") {
      params.set("startDate", customRange.start);
      params.set("endDate", customRange.end);
    }
    return `/api/dashboard?${params.toString()}`;
  }, [user, period, selectedMonth, customRange, currency]);

  const { data, isLoading, error, mutate } = useSWR<DashboardSummary>(queryUrl);
  const { data: insightsData } = useSWR<{ configured: boolean; insights: string[] }>(
    user ? "/api/coach/insights" : null
  );

  const savedPrefs = useMemo(
    () => parseSavedLayout(data?.dashboardLayout ?? user?.dashboardLayout),
    [data?.dashboardLayout, user?.dashboardLayout]
  );
  const [draftLayout, setDraftLayout] = useState<typeof DEFAULT_WIDGET_ORDER | null>(null);
  const [draftDensity, setDraftDensity] = useState<DashboardDensity | null>(null);
  const activeLayout = draftLayout ?? savedPrefs.widgets;
  const activeDensity = draftDensity ?? savedPrefs.density;
  const latestLayoutRef = useRef<typeof DEFAULT_WIDGET_ORDER>(activeLayout);
  useEffect(() => {
    latestLayoutRef.current = activeLayout;
  }, [activeLayout]);

  const firstName = user ? user.name.split(" ")[0] : "Member";

  if (loadingUser || (user && isLoading && !data && !error)) {
    return <DashboardSkeleton />;
  }

  const summary =
    user && data ? data : buildGuestPreviewSummary(currency, selectedMonth);
  const activeCurrency = summary.currency;
  const visibleMap = new Map(activeLayout.map((w) => [w.key, w.visible]));
  const visibleItems = activeLayout.filter((item) => visibleMap.get(item.key) !== false);
  const visibleKeys = visibleItems.map((item) => item.key);
  const slicedNetWorth = sliceNetWorthTimeline(summary.netWorthTimeline, nwRange);

  const isZeroWorkspace =
    Boolean(user && data) &&
    summary.netWorth === 0 &&
    summary.liquidCash === 0 &&
    summary.monthlyIncome === 0 &&
    summary.monthlyExpense === 0 &&
    summary.periodTransactions.length === 0 &&
    summary.budgets.length === 0;

  const formatDelta = (pct: number) => `${pct >= 0 ? "+" : ""}${pct}% vs prev`;

  async function saveWidgetLayout(
    nextLayout: typeof DEFAULT_WIDGET_ORDER,
    nextDensity: DashboardDensity = activeDensity,
    closeSheet = true
  ) {
    latestLayoutRef.current = nextLayout;
    setDraftLayout(nextLayout);
    setDraftDensity(nextDensity);
    if (!user) {
      toast.success("Preview layout updated");
      if (closeSheet) setCustomizeOpen(false);
      return;
    }
    setSavingLayout(true);
    try {
      await apiFetch("/api/settings", {
        method: "PATCH",
        body: JSON.stringify({
          dashboardLayout: JSON.stringify({
            widgets: nextLayout.map((w) => ({ key: w.key, visible: w.visible })),
            density: nextDensity,
          }),
        }),
      });
      await Promise.all([mutate(), refreshUser()]);
      toast.success("Dashboard layout saved");
      if (closeSheet) setCustomizeOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save layout");
    } finally {
      setSavingLayout(false);
    }
  }

  function handleInlineReorder(reorderedVisibleKeys: WidgetKey[]) {
    const hidden = activeLayout.filter((w) => !w.visible);
    const byKey = new Map(activeLayout.map((w) => [w.key, w]));
    const nextVisible = reorderedVisibleKeys
      .map((k) => byKey.get(k))
      .filter((item): item is (typeof DEFAULT_WIDGET_ORDER)[number] => Boolean(item));
    const next = [...nextVisible, ...hidden];
    latestLayoutRef.current = next;
    setDraftLayout(next);
  }

  function moveWidget(idx: number, dir: -1 | 1) {
    const base = [...activeLayout];
    const target = idx + dir;
    if (target < 0 || target >= base.length) return;
    [base[idx], base[target]] = [base[target], base[idx]];
    setDraftLayout(base);
  }

  const ratePairs = ["USD", "EUR", "GBP", "INR", "SGD", "AED"].filter((c) => c !== activeCurrency);
  const baseUsdRate = rates[activeCurrency] ?? 1;

  const widgets: Record<WidgetKey, React.ReactNode> = {
    kpis: (
      <PageSection key="kpis" stage="kpi" className="space-y-[var(--space-6)]">
        {/* ONE Hero: Consolidated Net Worth / Total Balance Banner (Tier: Hero) */}
        <Card tier="hero" className="relative overflow-hidden">
          <div className="grid grid-cols-1 gap-[var(--space-6)] lg:grid-cols-12 items-center">
            <div className="lg:col-span-7 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="ea-eyebrow text-[var(--ea-primary-text)]">
                  {t("dashboard.heroNetWorth")}
                </span>
                <Badge tone={summary.deltas.netWorthPct >= 0 ? "emerald" : "rose"}>
                  {summary.deltas.netWorthPct >= 0 ? "+" : ""}
                  {summary.deltas.netWorthPct}% {t("dashboard.heroDeltaHint")}
                </Badge>
              </div>
              <AnimatedCounter
                value={summary.netWorth}
                currency={activeCurrency}
                className="font-heading text-[length:calc(var(--text-title)*1.25)] leading-[1.1] font-bold tracking-[-0.03em] text-[var(--ea-ink)] block"
              />
              <p className="text-[length:var(--text-small)] text-[var(--ea-ink-secondary)] tabular-nums">
                {summary.accounts.length} {t("dashboard.heroAccountsLabel")} · {t("dashboard.kpiLiquid")}:{" "}
                <span className="font-semibold text-[var(--ea-ink)]">
                  <PrivacyAmount amount={summary.liquidCash} currency={activeCurrency} />
                </span>{" "}
                · {summary.periodLabel}
              </p>
            </div>

            <div className="lg:col-span-5 flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-5 pt-2 lg:pt-0 border-t lg:border-t-0 border-[var(--ea-divider)]">
              <NetWorthHeroSparkline
                values={summary.sparklines.netWorth}
                enabled={enabled}
                currency={activeCurrency}
              />
              <div className="text-left sm:text-right space-y-1">
                <span className="ea-eyebrow text-[var(--ea-ink-muted)] block">
                  Savings Rate
                </span>
                <span className="font-heading text-[length:var(--text-title)] font-bold tabular-nums text-[var(--ea-emerald-text)]">
                  {summary.savingsRate}%
                </span>
                <Link
                  href="/networth"
                  className="block text-xs font-semibold text-[var(--ea-primary-text)] hover:underline"
                >
                  Inspect balance sheet →
                </Link>
              </div>
            </div>
          </div>
        </Card>

        {/* Three Supporting Metrics Strip (Semantically distinct icon tones, standard tier) */}
        <div className="grid grid-cols-1 gap-[var(--space-4)] sm:grid-cols-3">
          <StatCard
            label={t("dashboard.kpiIncome")}
            value={summary.monthlyIncome}
            currency={activeCurrency}
            delta={formatDelta(summary.deltas.incomePct)}
            deltaTone={summary.deltas.incomePct >= 0 ? "emerald" : "amber"}
            iconTone="emerald"
            icon={<AppIcon name="trending_up" size={20} />}
            sparkline={summary.sparklines.income}
            sparklineTone="emerald"
          />
          <StatCard
            label={t("dashboard.kpiExpense")}
            value={summary.monthlyExpense}
            currency={activeCurrency}
            delta={formatDelta(summary.deltas.expensePct)}
            deltaTone={summary.deltas.expensePct <= 0 ? "emerald" : "rose"}
            iconTone="rose"
            icon={<AppIcon name="credit_card" size={20} />}
            sparkline={summary.sparklines.expense}
            sparklineTone="rose"
          />
          <StatCard
            label={t("dashboard.kpiSavings")}
            value={summary.netSavings}
            currency={activeCurrency}
            delta={formatDelta(summary.deltas.netSavingsPct)}
            deltaTone={summary.netSavings >= 0 ? "emerald" : "rose"}
            iconTone={summary.netSavings >= 0 ? "primary" : "amber"}
            icon={<AppIcon name="savings" size={20} />}
            sparkline={summary.sparklines.netSavings}
            sparklineTone={summary.netSavings >= 0 ? "emerald" : "rose"}
          />
        </div>
      </PageSection>
    ),

    trends_health: (
      <PageSection key="trends_health" stage="chart" className="grid grid-cols-1 gap-[var(--space-4)] lg:grid-cols-12">
        <div className="lg:col-span-8 min-w-0 space-y-[var(--space-4)]">
          <Card tier="standard">
            <CardHeader
              title="Spending & Earnings Trends"
              subtitle="12-month cash flow with interactive series toggles and linked hover crosshair"
              action={<Badge tone="primary">{summary.periodLabel}</Badge>}
            />
            <div className="mt-4">
              <Suspense fallback={<ChartCardSkeleton />}>
                <SpendingTrendsAreaChart data={summary.monthlyTrends} currency={activeCurrency} />
              </Suspense>
            </div>
          </Card>

          <Card tier="standard">
            <CardHeader
              title="Monthly Cash Flow"
              subtitle="Synchronized inflow vs outflow bar cadence"
              action={<Badge tone="emerald">{activeCurrency}</Badge>}
            />
            <div className="mt-4">
              <Suspense fallback={<ChartCardSkeleton />}>
                <CashFlowBarComparison
                  data={summary.monthlyTrends.slice(-6).map((m) => ({
                    label: m.month,
                    income: m.income,
                    expense: m.expense,
                  }))}
                  currency={activeCurrency}
                />
              </Suspense>
            </div>
          </Card>
        </div>

        <div className="lg:col-span-4 min-w-0">
          <Card tier="sunken" className="h-full flex flex-col justify-between">
            <CardHeader
              title="Financial Health Score"
              subtitle="Sum of 5 weighted pillars"
            />
            <div className="mt-3">
              <Suspense fallback={<Skeleton className="h-[240px] w-full rounded-[var(--ea-radius-md)]" />}>
                <HealthScoreGauge breakdown={summary.healthBreakdown} />
              </Suspense>
            </div>
          </Card>
        </div>
      </PageSection>
    ),

    networth_categories: (
      <PageSection key="networth_categories" stage="section" scrollReveal className="grid grid-cols-1 gap-[var(--space-4)] lg:grid-cols-12">
        <Card tier="standard" className="lg:col-span-8">
          <CardHeader
            title="Net Worth Trajectory"
            subtitle="Historical position with ±8% projection runway band"
            action={
              <SegmentedControl
                layoutId="nw-range"
                value={nwRange}
                onChange={setNwRange}
                options={[
                  { value: "1M", label: "1M" },
                  { value: "3M", label: "3M" },
                  { value: "6M", label: "6M" },
                  { value: "1Y", label: "1Y" },
                  { value: "ALL", label: "All" },
                ]}
              />
            }
          />
          <div className="mt-4">
            <Suspense fallback={<ChartCardSkeleton />}>
              <NetWorthForecastChart data={slicedNetWorth} currency={activeCurrency} />
            </Suspense>
          </div>
        </Card>

        <Card tier="sunken" className="lg:col-span-4">
          <CardHeader
            title="Category Allocation"
            subtitle="Select a slice or row to inspect entries"
          />
          <div className="mt-3">
            <Suspense fallback={<ChartCardSkeleton />}>
              <CategoryAllocationDonut
                data={summary.categoryBreakdown}
                currency={activeCurrency}
                onSelectCategory={setDrillCategory}
                activeDrillCategory={drillCategory}
                morphIdPrefix="ea-donut-drill"
              />
            </Suspense>
          </div>
          {summary.categoryBreakdown.length > 0 ? (
            <div className="space-y-1.5 mt-3 pt-3 border-t border-[var(--ea-divider)]">
              {summary.categoryBreakdown.slice(0, 4).map((c) => (
                <motion.button
                  key={c.category}
                  type="button"
                  whileHover={enabled ? { x: 2, transition: SPRINGS.snappy } : undefined}
                  whileTap={enabled ? { scale: 0.99, transition: SPRINGS.snappy } : undefined}
                  onClick={() => setDrillCategory(c.category)}
                  className="group flex w-full items-center justify-between rounded-[var(--radius-control)] px-2.5 py-1.5 text-xs hover:bg-[var(--ea-surface-hover)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer transition-colors"
                >
                  <span className="font-medium text-[var(--ea-ink)]">{c.category}</span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums text-[var(--ea-ink-secondary)]">
                    <span>
                      <Money value={c.amount} currency={activeCurrency} /> ({c.share}%)
                    </span>
                    <AppIcon
                      name="chevron_right"
                      size={16}
                      className="opacity-0 transition-opacity duration-150 group-hover:opacity-80"
                    />
                  </span>
                </motion.button>
              ))}
            </div>
          ) : null}
        </Card>
      </PageSection>
    ),

    heatmap: (
      <PageSection key="heatmap" stage="section" scrollReveal>
        <Card>
          <CardHeader
            title="Annual Cash Flow Heatmap"
            subtitle="Normalized 365-day activity across expenses and earnings"
          />
          <div className="mt-4 relative overflow-x-auto pb-1">
            <ActivityHeatmap
              dailySeries={summary.dailyActivity}
              currency={activeCurrency}
              mode="year"
              defaultSeries="expense"
            />
          </div>
        </Card>
      </PageSection>
    ),

    alerts_hub: (
      <PageSection key="alerts_hub" stage="section" scrollReveal className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Budget Guardrails"
            subtitle={`Category utilization for ${summary.targetMonth}`}
            action={
              <Link href="/budget" className="text-xs font-semibold text-[var(--ea-primary-text)] hover:underline">
                Manage →
              </Link>
            }
          />
          <div className="mt-4 space-y-4">
            {summary.budgets.length === 0 ? (
              <EmptyState
                illustration="budgets"
                icon={<MaterialIcon name="pie_chart" size={20} />}
                title="No budgets configured"
                description="Set monthly spending caps per category to receive early overrun warnings."
                actionLabel="Configure Budgets"
                onAction={() => router.push("/budget")}
                className="p-4"
              />
            ) : (
              summary.budgets.slice(0, 5).map((b) => {
                const alert = summary.alerts.find((a) => a.category === b.category);
                return (
                  <div key={b.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ea-ink)]">
                        {alert?.severity === "critical" ? (
                          <MaterialIcon name="warning" size={20} className="text-[var(--ea-rose-text)]" />
                        ) : null}
                        {b.category}
                      </span>
                      <span className="tabular-nums text-[var(--ea-ink-secondary)]">
                        <PrivacyAmount amount={b.spent} currency={b.currency} /> /{" "}
                        <PrivacyAmount amount={b.limit} currency={b.currency} />
                      </span>
                    </div>
                    <BudgetBulletBar
                      compact
                      category={b.category}
                      spent={b.spent}
                      limit={b.limit}
                      currency={b.currency}
                    />
                  </div>
                );
              })
            )}
          </div>
        </Card>

        <Card tier="sunken" className="lg:col-span-5">
          <CardHeader
            title="Intelligence Hub"
            subtitle="Live FX desk, macro brief & signals"
            action={
              <Tabs
                layoutId="intel-hub-tabs"
                value={hubTab}
                onChange={setHubTab}
                items={[
                  { id: "rates", label: "Rates" },
                  { id: "news", label: "News" },
                  { id: "growth", label: "Growth" },
                ]}
              />
            }
          />
          <div className="mt-4 space-y-3">
            {hubTab === "rates" ? (
              <div className="grid grid-cols-2 gap-3">
                {ratePairs.map((code) => {
                  const targetUsdRate = rates[code] ?? 1;
                  const cross = baseUsdRate / targetUsdRate;
                  return (
                    <div
                      key={code}
                      className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-3.5"
                    >
                      <span className="ea-eyebrow text-[var(--ea-ink-muted)]">
                        1 {code} → {activeCurrency}
                      </span>
                      <p className="mt-1 font-heading text-base font-bold tabular-nums text-[var(--ea-ink)]">
                        <Money value={cross} currency={activeCurrency} />
                      </p>
                    </div>
                  );
                })}
              </div>
            ) : hubTab === "news" ? (
              <div className="space-y-2.5">
                {NEWS_FEED.map((item) => (
                  <div
                    key={item.headline}
                    className="flex items-start justify-between gap-3 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/40 p-3.5"
                  >
                    <div>
                      <p className="text-xs font-semibold leading-snug text-[var(--ea-ink)]">
                        {item.headline}
                      </p>
                      <span className="text-[11px] text-[var(--ea-ink-muted)]">{item.source}</span>
                    </div>
                    <Badge tone={item.tone}>{item.sentiment}</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2.5">
                {(insightsData?.configured && insightsData.insights.length
                  ? insightsData.insights
                  : summary.insights.map((ins) => `${ins.title}: ${ins.detail}`)
                ).map((line, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2.5 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/50 p-3.5 text-xs leading-relaxed text-[var(--ea-ink-secondary)]"
                  >
                    <MaterialIcon name="auto_awesome" size={20} className="text-[var(--ea-primary-text)] mt-0.5 shrink-0" />
                    <span>{line}</span>
                  </div>
                ))}
                <div className="flex justify-end gap-2 pt-1">
                  <Link href="/forecast" className="text-xs font-semibold text-[var(--ea-primary-text)] hover:underline">
                    Open {t("nav.forecast")} →
                  </Link>
                </div>
              </div>
            )}
          </div>
        </Card>
      </PageSection>
    ),

    recent: (
      <PageSection key="recent" stage="table" scrollReveal className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-heading text-base font-semibold text-[var(--ea-ink)]">
              Recent Ledger Transactions
            </h2>
            <p className="text-xs text-[var(--ea-ink-muted)]">
              Multi-currency conversions displayed with original amounts preserved beneath
            </p>
          </div>
          <Link href="/transactions" className="text-xs font-semibold text-[var(--ea-primary-text)] hover:underline">
            View all →
          </Link>
        </div>
        {summary.recentTransactions.length === 0 ? (
          <EmptyState
            illustration="transactions"
            icon={<MaterialIcon name="receipt_long" size={20} />}
            title="No transactions recorded"
            description="Log your first income or expense to populate analytics and insights."
            actionLabel="Log First Entry"
            onAction={() => setQuickAddOpen(true)}
          />
        ) : (
          <Table
            rows={summary.recentTransactions.slice(0, 8)}
            getRowKey={(row) => row.id}
            columns={[
              {
                key: "desc",
                header: "Entry",
                render: (tx) => (
                  <div className="flex items-center gap-3">
                    <CategoryIcon category={tx.category} />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[var(--ea-ink)]">
                        {tx.description || tx.category}
                      </p>
                      <p className="text-xs text-[var(--ea-ink-muted)]">{tx.category}</p>
                    </div>
                  </div>
                ),
              },
              {
                key: "category",
                header: "Category",
                render: (tx) => <Badge tone="neutral">{tx.category}</Badge>,
              },
              {
                key: "trend",
                header: "Trend",
                render: (tx) => {
                  const pts = summary.periodTransactions
                    .filter((item) => item.category === tx.category)
                    .sort((a, b) => a.date.localeCompare(b.date))
                    .map((item) => item.amount);
                  if (pts.length < 2) return null;
                  return (
                    <Sparkline
                      values={pts}
                      tone={tx.type === "earning" ? "emerald" : "rose"}
                      deltaTint
                      tooltip
                      width={64}
                      height={18}
                      currency={activeCurrency}
                    />
                  );
                },
              },
              {
                key: "date",
                header: "Date",
                render: (tx) => <span className="text-xs text-[var(--ea-ink-muted)] tabular-nums">{tx.date}</span>,
              },
              {
                key: "amount",
                header: "Amount",
                align: "right",
                render: (tx) => (
                  <div className="text-right">
                    <span
                      className={
                        tx.type === "earning"
                          ? "font-semibold text-[var(--ea-emerald-text)] tabular-nums"
                          : "font-semibold text-[var(--ea-rose-text)] tabular-nums"
                      }
                    >
                      {tx.type === "earning" ? "+" : "−"}
                      <PrivacyAmount amount={tx.amount} currency={tx.currency} />
                    </span>
                    {tx.originalCurrency !== tx.currency ? (
                      <p className="text-[11px] text-[var(--ea-ink-muted)] tabular-nums">
                        Orig: <Money value={tx.originalAmount} currency={tx.originalCurrency} />
                      </p>
                    ) : null}
                  </div>
                ),
              },
            ]}
          />
        )}
      </PageSection>
    ),
  };

  const drillTransactions = drillCategory
    ? summary.periodTransactions.filter((t) => t.category === drillCategory)
    : [];

  return (
    <PageIntro>
      {!user ? (
        <GuestGuard actionLabel="Sign in to sync your personal ledger, budgets, and AI insights">
          <></>
        </GuestGuard>
      ) : null}

      <PageSection stage="header">
        <PageHeader
          eyebrow={`${headerMeta.today} · Scope: ${selectedMonth}`}
          title={`${headerMeta.greeting}, ${firstName}`}
          subtitle={`Liquid accounts, period cash flow, and net worth trajectory in ${activeCurrency}.`}
          actions={
            <>
              <select
                aria-label="Select month"
                value={selectedMonth}
                onChange={(e) => {
                  setSelectedMonth(e.target.value);
                  if (period !== "this_month" && period !== "quarter" && period !== "year") {
                    setPeriod("this_month");
                  }
                }}
                className="h-10 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-3 text-xs font-semibold text-[var(--ea-ink)] focus:outline-none focus:border-primary focus:shadow-[var(--ea-focus-ring)] cursor-pointer"
              >
                {monthOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <SegmentedControl
                layoutId="dash-period"
                value={period}
                onChange={setPeriod}
                options={[
                  { value: "this_month", label: "Month" },
                  { value: "week", label: "Week" },
                  { value: "biweek", label: "Bi-Week" },
                  { value: "quarter", label: "Quarter" },
                  { value: "year", label: "Year" },
                  { value: "custom", label: "Custom" },
                ]}
              />

              <Button
                size="sm"
                variant={reorderMode ? "primary" : "secondary"}
                onClick={() => setReorderMode((r) => !r)}
                leftIcon={<MaterialIcon name="drag_indicator" size={20} />}
              >
                {reorderMode ? "Done Reorder" : "Reorder"}
              </Button>

              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setDraftLayout(savedPrefs.widgets);
                  setDraftDensity(savedPrefs.density);
                  setCustomizeOpen(true);
                }}
                leftIcon={<AppIcon name="tune" size={20} />}
              >
                Customize
              </Button>
            </>
          }
        />
      </PageSection>

      {period === "custom" ? (
        <Card padding="sm">
          <DateRangePicker value={customRange} onChange={setCustomRange} />
        </Card>
      ) : null}

      {error ? (
        <SurfaceErrorState
          message={error instanceof Error ? error.message : "Failed to load dashboard telemetry"}
          onRetry={() => void mutate()}
        />
      ) : (
        <>
          {isZeroWorkspace ? (
            <ZeroDataOnboardingCard
              hasAccounts={summary.accounts.length > 0}
              hasTransactions={summary.periodTransactions.length > 0}
              hasBudgets={summary.budgets.length > 0}
              onQuickAdd={() => setQuickAddOpen(true)}
            />
          ) : null}

          <ChartSyncProvider>
            <LayoutGroup id="dashboard-drill">
              <Reorder.Group
                axis="y"
                values={visibleKeys}
                onReorder={handleInlineReorder}
                className={activeDensity === "compact" ? "space-y-4" : "space-y-8"}
              >
                {visibleItems.map((item) => (
                  <DashboardWidgetSlot
                    key={item.key}
                    itemKey={item.key}
                    label={item.label}
                    reorderMode={reorderMode}
                    enabled={enabled}
                    onDragFinish={() => {
                      void saveWidgetLayout(latestLayoutRef.current, activeDensity, false);
                    }}
                  >
                    {widgets[item.key]}
                  </DashboardWidgetSlot>
                ))}
              </Reorder.Group>

              <QuickAddModal
                open={quickAddOpen}
                onClose={() => setQuickAddOpen(false)}
                onCreated={() => mutate()}
              />

              <BottomSheet
                open={Boolean(drillCategory)}
                onClose={() => setDrillCategory(null)}
                contentLayoutId={drillCategory ? `ea-donut-drill-${drillCategory}` : undefined}
                title={drillCategory ? `${drillCategory} Breakdown` : undefined}
                subtitle={`${drillTransactions.length} transactions in selected period`}
              >
                <div className="space-y-2.5">
                  {drillTransactions.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[var(--ea-ink-muted)]">
                      No entries found in {drillCategory} for this window.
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
                        <div className="text-right">
                          <span className="font-semibold tabular-nums">
                            <Money value={tx.amount} currency={tx.currency} />
                          </span>
                          {tx.originalCurrency !== tx.currency ? (
                            <p className="text-[11px] text-[var(--ea-ink-muted)] tabular-nums">
                              <Money value={tx.originalAmount} currency={tx.originalCurrency} />
                            </p>
                          ) : null}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </BottomSheet>
            </LayoutGroup>
          </ChartSyncProvider>
        </>
      )}

      {/* Right-Side Spring Customize Sheet with Drag Handles */}
      <AnimatePresence>
        {customizeOpen ? (
          <div
            className="fixed inset-0 z-50 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label={t("dashboard.customizeTitle")}
          >
            <motion.div
              initial={enabled ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              exit={enabled ? { opacity: 0 } : { opacity: 0 }}
              transition={
                enabled
                  ? { duration: MOTION.durations.small, ease: MOTION.easings.standard }
                  : INSTANT_TRANSITION
              }
              onClick={() => setCustomizeOpen(false)}
              className="fixed inset-0 bg-[var(--ea-scrim)] backdrop-blur-[8px]"
            />

            <motion.aside
              initial={enabled ? { x: "100%" } : false}
              animate={{ x: 0, opacity: 1 }}
              exit={enabled ? { x: "100%" } : { opacity: 0 }}
              transition={enabled ? SPRINGS.gentle : INSTANT_TRANSITION}
              className="relative z-10 h-full w-full max-w-md ea-surface-elevated border-l border-[var(--ea-border-strong)] p-6 flex flex-col justify-between gap-5 overflow-y-auto"
            >
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-4 border-b border-[var(--ea-divider)] pb-4">
                  <div className="space-y-1">
                    <h2 className="font-heading text-lg font-semibold text-[var(--ea-ink)]">
                      {t("dashboard.customizeTitle")}
                    </h2>
                    <p className="text-xs text-[var(--ea-ink-muted)]">
                      {t("dashboard.customizeSubtitle")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCustomizeOpen(false)}
                    aria-label="Close customize sheet"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)] hover:bg-[var(--ea-surface-hover)] cursor-pointer"
                  >
                    <MaterialIcon name="close" size={20} />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-3.5 py-2.5">
                  <div>
                    <p className="text-xs font-semibold text-[var(--ea-ink)]">Grid density</p>
                    <p className="text-[11px] text-[var(--ea-ink-muted)]">
                      Adjust vertical rhythm across dashboard bands
                    </p>
                  </div>
                  <SegmentedControl
                    layoutId="dash-density"
                    value={activeDensity}
                    onChange={(next) => setDraftDensity(next)}
                    options={[
                      { value: "comfortable", label: "Comfortable" },
                      { value: "compact", label: "Compact" },
                    ]}
                  />
                </div>

                <Reorder.Group
                  axis="y"
                  values={activeLayout.map((item) => item.key)}
                  onReorder={(newKeys) => {
                    const byKey = new Map(activeLayout.map((w) => [w.key, w]));
                    setDraftLayout(
                      newKeys
                        .map((k) => byKey.get(k))
                        .filter((item): item is (typeof DEFAULT_WIDGET_ORDER)[number] => Boolean(item))
                    );
                  }}
                  className="space-y-2.5"
                >
                  {activeLayout.map((item, idx) => (
                    <Reorder.Item
                      key={item.key}
                      value={item.key}
                      layout={enabled ? "position" : undefined}
                      transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                      className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-3.5 py-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          aria-hidden="true"
                          className="cursor-grab text-[var(--ea-ink-muted)] active:cursor-grabbing"
                          title="Drag to reorder"
                        >
                          <MaterialIcon name="drag_indicator" size={20} />
                        </span>
                        <Toggle
                          checked={item.visible}
                          onChange={(checked) => {
                            const next = activeLayout.map((w) =>
                              w.key === item.key ? { ...w, visible: checked } : w
                            );
                            setDraftLayout(next);
                          }}
                          label={item.label}
                        />
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveWidget(idx, -1)}
                          aria-label={`Move ${item.label} up`}
                          className="rounded-[var(--ea-radius-sm)] p-1.5 text-[var(--ea-ink-muted)] hover:bg-[var(--ea-surface-hover)] disabled:opacity-30 cursor-pointer"
                        >
                          <MaterialIcon name="arrow_upward" size={20} />
                        </button>
                        <button
                          type="button"
                          disabled={idx === activeLayout.length - 1}
                          onClick={() => moveWidget(idx, 1)}
                          aria-label={`Move ${item.label} down`}
                          className="rounded-[var(--ea-radius-sm)] p-1.5 text-[var(--ea-ink-muted)] hover:bg-[var(--ea-surface-hover)] disabled:opacity-30 cursor-pointer"
                        >
                          <MaterialIcon name="arrow_downward" size={20} />
                        </button>
                      </div>
                    </Reorder.Item>
                  ))}
                </Reorder.Group>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-[var(--ea-divider)] pt-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setDraftLayout(DEFAULT_WIDGET_ORDER);
                    setDraftDensity("comfortable");
                  }}
                >
                  Reset Default
                </Button>
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setCustomizeOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    sheen
                    loading={savingLayout}
                    onClick={() => saveWidgetLayout(activeLayout, activeDensity, true)}
                  >
                    Save Layout
                  </Button>
                </div>
              </div>
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>
    </PageIntro>
  );
}
