"use client";

import { memo, Suspense, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { AnimatePresence, LayoutGroup, motion, Reorder, useDragControls } from "framer-motion";
import { useAppCore } from "@/contexts/AppContext";
import { prepareCategoryDonutSeries, formatChartTimeSeriesLabels } from "@/lib/chart-format";
import { apiFetch } from "@/lib/client-api";
import { getMonthDropdownOptions, toIsoDate, toMonthKey, type DashboardPeriod } from "@/lib/dateUtils";
import { deltaSemantics } from "@/lib/finance-math";
import { buildGuestPreviewSummary } from "@/lib/guest-preview";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { DashboardSummary } from "@/lib/types";
import { Sparkline } from "@/components/charts/Sparkline";
import { ChartSyncProvider } from "@/components/charts/kit";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { EmptyState } from "@/components/ui/EmptyState";
import { MaterialIcon, AppIcon } from "@/components/ui/Icon";
import { Money } from "@/components/ui/Money";
import { useCursorTilt } from "@/components/ui/motion-primitives";
import { MotionTabPanel } from "@/components/ui/MotionList";
import { OdometerNumber } from "@/components/ui/OdometerNumber";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { PrivacyAmount } from "@/components/ui/PrivacyAmount";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { ChartCardSkeleton, DashboardSkeleton, Skeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/ui/StatCard";
import { SurfaceState } from "@/components/ui/SurfaceState";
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
  labels,
  enabled,
  currency,
}: {
  values: ReadonlyArray<number>;
  labels?: ReadonlyArray<string>;
  enabled: boolean;
  currency: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [measuredWidth, setMeasuredWidth] = useState(680);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      if (w >= 200) setMeasuredWidth(Math.round(w));
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={wrapRef} className="w-full min-w-0">
      <Sparkline
        values={values}
        labels={labels}
        tone="primary"
        width={measuredWidth}
        height={60}
        showReferenceLine
        deltaTint
        tooltip
        animate={enabled}
        currency={currency}
        className="w-full block"
      />
    </div>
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
  if (!reorderMode) {
    return <div className="relative">{children}</div>;
  }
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
      {children}
    </Reorder.Item>
  );
}

