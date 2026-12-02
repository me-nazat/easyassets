"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import type { BlockDescriptor } from "@/blocks";
import { useAppCore } from "@/contexts/AppContext";
import { prepareCategoryDonutSeries, formatChartTimeSeriesLabels } from "@/lib/chart-format";
import { deriveHealthRadarPillars } from "@/lib/diagram-data";
import { apiFetch } from "@/lib/client-api";
import { formatCurrency } from "@/lib/currency";
import { getMonthDropdownOptions, toIsoDate, toMonthKey, type DashboardPeriod } from "@/lib/dateUtils";
import { deltaSemantics } from "@/lib/finance-math";
import { buildGuestPreviewSummary } from "@/lib/guest-preview";
import type { DashboardSummary } from "@/lib/types";
import { toast } from "@/components/ui/Toast";

export type WidgetKey =
  | "kpis"
  | "trends_health"
  | "networth_categories"
  | "heatmap"
  | "alerts_hub"
  | "recent";

export const DEFAULT_WIDGET_ORDER: Array<{ key: WidgetKey; label: string; visible: boolean }> = [
  { key: "kpis", label: "Net Worth Banner & 4-Up KPIs", visible: true },
  { key: "trends_health", label: "Spending Trends & Health Score", visible: true },
  { key: "networth_categories", label: "Net Worth Forecast & Category Mix", visible: true },
  { key: "heatmap", label: "365-Day Cash Flow Heatmap", visible: true },
  { key: "alerts_hub", label: "Budget Guardrails & Intelligence Hub", visible: true },
  { key: "recent", label: "Recent Ledger Transactions", visible: true },
];

export type DashboardDensity = "comfortable" | "compact";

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

