"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { motion, useReducedMotion } from "framer-motion";
import {
  AdjustmentsHorizontalIcon,
  ArrowDownIcon,
  ArrowTrendingUpIcon,
  ArrowUpIcon,
  BanknotesIcon,
  CreditCardIcon,
  ExclamationTriangleIcon,
  GlobeAltIcon,
  NewspaperIcon,
  PlusIcon,
  SparklesIcon,
  BuildingLibraryIcon,
} from "@heroicons/react/24/outline";
import { useApp } from "@/contexts/AppContext";
import { sliceNetWorthTimeline, type NetWorthRange } from "@/lib/chart-format";
import { apiFetch } from "@/lib/client-api";
import { formatCurrency } from "@/lib/currency";
import { getMonthDropdownOptions, toIsoDate, toMonthKey, type DashboardPeriod } from "@/lib/dateUtils";
import { buildGuestPreviewSummary } from "@/lib/guest-preview";
import { fadeUpVariants, staggerParentVariants } from "@/lib/motion";
import type { DashboardSummary } from "@/lib/types";
import { ActivityHeatmap } from "@/components/charts/ActivityHeatmap";
import {
  CategoryAllocationDonut,
  HealthScoreGauge,
  NetWorthForecastChart,
  SpendingTrendsAreaChart,
} from "@/components/charts/WealthCharts";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { QuickAddModal } from "@/components/layout/QuickAddModal";
import { Badge } from "@/components/ui/Badge";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { PrivacyAmount } from "@/components/ui/PrivacyAmount";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/ui/StatCard";
import { Table } from "@/components/ui/Table";
import { Tabs } from "@/components/ui/Tabs";
import { Toggle } from "@/components/ui/Toggle";
import { toast } from "@/components/ui/Toast";

type WidgetKey =
  | "kpis"
  | "trends_health"
  | "networth_categories"
  | "heatmap"
  | "alerts_hub"
  | "recent";

const DEFAULT_WIDGET_ORDER: Array<{ key: WidgetKey; label: string; visible: boolean }> = [
  { key: "kpis", label: "KPI Summary Cards", visible: true },
  { key: "trends_health", label: "Spending Trends & Health Score", visible: true },
  { key: "networth_categories", label: "Net Worth Timeline & Category Mix", visible: true },
  { key: "heatmap", label: "365-Day Cash Flow Heatmap", visible: true },
  { key: "alerts_hub", label: "Budget Alerts & Intelligence Hub", visible: true },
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

function getTimeGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return "Good morning";
  if (hr < 17) return "Good afternoon";
  return "Good evening";
}

function parseSavedLayout(raw: string | null | undefined) {
  if (!raw) return DEFAULT_WIDGET_ORDER;
  try {
    const parsed = JSON.parse(raw) as Array<{ key: WidgetKey; visible: boolean }>;
    if (!Array.isArray(parsed)) return DEFAULT_WIDGET_ORDER;
    const byKey = new Map(DEFAULT_WIDGET_ORDER.map((w) => [w.key, w]));
    const normalized: typeof DEFAULT_WIDGET_ORDER = [];
    for (const item of parsed) {
      const def = byKey.get(item.key);
      if (def) {
        normalized.push({ key: def.key, label: def.label, visible: Boolean(item.visible) });
        byKey.delete(item.key);
      }
    }
    for (const remaining of byKey.values()) normalized.push(remaining);
    return normalized;
  } catch {
    return DEFAULT_WIDGET_ORDER;
  }
}