const IntelligenceHubCard = memo(function IntelligenceHubCard({
  activeCurrency,
  rates,
  growthInsights,
  forecastLabel,
  refreshLabel,
}: {
  activeCurrency: string;
  rates: Record<string, number>;
  growthInsights: ReadonlyArray<string>;
  forecastLabel: string;
  refreshLabel: string;
}) {
  const [hubTab, setHubTab] = useState<"rates" | "news" | "growth">("rates");
  const [hubDir, setHubDir] = useState<1 | -1>(1);
  const [liveRates, setLiveRates] = useState<Record<string, number> | null>(null);
  const [refreshingRates, setRefreshingRates] = useState(false);
  const ratePairs = useMemo(
    () => ["USD", "EUR", "GBP", "INR", "SGD", "AED"].filter((c) => c !== activeCurrency),
    [activeCurrency]
  );
  const effectiveRates = liveRates ?? rates;
  const baseUsdRate = effectiveRates[activeCurrency] ?? 1;

  async function handleRefreshRates() {
    setRefreshingRates(true);
    try {
      const res = await fetch("/api/rates");
      const json = (await res.json()) as { ok?: boolean; data?: { rates?: Record<string, number> } };
      if (json.ok && json.data?.rates) {
        setLiveRates(json.data.rates);
      }
    } catch {
      // Preserve last known rates cleanly
    } finally {
      setRefreshingRates(false);
    }
  }

  return (
    <Card tier="sunken" className="lg:col-span-5">
      <CardHeader
        title="Intelligence Hub"
        subtitle="Live FX desk, macro brief & signals"
        action={
          <Tabs
            layoutId="intel-hub-tabs"
            value={hubTab}
            onChange={(nextTab) => {
              const order = ["rates", "news", "growth"] as const;
              setHubDir(order.indexOf(nextTab) >= order.indexOf(hubTab) ? 1 : -1);
              setHubTab(nextTab);
            }}
            items={[
              { id: "rates", label: "Rates" },
              { id: "news", label: "News" },
              { id: "growth", label: "Growth" },
            ]}
          />
        }
      />
      <div className="mt-4 overflow-hidden">
        <MotionTabPanel panelKey={hubTab} direction={hubDir} className="space-y-3">
          {hubTab === "rates" ? (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-3">
                {ratePairs.map((code) => {
                  const targetUsdRate = effectiveRates[code] ?? 1;
                  const cross = baseUsdRate / targetUsdRate;
                  const inverse = cross > 0 ? 1 / cross : 0;
                  const isStrongerUnit = cross >= 1;
                  return (
                    <div
                      key={code}
                      className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="ea-eyebrow text-[var(--ea-ink-muted)]">
                          1 {code} → {activeCurrency}
                        </span>
                        <span
                          className={cn(
                            "text-[11px] font-semibold tabular-nums",
                            isStrongerUnit ? "text-[var(--ea-emerald-text)]" : "text-[var(--ea-ink-muted)]"
                          )}
                          title={`Spot cross rate: 1 ${activeCurrency} = ${inverse.toFixed(4)} ${code}`}
                        >
                          {isStrongerUnit ? "↗" : "↘"} Spot
                        </span>
                      </div>
                      <p className="mt-1 font-heading text-base font-bold tabular-nums text-[var(--ea-ink)]">
                        <OdometerNumber value={cross} currency={activeCurrency} />
                      </p>
                      <p className="mt-0.5 text-[10px] tabular-nums text-[var(--ea-ink-muted)]">
                        1 {activeCurrency} = {inverse >= 1 ? inverse.toFixed(2) : inverse.toFixed(4)} {code}
                      </p>
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] text-[var(--ea-ink-muted)]">
                  Live mid-market spot cross rates (7-day FX history not stored locally).
                </p>
                <IconButton
                  label={refreshLabel}
                  loading={refreshingRates}
                  onClick={() => void handleRefreshRates()}
                  className="h-7 w-7 text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)]"
                >
                  <AppIcon name="refresh" size={16} />
                </IconButton>
              </div>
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
              {growthInsights.map((line, i) => (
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
                  Open {forecastLabel} →
                </Link>
              </div>
            </div>
          )}
        </MotionTabPanel>
      </div>
    </Card>
  );
});

const NetWorthTrajectoryCard = memo(function NetWorthTrajectoryCard({
  timeline,
  activeCurrency,
}: {
  timeline: DashboardSummary["netWorthTimeline"];
  activeCurrency: string;
}) {
  return (
    <Card tier="standard" className="lg:col-span-8">
      <CardHeader
        title="Net Worth Trajectory"
        subtitle={`in ${activeCurrency} — historical position with ±8% projection runway band`}
        action={<Badge tone="primary">{activeCurrency}</Badge>}
      />
      <div className="mt-4">
        <Suspense fallback={<ChartCardSkeleton />}>
          <NetWorthForecastChart
            data={timeline}
            currency={activeCurrency}
            defaultRange="1Y"
          />
        </Suspense>
      </div>
    </Card>
  );
});

export default function DashboardPage() {
  const router = useRouter();
  const { enabled } = useMotionSafe();
  const { user, loadingUser, currency, rates, refreshUser, t } = useAppCore();
  const currentMonth = toMonthKey();
  const todayIso = toIsoDate();

  const [period, setPeriod] = useState<DashboardPeriod>("this_month");
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [customRange, setCustomRange] = useState({
    start: `${currentMonth}-01`,
    end: todayIso,
  });
  const heroTilt = useCursorTilt({ maxDeg: 3 });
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

  const rawFirst = user ? user.name.trim().split(/\s+/)[0] : "Member";
  const isPlaceholderTestName = !rawFirst || /^test(?:ing|er|user|account|\d|_|-)*$/i.test(rawFirst);
  const greetingTitle = isPlaceholderTestName
    ? headerMeta.greeting
    : `${headerMeta.greeting}, ${rawFirst}`;

  const summary = useMemo(
    () =>
      user && data
        ? data
        : buildGuestPreviewSummary(currency, selectedMonth, period, customRange),
    [user, data, currency, selectedMonth, period, customRange]
  );
  const cashFlow6m = useMemo(
    () =>
      summary.monthlyTrends.slice(-6).map((m) => ({
        label: m.month,
        income: m.income,
        expense: m.expense,
      })),
    [summary.monthlyTrends]
  );
  const categoryTrendMap = useMemo(() => {
    const grouped = new Map<string, Array<{ date: string; amount: number }>>();
    for (const item of summary.periodTransactions) {
      const arr = grouped.get(item.category);
      if (arr) arr.push({ date: item.date, amount: item.amount });
      else grouped.set(item.category, [{ date: item.date, amount: item.amount }]);
    }
    const result = new Map<string, { values: number[]; labels: string[] }>();
    for (const [cat, entries] of grouped) {
      entries.sort((a, b) => a.date.localeCompare(b.date));
      result.set(cat, {
        values: entries.map((e) => e.amount),
        labels: entries.map((e) => e.date),
      });
    }
    return result;
  }, [summary.periodTransactions]);
  const trendLabels = useMemo(
    () =>
      formatChartTimeSeriesLabels(
        summary.monthlyTrends.map((m) => m.month),
        "month"
      ),
    [summary.monthlyTrends]
  );
  const recentTxRows = useMemo(
    () => summary.recentTransactions.slice(0, 8),
    [summary.recentTransactions]
  );
  const growthInsights = useMemo(
    () =>
      insightsData?.configured && insightsData.insights.length
        ? insightsData.insights
        : summary.insights.map((ins) => `${ins.title}: ${ins.detail}`),
    [insightsData, summary.insights]
  );

  const isDataPending = loadingUser || (user && isLoading && !data && !error);

  const activeCurrency = summary.currency;
  const visibleMap = new Map(activeLayout.map((w) => [w.key, w.visible]));
  const visibleItems = activeLayout.filter((item) => visibleMap.get(item.key) !== false);
  const visibleKeys = visibleItems.map((item) => item.key);

  const isZeroWorkspace =
    Boolean(user && data) &&
    summary.netWorth === 0 &&
    summary.liquidCash === 0 &&
    summary.monthlyIncome === 0 &&
    summary.monthlyExpense === 0 &&
    summary.periodTransactions.length === 0 &&
    summary.budgets.length === 0;

  const formatDelta = (pct: number) => `${pct >= 0 ? "+" : ""}${pct}% vs prev`;
  const nwSem = deltaSemantics("networth", summary.deltas.netWorthPct, "previous snapshot");
  const incSem = deltaSemantics("income", summary.deltas.incomePct);
  const expSem = deltaSemantics("expense", summary.deltas.expensePct);
  const savSem = deltaSemantics("savings", summary.deltas.netSavingsPct);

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

  const widgets: Record<WidgetKey, React.ReactNode> = {
    kpis: (
      <PageSection key="kpis" stage="kpi" className="space-y-[var(--space-6)]">
        {/* ONE Hero: Consolidated Net Worth / Total Balance Banner (Tier: Hero) */}
        <motion.div
          style={heroTilt.tiltStyle}
          {...heroTilt.handlers}
          className="relative"
        >
          <Card tier="hero" className="relative overflow-hidden">
            {heroTilt.active ? (
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10 rounded-[var(--ea-radius-hero)]"
                animate={{ opacity: heroTilt.hovered ? 1 : 0 }}
                transition={{ duration: MOTION.durations.small, ease: MOTION.easings.standard }}
                style={{ background: heroTilt.glareBackground }}
              />
            ) : null}
            <div className="relative z-10 space-y-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-2 min-w-0 flex-1">
                  <p className="text-xs font-medium text-[var(--ea-ink-secondary)]">
                    {greetingTitle}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      title={t("dashboard.heroNetWorthExplain")}
                      className="ea-eyebrow text-[var(--ea-primary-text)] cursor-help"
                    >
                      {t("dashboard.heroNetWorth")}
                    </span>
                    <Badge tone={nwSem.tone} title={nwSem.title}>
                      {summary.deltas.netWorthPct >= 0 ? "+" : ""}
                      {summary.deltas.netWorthPct}% {t("dashboard.heroDeltaHint")}
                    </Badge>
                  </div>
                  <AnimatedCounter
                    value={summary.netWorth}
                    currency={activeCurrency}
                    className="font-heading text-[length:calc(var(--text-title)*1.25)] leading-[1.08] font-bold tracking-[-0.03em] text-[var(--ea-ink)] block"
                  />
                  <p className="text-[length:var(--text-small)] text-[var(--ea-ink-secondary)] tabular-nums">
                    {summary.accounts.length} {t("dashboard.heroAccountsLabel")} · {t("dashboard.kpiLiquid")}:{" "}
                    <span className="font-semibold text-[var(--ea-ink)]">
                      <PrivacyAmount amount={summary.liquidCash} currency={activeCurrency} />
                    </span>{" "}
                    · {summary.periodLabel}
                  </p>
                </div>

                <div className="flex sm:flex-col items-baseline sm:items-end justify-between gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--ea-divider)] sm:text-right">
                  <div>
                    <span className="ea-eyebrow text-[var(--ea-ink-muted)] block">
                      Savings Rate
                    </span>
                    <AnimatedCounter
                      value={summary.savingsRate}
                      decimals={1}
                      suffix="%"
                      className="font-heading text-[length:var(--text-title)] font-bold tabular-nums text-[var(--ea-emerald-text)] block"
                    />
                  </div>
                  <Link
                    href="/networth"
                    className="text-xs font-semibold text-[var(--ea-primary-text)] hover:underline whitespace-nowrap"
                  >
                    Inspect balance sheet →
                  </Link>
                </div>
              </div>

              <div className="pt-4 border-t border-[var(--ea-divider)] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--ea-ink-muted)]">
                  <span className="ea-eyebrow text-[var(--ea-ink-muted)]">
                    12-Month Net Worth Trajectory
                  </span>
                  <span>{t("dashboard.heroNetWorthExplain")}</span>
                </div>
                <NetWorthHeroSparkline
                  values={summary.sparklines.netWorth}
                  labels={trendLabels.slice(-summary.sparklines.netWorth.length)}
                  enabled={enabled}
                  currency={activeCurrency}
                />
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Three Supporting Metrics Strip (Visually quieter reduced tier below Hero) */}
        <div className="grid grid-cols-1 gap-[var(--space-4)] sm:grid-cols-3">
          <StatCard
            compact
            label={t("dashboard.kpiIncome")}
            value={summary.monthlyIncome}
            currency={activeCurrency}
            delta={formatDelta(summary.deltas.incomePct)}
            deltaTone={incSem.tone}
            deltaArrow={incSem.arrow}
            deltaTitle={incSem.title}
            iconTone="emerald"
            icon={<AppIcon name="trending_up" size={16} />}
            sparkline={summary.sparklines.income}
            sparklineLabels={trendLabels.slice(-summary.sparklines.income.length)}
            sparklineTone="emerald"
          />
          <StatCard
            compact
            label={t("dashboard.kpiExpense")}
            value={summary.monthlyExpense}
            currency={activeCurrency}
            delta={formatDelta(summary.deltas.expensePct)}
            deltaTone={expSem.tone}
            deltaArrow={expSem.arrow}
            deltaTitle={expSem.title}
            iconTone="rose"
            icon={<AppIcon name="credit_card" size={16} />}
            sparkline={summary.sparklines.expense}
            sparklineLabels={trendLabels.slice(-summary.sparklines.expense.length)}
            sparklineTone="rose"
          />
          <StatCard
            compact
            label={t("dashboard.kpiSavings")}
            value={summary.netSavings}
            currency={activeCurrency}
            delta={formatDelta(summary.deltas.netSavingsPct)}
            deltaTone={savSem.tone}
            deltaArrow={savSem.arrow}
            deltaTitle={savSem.title}
            iconTone={savSem.tone === "rose" ? "rose" : savSem.tone === "amber" ? "amber" : "primary"}
            icon={<AppIcon name="savings" size={16} />}
            sparkline={summary.sparklines.netSavings}
            sparklineLabels={trendLabels.slice(-summary.sparklines.netSavings.length)}
            sparklineTone={savSem.tone === "rose" ? "rose" : savSem.tone === "amber" ? "amber" : "emerald"}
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
              subtitle={`in ${activeCurrency}, last 12 months — interactive series toggles & hover crosshair`}
              action={<Badge tone="primary">{summary.periodLabel}</Badge>}
            />
            <div className="mt-4">
              <Suspense fallback={<ChartCardSkeleton />}>
                <SpendingTrendsAreaChart
                  data={summary.monthlyTrends}
                  dailyActivity={summary.dailyActivity}
                  currency={activeCurrency}
                />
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
                  data={cashFlow6m}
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
        <NetWorthTrajectoryCard
          timeline={summary.netWorthTimeline}
          activeCurrency={activeCurrency}
        />

        <Card tier="sunken" className="lg:col-span-4">
          <CardHeader
            title="Category Allocation"
            subtitle="Top 5 categories + Other — select any slice or row to inspect"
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
      <PageSection key="alerts_hub" stage="section" scrollReveal className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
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

        <IntelligenceHubCard
          activeCurrency={activeCurrency}
          rates={rates}
          growthInsights={growthInsights}
          forecastLabel={t("nav.forecast")}
          refreshLabel={t("dashboard.refreshRates")}
        />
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
            rows={recentTxRows}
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
                  const series = categoryTrendMap.get(tx.category);
                  if (!series || series.values.length < 2) return null;
                  return (
                    <Sparkline
                      values={series.values}
                      labels={series.labels}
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

  const topFiveCats = new Set(
    prepareCategoryDonutSeries(summary.categoryBreakdown, 5)
      .filter((s) => s.category !== "Other")
      .map((s) => s.category)
  );
  const drillTransactions = drillCategory
    ? drillCategory === "Other"
      ? summary.periodTransactions.filter((t) => !topFiveCats.has(t.category))
      : summary.periodTransactions.filter((t) => t.category === drillCategory)
    : [];

  return (
    <PageIntro>
      {!user && !loadingUser ? (
        <GuestGuard actionLabel="Sign in to sync your personal ledger, budgets, and AI insights">
          <></>
        </GuestGuard>
      ) : null}

      <PageSection stage="header">
        <PageHeader
          eyebrow={headerMeta.today}
          title={t("nav.dashboard")}
          subtitle={`Monitor accounts, cash flow, and net worth trajectory in ${activeCurrency}.`}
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
                className="ea-focus-outline h-10 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-3 text-xs font-semibold text-[var(--ea-ink)] focus:outline-none focus:border-primary cursor-pointer transition-colors duration-[var(--duration-hover)]"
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
        <div role="region" aria-label="Custom date range">
          <Card padding="sm">
            <DateRangePicker value={customRange} onChange={setCustomRange} autoFocusStart />
          </Card>
        </div>
      ) : null}

      <SurfaceState
        loading={Boolean(isDataPending)}
        error={error}
        onRetry={() => void mutate()}
        skeleton={<DashboardSkeleton />}
      >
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
              {reorderMode ? (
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
              ) : (
                <div className={activeDensity === "compact" ? "space-y-4" : "space-y-8"}>
                  {visibleItems.map((item) => (
                    <div key={item.key} className="relative">
                      {widgets[item.key]}
                    </div>
                  ))}
                </div>
              )}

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
      </SurfaceState>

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
              exit={
                enabled
                  ? {
                    opacity: 0,
                    transition: { duration: MOTION.durations.exitFeedback, ease: MOTION.easings.standard },
                  }
                  : { opacity: 0 }
              }
              transition={
                enabled
                  ? { duration: MOTION.durations.backdrop, ease: MOTION.easings.standard }
                  : INSTANT_TRANSITION
              }
              onClick={() => setCustomizeOpen(false)}
              className={cn(
                "fixed inset-0 bg-[var(--ea-scrim)]",
                enabled && "backdrop-blur-[5px]"
              )}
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
                  <IconButton
                    label="Close customize sheet"
                    tooltipSide="bottom"
                    onClick={() => setCustomizeOpen(false)}
                    className="h-9 w-9 shrink-0 text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)]"
                  >
                    <MaterialIcon name="close" size={20} />
                  </IconButton>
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
                        <IconButton
                          label={`Move ${item.label} up`}
                          disabled={idx === 0}
                          onClick={() => moveWidget(idx, -1)}
                          className="h-8 w-8 text-[var(--ea-ink-muted)]"
                        >
                          <MaterialIcon name="arrow_upward" size={20} />
                        </IconButton>
                        <IconButton
                          label={`Move ${item.label} down`}
                          disabled={idx === activeLayout.length - 1}
                          onClick={() => moveWidget(idx, 1)}
                          className="h-8 w-8 text-[var(--ea-ink-muted)]"
                        >
                          <MaterialIcon name="arrow_downward" size={20} />
                        </IconButton>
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