export function useDashboardPage() {
  const router = useRouter();
  const { user, loadingUser, currency, rates, refreshUser, t } = useAppCore();
  const currentMonth = toMonthKey();
  const todayIso = toIsoDate();

  const [period, setPeriod] = useState<DashboardPeriod>("this_month");
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [customRange, setCustomRange] = useState({ start: `${currentMonth}-01`, end: todayIso });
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
    const params = new URLSearchParams({ period, month: selectedMonth, currency });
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
  const greetingTitle = isPlaceholderTestName ? headerMeta.greeting : `${headerMeta.greeting}, ${rawFirst}`;

  const summary = useMemo(
    () => (user && data ? data : buildGuestPreviewSummary(currency, selectedMonth, period, customRange)),
    [user, data, currency, selectedMonth, period, customRange]
  );

  const cashFlow6m = useMemo(
    () => summary.monthlyTrends.slice(-6).map((m) => ({ label: m.month, income: m.income, expense: m.expense })),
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
      result.set(cat, { values: entries.map((e) => e.amount), labels: entries.map((e) => e.date) });
    }
    return result;
  }, [summary.periodTransactions]);

  const trendLabels = useMemo(
    () => formatChartTimeSeriesLabels(summary.monthlyTrends.map((m) => m.month), "month"),
    [summary.monthlyTrends]
  );

  const recentTxRows = useMemo(() => summary.recentTransactions.slice(0, 8), [summary.recentTransactions]);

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

  const topFiveCats = new Set(
    prepareCategoryDonutSeries(summary.categoryBreakdown, 5)
      .filter((s) => s.category !== "Other")
      .map((s) => s.category)
  );
  const drillTransactions = drillCategory
    ? drillCategory === "Other"
      ? summary.periodTransactions.filter((item) => !topFiveCats.has(item.category))
      : summary.periodTransactions.filter((item) => item.category === drillCategory)
    : [];

  const descriptors = useMemo<BlockDescriptor[]>(() => {
    const firstAcct = summary.accounts[0];
    const hb = summary.healthBreakdown;
    const nwSeries = summary.monthlyTrends.slice(-6).map((m) => ({ label: m.month, value: m.income - m.expense }));
    const areaSeries = summary.monthlyTrends.slice(-6).map((m) => ({ label: m.month, amount: Math.max(0, m.income - m.expense) }));

    return [
      {
        id: "figure",
        analyticsId: "dash-networth-figure",
        props: {
          label: t("dashboard.heroNetWorth"),
          value: summary.netWorth,
          currency: activeCurrency,
          delta: formatDelta(summary.deltas.netWorthPct),
          deltaTone: nwSem.tone,
          hint: `${summary.accounts.length} ${t("dashboard.heroAccountsLabel")}`,
          sparkline: summary.sparklines.netWorth,
        },
      },
      {
        id: "grid",
        analyticsId: "dash-kpi-grid",
        props: {
          columns: 4,
          items: [
            { id: "nw", label: "Liquid Cash", value: formatCurrency(summary.liquidCash, activeCurrency), hint: `${summary.accounts.length} active` },
            { id: "inc", label: t("dashboard.kpiIncome"), value: formatCurrency(summary.monthlyIncome, activeCurrency), hint: formatDelta(summary.deltas.incomePct) },
            { id: "exp", label: t("dashboard.kpiExpense"), value: formatCurrency(summary.monthlyExpense, activeCurrency), hint: formatDelta(summary.deltas.expensePct) },
            { id: "sav", label: t("dashboard.kpiSavings"), value: formatCurrency(summary.netSavings, activeCurrency), hint: `${summary.savingsRate}% rate` },
          ],
        },
      },
      {
        id: "gather",
        analyticsId: "dash-liquidity-gather",
        props: {
          title: "Consolidated Account Balances",
          sources:
            summary.accounts.length > 0
              ? summary.accounts.slice(0, 3).map((a) => ({
                  label: a.name,
                  amount: formatCurrency(a.balance, a.currency),
                }))
              : undefined,
          totalLabel: t("dashboard.kpiLiquid"),
          totalValue: formatCurrency(summary.liquidCash, activeCurrency),
        },
      },
      {
        id: "measure",
        analyticsId: "dash-runway-measure",
        props: {
          label: "Savings Retention Ratio",
          valueLabel: `${summary.savingsRate}%`,
          deltaLabel: formatDelta(summary.deltas.netSavingsPct),
          percent: Math.min(100, Math.max(0, Math.round(summary.savingsRate))),
        },
      },
      {
        id: "hover-card",
        analyticsId: "dash-account-hover",
        props: {
          triggerLabel: firstAcct ? `Inspect ${firstAcct.name}` : "Inspect liquidity mix",
          headline: firstAcct ? firstAcct.name : "Consolidated Vault",
          subtitle: firstAcct ? `${firstAcct.type} account` : summary.periodLabel,
          metric: formatCurrency(firstAcct ? firstAcct.balance : summary.liquidCash, activeCurrency),
          detail: `${summary.accounts.length} synced accounts · ${summary.periodLabel}`,
        },
      },
      {
        id: "line-chart",
        analyticsId: "dash-networth-line",
        props: {
          title: "6-Month Net Flow Line",
          subtitle: `Period retained cash in ${activeCurrency}`,
          ...(nwSeries.length >= 2 ? { series: nwSeries } : {}),
          unitPrefix: activeCurrency === "BDT" ? "৳" : `${activeCurrency} `,
        },
      },
      {
        id: "chart-area-gradient",
        analyticsId: "dash-runway-area",
        props: {
          title: "Cumulative Surplus Area",
          subtitle: "Post-expense margin across recent cycles",
          ...(areaSeries.length >= 2 ? { series: areaSeries } : {}),
          unitPrefix: activeCurrency === "BDT" ? "৳" : `${activeCurrency} `,
        },
      },
      {
        id: "chart-radar-dots",
        analyticsId: "dash-resilience-radar",
        props: {
          title: "5-Pillar Financial Radar",
          subtitle: "Interactive pillar breakdown",
          axes: deriveHealthRadarPillars(hb).pillars.map((p) => ({
            axis: p.label,
            score: Math.round(p.normalizedPct),
          })),
        },
      },
      {
        id: "note",
        analyticsId: "dash-advisory-note",
        props: {
          title: "Coach Snapshot",
          body: growthInsights[0] ?? "Keep automated BDT transfers scheduled right after salary deposit.",
          tone: summary.netSavings >= 0 ? "emerald" : "warning",
          actionLabel: "Open Financial Coach",
          actionHref: "/ai-coach",
        },
      },
      {
        id: "toast",
        analyticsId: "dash-toast-feedback",
        props: {
          title: "Dashboard telemetry live",
          description: `Rates & balances reconciled for ${summary.periodLabel}.`,
          buttonLabel: "Send Sync Ping",
          tone: "info",
          showInlineCard: false,
        },
      },
      {
        id: "rows",
        analyticsId: "dash-recent-rows",
        props: {
          rows: recentTxRows.slice(0, 4).map((r) => ({
            id: String(r.id),
            title: r.description || r.category,
            category: r.category,
            date: r.date,
            amount: r.amount,
            type: r.type === "earning" ? ("income" as const) : ("expense" as const),
            account: r.currency,
          })),
        },
      },
      {
        id: "skeleton",
        analyticsId: "dash-skeleton-fallback",
        props: { preset: "kpis", rows: 4 },
      },
    ];
  }, [summary, activeCurrency, t, nwSem.tone, growthInsights, recentTxRows]);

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

  return {
    router,
    user,
    loadingUser,
    currency,
    rates,
    t,
    period,
    setPeriod,
    selectedMonth,
    setSelectedMonth,
    customRange,
    setCustomRange,
    quickAddOpen,
    setQuickAddOpen,
    customizeOpen,
    setCustomizeOpen,
    reorderMode,
    setReorderMode,
    drillCategory,
    setDrillCategory,
    savingLayout,
    headerMeta,
    monthOptions,
    isDataPending,
    error,
    mutate,
    savedPrefs,
    activeLayout,
    setDraftLayout,
    activeDensity,
    setDraftDensity,
    saveCurrentWidgetLayout: () => saveWidgetLayout(latestLayoutRef.current, activeDensity, false),
    greetingTitle,
    summary,
    cashFlow6m,
    categoryTrendMap,
    trendLabels,
    recentTxRows,
    growthInsights,
    activeCurrency,
    visibleItems,
    visibleKeys,
    isZeroWorkspace,
    formatDelta,
    nwSem,
    incSem,
    expSem,
    savSem,
    drillTransactions,
    descriptors,
    saveWidgetLayout,
    handleInlineReorder,
    moveWidget,
  };
}
