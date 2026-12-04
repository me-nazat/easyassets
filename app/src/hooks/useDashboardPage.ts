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
  | "trends_categories"
  | "recent"
  | "heatmap"
  | "alerts_hub";

export const DEFAULT_WIDGET_ORDER: Array<{ key: WidgetKey; label: string; visible: boolean }> = [
  { key: "kpis", label: "Net Savings Hero & KPI Strip", visible: true },
  { key: "trends_categories", label: "Trends, Category Mix & Cash Flow", visible: true },
  { key: "recent", label: "Recent Ledger Transactions", visible: true },
  { key: "heatmap", label: "365-Day Cash Flow Heatmap", visible: true },
  { key: "alerts_hub", label: "Budget Guardrails & Intelligence Hub", visible: true },
];

export type DashboardDensity = "comfortable" | "compact";

interface ParsedDashboardPrefs {
  widgets: typeof DEFAULT_WIDGET_ORDER;
  density: DashboardDensity;
}

const LEGACY_WIDGET_KEY_MAP: Record<string, WidgetKey> = {
  kpis: "kpis",
  trends_categories: "trends_categories",
  trends_health: "trends_categories",
  recent: "recent",
  heatmap: "heatmap",
  alerts_hub: "alerts_hub",
};

const LEGACY_V1_DEFAULT_SEQUENCE = [
  "kpis",
  "trends_health",
  "networth_categories",
  "heatmap",
  "alerts_hub",
  "recent",
];

function getTimeGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return "Good morning";
  if (hr < 17) return "Good afternoon";
  return "Good evening";
}

function isLegacyDefaultSequence(rawKeys: string[]): boolean {
  let cursor = -1;
  let matched = 0;
  for (const key of rawKeys) {
    const idx = LEGACY_V1_DEFAULT_SEQUENCE.indexOf(key);
    if (idx === -1) continue;
    if (idx < cursor) return false;
    cursor = idx;
    matched += 1;
  }
  return matched >= 2 && rawKeys.includes("recent");
}

function normalizeWidgetList(arr: unknown, version?: number): typeof DEFAULT_WIDGET_ORDER {
  if (!Array.isArray(arr)) return DEFAULT_WIDGET_ORDER;
  const byKey = new Map(DEFAULT_WIDGET_ORDER.map((w) => [w.key, w]));
  const rawKeys: string[] = [];
  const visibilityByKey = new Map<WidgetKey, boolean>();
  const orderedKeys: WidgetKey[] = [];

  for (const item of arr) {
    if (!item || typeof item !== "object") continue;
    const rec = item as { key?: string; visible?: boolean };
    if (typeof rec.key !== "string") continue;
    rawKeys.push(rec.key);
    const mapped = LEGACY_WIDGET_KEY_MAP[rec.key];
    if (!mapped || !byKey.has(mapped)) continue;
    if (!visibilityByKey.has(mapped)) {
      orderedKeys.push(mapped);
    }
    visibilityByKey.set(mapped, rec.visible !== false);
  }

  // Upgrade untouched v1 default layouts so Recent Transactions moves above the Heatmap
  if (version !== 2 && isLegacyDefaultSequence(rawKeys)) {
    return DEFAULT_WIDGET_ORDER.map((def) => ({
      ...def,
      visible: visibilityByKey.get(def.key) ?? def.visible,
    }));
  }

  const normalized: typeof DEFAULT_WIDGET_ORDER = [];
  for (const key of orderedKeys) {
    const def = byKey.get(key);
    if (def) {
      normalized.push({ key: def.key, label: def.label, visible: visibilityByKey.get(key) ?? def.visible });
      byKey.delete(key);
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
      const obj = parsed as { version?: unknown; widgets?: unknown; density?: unknown };
      const density: DashboardDensity = obj.density === "compact" ? "compact" : "comfortable";
      const version = typeof obj.version === "number" ? obj.version : undefined;
      return { widgets: normalizeWidgetList(obj.widgets, version), density };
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

  const recentTxRows = useMemo(() => summary.recentTransactions.slice(0, 6), [summary.recentTransactions]);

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
    const netReserveDelta = summary.netWorth - summary.liquidCash;
    const totalBudgetCap = summary.budgets.reduce((sum, b) => sum + b.limit, 0);
    const totalBudgetSpent = summary.budgets.reduce((sum, b) => sum + b.spent, 0);
    const budgetUtilPct = totalBudgetCap > 0 ? Math.round((totalBudgetSpent / totalBudgetCap) * 100) : 0;
    const runwayMonths =
      summary.monthlyExpense > 0
        ? Math.max(0, Math.round((summary.liquidCash / summary.monthlyExpense) * 10) / 10)
        : 0;

    return [
      {
        id: "grid",
        analyticsId: "dash-kpi-grid",
        props: {
          columns: 4,
          items: [
            { id: "nw", label: "Liquid Cash", value: formatCurrency(summary.liquidCash, activeCurrency), hint: `${summary.accounts.length} active` },
            { id: "assets", label: "Invested Reserve", value: formatCurrency(netReserveDelta, activeCurrency), hint: netReserveDelta >= 0 ? "Assets minus cash" : "Covered by cash" },
            { id: "budget", label: "Budget Used", value: totalBudgetCap > 0 ? `${budgetUtilPct}%` : "Unset", hint: totalBudgetCap > 0 ? `${summary.budgets.length} guardrails` : "Configure caps" },
            { id: "health", label: "Resilience Score", value: `${summary.healthScore} / 100`, hint: summary.monthlyExpense > 0 ? `${runwayMonths} mo runway` : "Liquidity banked" },
          ],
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
          actionHref: "/chat",
        },
      },
      {
        id: "skeleton",
        analyticsId: "dash-skeleton-fallback",
        props: { preset: "kpis", rows: 4 },
      },
    ];
  }, [summary, activeCurrency, growthInsights]);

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
            version: 2,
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