export default function DashboardPage() {
  const { user, loadingUser, currency, rates, refreshUser } = useApp();
  const reduced = useReducedMotion();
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
  const [drillCategory, setDrillCategory] = useState<string | null>(null);
  const [savingLayout, setSavingLayout] = useState(false);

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

  const { data, isLoading, mutate } = useSWR<DashboardSummary>(queryUrl);
  const { data: insightsData } = useSWR<{ configured: boolean; insights: string[] }>(
    user ? "/api/coach/insights" : null
  );

  const savedLayout = useMemo(
    () => parseSavedLayout(data?.dashboardLayout ?? user?.dashboardLayout),
    [data?.dashboardLayout, user?.dashboardLayout]
  );
  const [draftLayout, setDraftLayout] = useState<typeof DEFAULT_WIDGET_ORDER | null>(null);
  const activeLayout = draftLayout ?? savedLayout;

  if (loadingUser || (user && isLoading && !data)) {
    return <DashboardSkeleton />;
  }

  const summary =
    user && data ? data : buildGuestPreviewSummary(currency, selectedMonth);
  const activeCurrency = summary.currency;
  const visibleMap = new Map(activeLayout.map((w) => [w.key, w.visible]));
  const firstName = user ? user.name.split(" ")[0] : "Strategist";
  const slicedNetWorth = sliceNetWorthTimeline(summary.netWorthTimeline, nwRange);

  const formatDelta = (pct: number) =>
    `${pct >= 0 ? "+" : ""}${pct}% vs prev`;

  async function saveWidgetLayout(nextLayout: typeof DEFAULT_WIDGET_ORDER) {
    setDraftLayout(nextLayout);
    if (!user) {
      toast.success("Preview layout updated");
      setCustomizeOpen(false);
      return;
    }
    setSavingLayout(true);
    try {
      await apiFetch("/api/settings", {
        method: "PATCH",
        body: JSON.stringify({
          dashboardLayout: JSON.stringify(
            nextLayout.map((w) => ({ key: w.key, visible: w.visible }))
          ),
        }),
      });
      await Promise.all([mutate(), refreshUser()]);
      toast.success("Dashboard layout saved");
      setCustomizeOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save layout");
    } finally {
      setSavingLayout(false);
    }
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
      <div key="kpis" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Balance"
          value={summary.liquidCash}
          currency={activeCurrency}
          delta={`${summary.accounts.length} accounts`}
          deltaTone="primary"
          hint={`Net worth ${formatCurrency(summary.netWorth, activeCurrency, { compact: true })}`}
          icon={<BuildingLibraryIcon className="h-4 w-4" />}
          sparkline={summary.sparklines.liquidCash}
          sparklineTone="primary"
        />
        <StatCard
          label="Monthly Earnings"
          value={summary.monthlyIncome}
          currency={activeCurrency}
          delta={formatDelta(summary.deltas.incomePct)}
          deltaTone={summary.deltas.incomePct >= 0 ? "emerald" : "amber"}
          hint="Verified period inflows"
          icon={<ArrowTrendingUpIcon className="h-4 w-4" />}
          sparkline={summary.sparklines.income}
          sparklineTone="emerald"
        />
        <StatCard
          label="Monthly Expenses"
          value={summary.monthlyExpense}
          currency={activeCurrency}
          delta={formatDelta(summary.deltas.expensePct)}
          deltaTone={summary.deltas.expensePct <= 0 ? "emerald" : "rose"}
          hint={`${summary.budgets.length} active budgets`}
          icon={<CreditCardIcon className="h-4 w-4" />}
          sparkline={summary.sparklines.expense}
          sparklineTone="rose"
        />
        <StatCard
          label="Net Savings"
          value={summary.netSavings}
          currency={activeCurrency}
          delta={formatDelta(summary.deltas.netSavingsPct)}
          deltaTone={summary.netSavings >= 0 ? "emerald" : "rose"}
          hint={`${summary.savingsRate}% savings rate`}
          icon={<BanknotesIcon className="h-4 w-4" />}
          sparkline={summary.sparklines.netSavings}
          sparklineTone={summary.netSavings >= 0 ? "emerald" : "rose"}
        />
      </div>
    ),

    trends_health: (
      <div key="trends_health" className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <motion.div variants={reduced ? undefined : fadeUpVariants} className="lg:col-span-2">
          <Card>
            <CardHeader
              title="Spending & Earnings Trends"
              subtitle="12-month cash flow with interactive legend toggles & brush range"
              action={<Badge tone="primary">{summary.periodLabel}</Badge>}
            />
            <div className="mt-4">
              <SpendingTrendsAreaChart data={summary.monthlyTrends} currency={activeCurrency} />
            </div>
          </Card>
        </motion.div>

        <motion.div variants={reduced ? undefined : fadeUpVariants}>
          <Card className="h-full flex flex-col justify-between">
            <CardHeader
              title="Financial Health Score"
              subtitle="Sum of 5 weighted pillars"
            />
            <div className="mt-3">
              <HealthScoreGauge breakdown={summary.healthBreakdown} />
            </div>
          </Card>
        </motion.div>
      </div>
    ),

    networth_categories: (
      <div key="networth_categories" className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Net Worth Trajectory"
            subtitle="Historical position & 6-month AI dashed projection"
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
            <NetWorthForecastChart data={slicedNetWorth} currency={activeCurrency} />
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Category Allocation"
            subtitle="Click a slice or row to drill down"
          />
          <div className="mt-3">
            <CategoryAllocationDonut
              data={summary.categoryBreakdown}
              currency={activeCurrency}
              onSelectCategory={setDrillCategory}
            />
          </div>
          {summary.categoryBreakdown.length > 0 ? (
            <div className="space-y-1.5 mt-3">
              {summary.categoryBreakdown.slice(0, 4).map((c) => (
                <button
                  key={c.category}
                  type="button"
                  onClick={() => setDrillCategory(c.category)}
                  className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs hover:bg-[var(--ea-surface-hover)] cursor-pointer"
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
      </div>
    ),

    heatmap: (
      <Card key="heatmap">
        <CardHeader
          title="Annual Cash Flow Heatmap"
          subtitle="Normalized 365-day activity across expenses and earnings"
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
    ),

    alerts_hub: (
      <div key="alerts_hub" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Budget Guardrails & Alerts"
            subtitle={`Category utilization for ${summary.targetMonth}`}
            action={
              <Link href="/budget" className="text-xs font-semibold text-primary hover:underline">
                Manage budgets
              </Link>
            }
          />
          <div className="mt-4 space-y-4">
            {summary.budgets.length === 0 ? (
              <EmptyState
                icon={<CreditCardIcon className="h-6 w-6" />}
                title="No budgets configured"
                description="Set monthly spending caps per category to receive early overrun warnings."
                actionLabel="Configure Budgets"
                onAction={() => (window.location.href = "/budget")}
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
                          <ExclamationTriangleIcon className="h-3.5 w-3.5 text-accent-rose" />
                        ) : null}
                        {b.category}
                      </span>
                      <span className="tabular-nums text-[var(--ea-ink-secondary)]">
                        <PrivacyAmount amount={b.spent} currency={b.currency} /> /{" "}
                        <PrivacyAmount amount={b.limit} currency={b.currency} />
                      </span>
                    </div>
                    <ProgressBar value={b.spent} max={b.limit} />
                  </div>
                );
              })
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Intelligence Hub"
            subtitle="Live FX desk, market brief & compounding signals"
            action={
              <Tabs
                layoutId="intel-hub-tabs"
                value={hubTab}
                onChange={setHubTab}
                items={[
                  { id: "rates", label: "Rates", icon: <GlobeAltIcon className="h-3.5 w-3.5" /> },
                  { id: "news", label: "News", icon: <NewspaperIcon className="h-3.5 w-3.5" /> },
                  { id: "growth", label: "Growth", icon: <SparklesIcon className="h-3.5 w-3.5" /> },
                ]}
              />
            }
          />
          <div className="mt-4 space-y-3">
            {hubTab === "rates" ? (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {ratePairs.map((code) => {
                  const targetUsdRate = rates[code] ?? 1;
                  const cross = baseUsdRate / targetUsdRate;
                  return (
                    <div
                      key={code}
                      className="rounded-xl border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/50 p-3"
                    >
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ea-ink-muted)]">
                        1 {code} → {activeCurrency}
                      </span>
                      <p className="mt-1 font-heading text-base font-bold tabular-nums text-[var(--ea-ink)]">
                        {formatCurrency(cross, activeCurrency)}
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
                    className="flex items-start justify-between gap-3 rounded-xl border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/40 p-3"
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
                    className="flex items-start gap-2.5 rounded-xl border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/50 p-3 text-xs leading-relaxed text-[var(--ea-ink-secondary)]"
                  >
                    <SparklesIcon className="h-4 w-4 shrink-0 text-primary mt-0.5" />
                    <span>{line}</span>
                  </div>
                ))}
                <div className="flex justify-end gap-2 pt-1">
                  <Link href="/forecast" className="text-xs font-semibold text-primary hover:underline">
                    Open What-If Simulator →
                  </Link>
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>
    ),

    recent: (
      <div key="recent" className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-heading text-base font-bold text-[var(--ea-ink)]">
              Recent Ledger Transactions
            </h2>
            <p className="text-xs text-[var(--ea-ink-muted)]">
              Multi-currency conversions displayed with original amounts preserved beneath
            </p>
          </div>
          <Link href="/transactions" className="text-xs font-semibold text-primary hover:underline">
            View full ledger
          </Link>
        </div>
        {summary.recentTransactions.length === 0 ? (
          <Card>
            <EmptyState
              icon={<BanknotesIcon className="h-6 w-6" />}
              title="No transactions recorded"
              description="Log your first income or expense to populate analytics and insights."
              actionLabel="Log First Entry"
              onAction={() => setQuickAddOpen(true)}
            />
          </Card>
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
                    <div>
                      <p className="font-medium text-[var(--ea-ink)]">
                        {tx.description || tx.category}
                      </p>
                      <p className="text-xs text-[var(--ea-ink-muted)]">{tx.category}</p>
                    </div>
                  </div>
                ),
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
                          ? "font-semibold text-accent-emerald tabular-nums"
                          : "font-semibold text-[var(--ea-ink)] tabular-nums"
                      }
                    >
                      {tx.type === "earning" ? "+" : "-"}
                      <PrivacyAmount amount={tx.amount} currency={tx.currency} />
                    </span>
                    {tx.originalCurrency !== tx.currency ? (
                      <p className="text-[11px] text-[var(--ea-ink-muted)] tabular-nums">
                        Orig: {formatCurrency(tx.originalAmount, tx.originalCurrency)}
                      </p>
                    ) : null}
                  </div>
                ),
              },
            ]}
          />
        )}
      </div>
    ),
  };

  const drillTransactions = drillCategory
    ? summary.periodTransactions.filter((t) => t.category === drillCategory)
    : [];

  return (
    <motion.div
      variants={reduced ? undefined : staggerParentVariants}
      initial={reduced ? undefined : "hidden"}
      animate={reduced ? undefined : "visible"}
      className="space-y-6"
    >
      {!user ? (
        <GuestGuard actionLabel="Sign in to sync your personal ledger, budgets, and AI insights">
          <></>
        </GuestGuard>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
            EasyAssets Command
          </p>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ea-ink)]">
            {getTimeGreeting()}, {firstName} 👋
          </h1>
          <p className="text-sm text-[var(--ea-ink-secondary)] mt-0.5">
            Calm visibility across liquid accounts, cash flow, and net worth in {activeCurrency}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select month"
            value={selectedMonth}
            onChange={(e) => {
              setSelectedMonth(e.target.value);
              if (period !== "this_month" && period !== "quarter" && period !== "year") {
                setPeriod("this_month");
              }
            }}
            className="h-10 rounded-xl border border-[var(--ea-border)] bg-[var(--ea-surface)] px-3 text-xs font-semibold text-[var(--ea-ink)]"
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
            variant="secondary"
            onClick={() => {
              setDraftLayout(savedLayout);
              setCustomizeOpen(true);
            }}
            leftIcon={<AdjustmentsHorizontalIcon className="h-4 w-4" />}
          >
            Customize
          </Button>

          <Button
            size="sm"
            onClick={() => setQuickAddOpen(true)}
            leftIcon={<PlusIcon className="h-4 w-4" />}
          >
            Log Entry
          </Button>
        </div>
      </div>

      {period === "custom" ? (
        <Card padding="sm">
          <DateRangePicker value={customRange} onChange={setCustomRange} />
        </Card>
      ) : null}

      {activeLayout
        .filter((item) => visibleMap.get(item.key) !== false)
        .map((item) => widgets[item.key])}

      <QuickAddModal
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onCreated={() => mutate()}
      />

      <BottomSheet
        open={Boolean(drillCategory)}
        onClose={() => setDrillCategory(null)}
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
                className="flex items-center justify-between rounded-xl border border-[var(--ea-border)] p-3 text-sm"
              >
                <div>
                  <p className="font-medium text-[var(--ea-ink)]">{tx.description || tx.category}</p>
                  <p className="text-xs text-[var(--ea-ink-muted)]">{tx.date}</p>
                </div>
                <div className="text-right">
                  <span className="font-semibold tabular-nums">
                    {formatCurrency(tx.amount, tx.currency)}
                  </span>
                  {tx.originalCurrency !== tx.currency ? (
                    <p className="text-[11px] text-[var(--ea-ink-muted)] tabular-nums">
                      {formatCurrency(tx.originalAmount, tx.originalCurrency)}
                    </p>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </div>
      </BottomSheet>

      <Modal
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        title="Customize Dashboard Layout"
        description="Toggle visibility and reorder sections — synced to your profile."
      >
        <div className="space-y-3">
          {activeLayout.map((item, idx) => (
            <div
              key={item.key}
              className="flex items-center justify-between rounded-xl border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/40 px-3 py-2.5"
            >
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
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveWidget(idx, -1)}
                  aria-label={`Move ${item.label} up`}
                  className="rounded-lg p-1.5 text-[var(--ea-ink-muted)] hover:bg-[var(--ea-surface-hover)] disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUpIcon className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={idx === activeLayout.length - 1}
                  onClick={() => moveWidget(idx, 1)}
                  aria-label={`Move ${item.label} down`}
                  className="rounded-lg p-1.5 text-[var(--ea-ink-muted)] hover:bg-[var(--ea-surface-hover)] disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDownIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
          <div className="flex justify-end gap-2 pt-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDraftLayout(DEFAULT_WIDGET_ORDER)}
            >
              Reset Default
            </Button>
            <Button
              size="sm"
              loading={savingLayout}
              onClick={() => saveWidgetLayout(activeLayout)}
            >
              Save Layout
            </Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  );
}
