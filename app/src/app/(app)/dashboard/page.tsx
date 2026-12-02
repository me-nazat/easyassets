"use client";

import { lazy, memo, Suspense, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { AnimatePresence, LayoutGroup, motion, Reorder, useDragControls } from "framer-motion";
import { DEFAULT_WIDGET_ORDER, useDashboardPage, type WidgetKey } from "@/hooks/useDashboardPage";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import type { DashboardSummary } from "@/lib/types";
import { BlockRenderer } from "@/components/blocks/BlockRenderer";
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
import { AppIcon, MaterialIcon } from "@/components/ui/Icon";
import { Money } from "@/components/ui/Money";
import { RubberBandScroll, useCursorTilt } from "@/components/ui/motion-primitives";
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
  () => import("@/components/charts/diagrams/BudgetBulletBar").then((m) => m.BudgetBulletBar),
  { ssr: false, loading: () => <Skeleton className="h-10 w-full rounded-[var(--ea-radius-sm)]" /> }
);
const BottomSheet = lazy(() => import("@/components/ui/BottomSheet").then((m) => ({ default: m.BottomSheet })));
const QuickAddModal = lazy(() => import("@/components/layout/QuickAddModal").then((m) => ({ default: m.QuickAddModal })));
const ZeroDataOnboardingCard = dynamic(
  () => import("@/components/ui/ZeroDataOnboardingCard").then((m) => m.ZeroDataOnboardingCard),
  { ssr: false, loading: () => <Skeleton className="h-[256px] w-full rounded-[var(--ea-radius-lg)]" /> }
);

const NEWS_FEED = [
  { headline: "Bangladesh Bank maintains policy corridor to anchor inflation expectations", source: "Macro Desk", sentiment: "Neutral" as const, tone: "neutral" as const },
  { headline: "Global USD/BDT corridor holds steady; export remittance inflows rise 11% YoY", source: "FX Monitor", sentiment: "Bullish" as const, tone: "emerald" as const },
  { headline: "Short-duration treasury & Sanchaypatra yields stay attractive for liquidity tiers", source: "Fixed Income", sentiment: "Watch" as const, tone: "amber" as const },
];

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
  if (!reorderMode) return <div className="relative">{children}</div>;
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
          onPointerDown={(e) => { if (enabled) dragControls.start(e); }}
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
  const ratePairs = ["USD", "EUR", "GBP", "INR", "SGD", "AED"].filter((c) => c !== activeCurrency);
  const effectiveRates = liveRates ?? rates;
  const baseUsdRate = effectiveRates[activeCurrency] ?? 1;

  async function handleRefreshRates() {
    setRefreshingRates(true);
    try {
      const res = await fetch("/api/rates");
      const json = (await res.json()) as { ok?: boolean; data?: { rates?: Record<string, number> } };
      if (json.ok && json.data?.rates) setLiveRates(json.data.rates);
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
            items={[{ id: "rates", label: "Rates" }, { id: "news", label: "News" }, { id: "growth", label: "Growth" }]}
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
                  return (
                    <div key={code} className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-3.5">
                      <span className="ea-eyebrow text-[var(--ea-ink-muted)]">1 {code} → {activeCurrency}</span>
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
                <p className="text-[10px] text-[var(--ea-ink-muted)]">Live mid-market spot cross rates.</p>
                <IconButton label={refreshLabel} loading={refreshingRates} onClick={() => void handleRefreshRates()} className="h-7 w-7">
                  <AppIcon name="refresh" size={16} />
                </IconButton>
              </div>
            </div>
          ) : hubTab === "news" ? (
            <div className="space-y-2.5">
              {NEWS_FEED.map((item) => (
                <div key={item.headline} className="flex items-start justify-between gap-3 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/40 p-3.5">
                  <div>
                    <p className="text-xs font-semibold leading-snug text-[var(--ea-ink)]">{item.headline}</p>
                    <span className="text-[11px] text-[var(--ea-ink-muted)]">{item.source}</span>
                  </div>
                  <Badge tone={item.tone}>{item.sentiment}</Badge>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2.5">
              {growthInsights.map((line, i) => (
                <div key={i} className="flex items-start gap-2.5 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/50 p-3.5 text-xs leading-relaxed text-[var(--ea-ink-secondary)]">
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
      <CardHeader title="Net Worth Trajectory" subtitle={`in ${activeCurrency} — historical position with ±8% projection runway band`} action={<Badge tone="primary">{activeCurrency}</Badge>} />
      <div className="mt-4">
        <Suspense fallback={<ChartCardSkeleton />}>
          <NetWorthForecastChart data={timeline} currency={activeCurrency} defaultRange="1Y" />
        </Suspense>
      </div>
    </Card>
  );
});

export default function DashboardPage() {
  const { enabled } = useMotionSafe();
  const heroTilt = useCursorTilt({ maxDeg: 3 });
  const vm = useDashboardPage();
  const [
    heroFigure,
    kpiGrid,
    gatherBlock,
    measureBlock,
    accountHover,
    lineChartBlock,
    areaGradBlock,
    radarDotsBlock,
    noteBlock,
    toastBlock,
    rowsBlock,
  ] = vm.descriptors;

  const widgets: Record<WidgetKey, React.ReactNode> = {
    kpis: (
      <PageSection key="kpis" stage="kpi" className="space-y-[var(--space-6)]">
        <motion.div style={heroTilt.tiltStyle} {...heroTilt.handlers} className="relative">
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
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="text-xs font-medium text-[var(--ea-ink-secondary)]">{vm.greetingTitle}</p>
                    <BlockRenderer descriptor={accountHover} />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="ea-eyebrow text-[var(--ea-primary-text)]">{vm.t("dashboard.heroNetWorth")}</span>
                    <Badge tone={vm.nwSem.tone} title={vm.nwSem.title}>
                      {vm.summary.deltas.netWorthPct >= 0 ? "+" : ""}
                      {vm.summary.deltas.netWorthPct}% {vm.t("dashboard.heroDeltaHint")}
                    </Badge>
                  </div>
                  <AnimatedCounter
                    value={vm.summary.netWorth}
                    currency={vm.activeCurrency}
                    className="font-heading text-[length:calc(var(--text-title)*1.25)] leading-[1.08] font-bold tracking-[-0.03em] text-[var(--ea-ink)] block"
                  />
                  <p className="text-[length:var(--text-small)] text-[var(--ea-ink-secondary)] tabular-nums">
                    {vm.summary.accounts.length} {vm.t("dashboard.heroAccountsLabel")} · {vm.t("dashboard.kpiLiquid")}:{" "}
                    <span className="font-semibold text-[var(--ea-ink)]">
                      <PrivacyAmount amount={vm.summary.liquidCash} currency={vm.activeCurrency} />
                    </span>{" "}
                    · {vm.summary.periodLabel}
                  </p>
                </div>

                <div className="flex sm:flex-col items-baseline sm:items-end justify-between gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--ea-divider)] sm:text-right">
                  <div>
                    <span className="ea-eyebrow text-[var(--ea-ink-muted)] block">Savings Rate</span>
                    <AnimatedCounter
                      value={vm.summary.savingsRate}
                      decimals={1}
                      suffix="%"
                      className="font-heading text-[length:var(--text-title)] font-bold tabular-nums text-[var(--ea-emerald-text)] block"
                    />
                  </div>
                  <Link href="/networth" className="text-xs font-semibold text-[var(--ea-primary-text)] hover:underline whitespace-nowrap">
                    Inspect balance sheet →
                  </Link>
                </div>
              </div>
              <BlockRenderer descriptor={kpiGrid} />
            </div>
          </Card>
        </motion.div>

        <div className="grid grid-cols-1 gap-[var(--space-4)] sm:grid-cols-3">
          <StatCard compact label={vm.t("dashboard.kpiIncome")} value={vm.summary.monthlyIncome} currency={vm.activeCurrency} delta={vm.formatDelta(vm.summary.deltas.incomePct)} deltaTone={vm.incSem.tone} deltaArrow={vm.incSem.arrow} deltaTitle={vm.incSem.title} iconTone="emerald" icon={<AppIcon name="trending_up" size={16} />} sparkline={vm.summary.sparklines.income} sparklineLabels={vm.trendLabels.slice(-vm.summary.sparklines.income.length)} sparklineTone="emerald" />
          <StatCard compact label={vm.t("dashboard.kpiExpense")} value={vm.summary.monthlyExpense} currency={vm.activeCurrency} delta={vm.formatDelta(vm.summary.deltas.expensePct)} deltaTone={vm.expSem.tone} deltaArrow={vm.expSem.arrow} deltaTitle={vm.expSem.title} iconTone="rose" icon={<AppIcon name="credit_card" size={16} />} sparkline={vm.summary.sparklines.expense} sparklineLabels={vm.trendLabels.slice(-vm.summary.sparklines.expense.length)} sparklineTone="rose" />
          <StatCard compact label={vm.t("dashboard.kpiSavings")} value={vm.summary.netSavings} currency={vm.activeCurrency} delta={vm.formatDelta(vm.summary.deltas.netSavingsPct)} deltaTone={vm.savSem.tone} deltaArrow={vm.savSem.arrow} deltaTitle={vm.savSem.title} iconTone={vm.savSem.tone === "rose" ? "rose" : vm.savSem.tone === "amber" ? "amber" : "primary"} icon={<AppIcon name="savings" size={16} />} sparkline={vm.summary.sparklines.netSavings} sparklineLabels={vm.trendLabels.slice(-vm.summary.sparklines.netSavings.length)} sparklineTone={vm.savSem.tone === "rose" ? "rose" : vm.savSem.tone === "amber" ? "amber" : "emerald"} />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-5"><BlockRenderer descriptor={gatherBlock} /></div>
          <div className="lg:col-span-4"><BlockRenderer descriptor={measureBlock} /></div>
          <div className="lg:col-span-3"><BlockRenderer descriptor={heroFigure} /></div>
        </div>
      </PageSection>
    ),

    trends_health: (
      <PageSection key="trends_health" stage="chart" className="grid grid-cols-1 gap-[var(--space-4)] lg:grid-cols-12">
        <div className="lg:col-span-8 min-w-0 space-y-[var(--space-4)]">
          <Card tier="standard">
            <CardHeader title="Spending & Earnings Trends" subtitle={`in ${vm.activeCurrency}, last 12 months`} action={<Badge tone="primary">{vm.summary.periodLabel}</Badge>} />
            <div className="mt-4">
              <Suspense fallback={<ChartCardSkeleton />}>
                <SpendingTrendsAreaChart data={vm.summary.monthlyTrends} dailyActivity={vm.summary.dailyActivity} currency={vm.activeCurrency} />
              </Suspense>
            </div>
          </Card>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <BlockRenderer descriptor={lineChartBlock} />
            <BlockRenderer descriptor={areaGradBlock} />
          </div>
          <Card tier="standard">
            <CardHeader title="Monthly Cash Flow" subtitle="Synchronized inflow vs outflow bar cadence" action={<Badge tone="emerald">{vm.activeCurrency}</Badge>} />
            <div className="mt-4">
              <Suspense fallback={<ChartCardSkeleton />}>
                <CashFlowBarComparison data={vm.cashFlow6m} currency={vm.activeCurrency} />
              </Suspense>
            </div>
          </Card>
        </div>

        <div className="lg:col-span-4 min-w-0 space-y-4">
          <Card tier="sunken">
            <CardHeader title="Financial Health Score" subtitle="Sum of 5 weighted pillars" />
            <div className="mt-3">
              <Suspense fallback={<Skeleton className="h-[240px] w-full rounded-[var(--ea-radius-md)]" />}>
                <HealthScoreGauge breakdown={vm.summary.healthBreakdown} />
              </Suspense>
            </div>
          </Card>
          <BlockRenderer descriptor={radarDotsBlock} />
        </div>
      </PageSection>
    ),

    networth_categories: (
      <PageSection key="networth_categories" stage="section" scrollReveal className="grid grid-cols-1 gap-[var(--space-4)] lg:grid-cols-12">
        <NetWorthTrajectoryCard timeline={vm.summary.netWorthTimeline} activeCurrency={vm.activeCurrency} />
        <Card tier="sunken" className="lg:col-span-4">
          <CardHeader title="Category Allocation" subtitle="Select any slice or row to inspect" />
          <div className="mt-3">
            <Suspense fallback={<ChartCardSkeleton />}>
              <CategoryAllocationDonut data={vm.summary.categoryBreakdown} currency={vm.activeCurrency} onSelectCategory={vm.setDrillCategory} activeDrillCategory={vm.drillCategory} morphIdPrefix="ea-donut-drill" />
            </Suspense>
          </div>
        </Card>
      </PageSection>
    ),

    heatmap: (
      <PageSection key="heatmap" stage="section" scrollReveal>
        <Card>
          <CardHeader title="Annual Cash Flow Heatmap" subtitle="Normalized 365-day activity across expenses and earnings" />
          <div className="mt-4 relative overflow-x-auto pb-1">
            <ActivityHeatmap dailySeries={vm.summary.dailyActivity} currency={vm.activeCurrency} mode="year" defaultSeries="expense" />
          </div>
        </Card>
      </PageSection>
    ),

    alerts_hub: (
      <PageSection key="alerts_hub" stage="section" scrollReveal className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 space-y-4">
          <Card>
            <CardHeader
              title="Budget Guardrails"
              subtitle={`Category utilization for ${vm.summary.targetMonth}`}
              action={<Link href="/budget" className="text-xs font-semibold text-[var(--ea-primary-text)] hover:underline">Manage →</Link>}
            />
            <div className="mt-4 space-y-4">
              {vm.summary.budgets.length === 0 ? (
                <EmptyState illustration="budgets" icon={<MaterialIcon name="pie_chart" size={20} />} title="No budgets configured" description="Set monthly spending caps per category." actionLabel="Configure Budgets" onAction={() => vm.router.push("/budget")} className="p-4" />
              ) : (
                vm.summary.budgets.slice(0, 5).map((b) => (
                  <div key={b.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[var(--ea-ink)]">{b.category}</span>
                      <span className="tabular-nums text-[var(--ea-ink-secondary)]">
                        <PrivacyAmount amount={b.spent} currency={b.currency} /> / <PrivacyAmount amount={b.limit} currency={b.currency} />
                      </span>
                    </div>
                    <BudgetBulletBar compact category={b.category} spent={b.spent} limit={b.limit} currency={b.currency} />
                  </div>
                ))
              )}
            </div>
          </Card>
          <BlockRenderer descriptor={noteBlock} />
          <div className="ea-surface rounded-[var(--ea-radius-lg)] p-4 flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-[var(--ea-ink-secondary)]">Test notification toast system</span>
            <BlockRenderer descriptor={toastBlock} />
          </div>
        </div>
        <IntelligenceHubCard activeCurrency={vm.activeCurrency} rates={vm.rates} growthInsights={vm.growthInsights} forecastLabel={vm.t("nav.forecast")} refreshLabel={vm.t("dashboard.refreshRates")} />
      </PageSection>
    ),

    recent: (
      <PageSection key="recent" stage="table" scrollReveal className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-heading text-base font-semibold text-[var(--ea-ink)]">Recent Ledger Transactions</h2>
            <p className="text-xs text-[var(--ea-ink-muted)]">Multi-currency conversions displayed cleanly</p>
          </div>
          <Link href="/transactions" className="text-xs font-semibold text-[var(--ea-primary-text)] hover:underline">View all →</Link>
        </div>
        {vm.summary.recentTransactions.length === 0 ? (
          <EmptyState illustration="transactions" icon={<MaterialIcon name="receipt_long" size={20} />} title="No transactions recorded" description="Log your first income or expense to populate analytics." actionLabel="Log First Entry" onAction={() => vm.setQuickAddOpen(true)} />
        ) : (
          <div className="space-y-4 ea-cv-section">
            <Table
              rows={vm.recentTxRows}
              getRowKey={(row) => row.id}
              columns={[
                {
                  key: "desc",
                  header: "Entry",
                  render: (tx) => (
                    <div className="flex items-center gap-3">
                      <CategoryIcon category={tx.category} />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[var(--ea-ink)]">{tx.description || tx.category}</p>
                        <p className="text-xs text-[var(--ea-ink-muted)]">{tx.category}</p>
                      </div>
                    </div>
                  ),
                },
                { key: "category", header: "Category", render: (tx) => <Badge tone="neutral">{tx.category}</Badge> },
                {
                  key: "trend",
                  header: "Trend",
                  render: (tx) => {
                    const series = vm.categoryTrendMap.get(tx.category);
                    if (!series || series.values.length < 2) return null;
                    return <Sparkline values={series.values} labels={series.labels} tone={tx.type === "earning" ? "emerald" : "rose"} deltaTint tooltip width={64} height={18} currency={vm.activeCurrency} />;
                  },
                },
                { key: "date", header: "Date", render: (tx) => <span className="text-xs text-[var(--ea-ink-muted)] tabular-nums">{tx.date}</span> },
                {
                  key: "amount",
                  header: "Amount",
                  align: "right",
                  render: (tx) => (
                    <div className="text-right">
                      <span className={tx.type === "earning" ? "font-semibold text-[var(--ea-emerald-text)] tabular-nums" : "font-semibold text-[var(--ea-rose-text)] tabular-nums"}>
                        {tx.type === "earning" ? "+" : "−"}
                        <PrivacyAmount amount={tx.amount} currency={tx.currency} />
                      </span>
                      {tx.originalCurrency !== tx.currency ? (
                        <p className="text-[11px] text-[var(--ea-ink-muted)] tabular-nums">Orig: <Money value={tx.originalAmount} currency={tx.originalCurrency} /></p>
                      ) : null}
                    </div>
                  ),
                },
              ]}
            />
            <BlockRenderer descriptor={rowsBlock} />
          </div>
        )}
      </PageSection>
    ),
  };

  return (
    <PageIntro>
      {!vm.user && !vm.loadingUser ? (
        <GuestGuard actionLabel="Sign in to sync your personal ledger, budgets, and AI insights"><></></GuestGuard>
      ) : null}

      <PageSection stage="header">
        <PageHeader
          eyebrow={vm.headerMeta.today}
          title={vm.t("nav.dashboard")}
          subtitle={`Monitor accounts, cash flow, and net worth trajectory in ${vm.activeCurrency}.`}
          actions={
            <>
              <select
                aria-label="Select month"
                value={vm.selectedMonth}
                onChange={(e) => {
                  vm.setSelectedMonth(e.target.value);
                  if (vm.period !== "this_month" && vm.period !== "quarter" && vm.period !== "year") vm.setPeriod("this_month");
                }}
                className="ea-focus-outline h-10 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-3 text-xs font-semibold text-[var(--ea-ink)] cursor-pointer"
              >
                {vm.monthOptions.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
              </select>

              <SegmentedControl
                layoutId="dash-period"
                value={vm.period}
                onChange={vm.setPeriod}
                options={[
                  { value: "this_month", label: "Month" },
                  { value: "week", label: "Week" },
                  { value: "biweek", label: "Bi-Week" },
                  { value: "quarter", label: "Quarter" },
                  { value: "year", label: "Year" },
                  { value: "custom", label: "Custom" },
                ]}
              />

              <Button size="sm" variant={vm.reorderMode ? "primary" : "secondary"} onClick={() => vm.setReorderMode((r) => !r)} leftIcon={<MaterialIcon name="drag_indicator" size={20} />}>
                {vm.reorderMode ? "Done Reorder" : "Reorder"}
              </Button>

              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  vm.setDraftLayout(vm.savedPrefs.widgets);
                  vm.setDraftDensity(vm.savedPrefs.density);
                  vm.setCustomizeOpen(true);
                }}
                leftIcon={<AppIcon name="tune" size={20} />}
              >
                Customize
              </Button>
            </>
          }
        />
      </PageSection>

      {vm.period === "custom" ? (
        <div role="region" aria-label="Custom date range">
          <Card padding="sm"><DateRangePicker value={vm.customRange} onChange={vm.setCustomRange} autoFocusStart /></Card>
        </div>
      ) : null}

      <SurfaceState loading={Boolean(vm.isDataPending)} error={vm.error} onRetry={() => void vm.mutate()} skeleton={<DashboardSkeleton />}>
        <>
          {vm.isZeroWorkspace ? (
            <ZeroDataOnboardingCard
              hasAccounts={vm.summary.accounts.length > 0}
              hasTransactions={vm.summary.periodTransactions.length > 0}
              hasBudgets={vm.summary.budgets.length > 0}
              onQuickAdd={() => vm.setQuickAddOpen(true)}
            />
          ) : null}

          <ChartSyncProvider>
            <LayoutGroup id="dashboard-drill">
              {vm.reorderMode ? (
                <Reorder.Group axis="y" values={vm.visibleKeys} onReorder={vm.handleInlineReorder} className={vm.activeDensity === "compact" ? "space-y-4" : "space-y-8"}>
                  {vm.visibleItems.map((item) => (
                    <DashboardWidgetSlot key={item.key} itemKey={item.key} label={item.label} reorderMode={vm.reorderMode} enabled={enabled} onDragFinish={() => void vm.saveCurrentWidgetLayout()}>
                      {widgets[item.key]}
                    </DashboardWidgetSlot>
                  ))}
                </Reorder.Group>
              ) : (
                <div className={vm.activeDensity === "compact" ? "space-y-4" : "space-y-8"}>
                  {vm.visibleItems.map((item) => <div key={item.key} className="relative">{widgets[item.key]}</div>)}
                </div>
              )}

              <Suspense fallback={null}>
                {vm.quickAddOpen ? <QuickAddModal open={vm.quickAddOpen} onClose={() => vm.setQuickAddOpen(false)} onCreated={() => vm.mutate()} /> : null}
                {vm.drillCategory ? (
                  <BottomSheet
                    open={Boolean(vm.drillCategory)}
                    onClose={() => vm.setDrillCategory(null)}
                    contentLayoutId={vm.drillCategory ? `ea-donut-drill-${vm.drillCategory}` : undefined}
                    title={`${vm.drillCategory} Breakdown`}
                    subtitle={`${vm.drillTransactions.length} transactions in selected period`}
                  >
                    <div className="space-y-2.5">
                      {vm.drillTransactions.length === 0 ? (
                        <p className="py-6 text-center text-xs text-[var(--ea-ink-muted)]">No entries found in {vm.drillCategory}.</p>
                      ) : (
                        vm.drillTransactions.map((tx) => (
                          <div key={tx.id} className="flex items-center justify-between rounded-[var(--radius-control)] border border-[var(--ea-border)] p-3 text-sm">
                            <div>
                              <p className="font-medium text-[var(--ea-ink)]">{tx.description || tx.category}</p>
                              <p className="text-xs text-[var(--ea-ink-muted)]">{tx.date}</p>
                            </div>
                            <span className="font-semibold tabular-nums"><Money value={tx.amount} currency={tx.currency} /></span>
                          </div>
                        ))
                      )}
                    </div>
                  </BottomSheet>
                ) : null}
              </Suspense>
            </LayoutGroup>
          </ChartSyncProvider>
        </>
      </SurfaceState>

      <AnimatePresence>
        {vm.customizeOpen ? (
          <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={vm.t("dashboard.customizeTitle")}>
            <motion.div
              initial={enabled ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={enabled ? { duration: MOTION.durations.backdrop, ease: MOTION.easings.standard } : INSTANT_TRANSITION}
              onClick={() => vm.setCustomizeOpen(false)}
              className="fixed inset-0 bg-[var(--ea-scrim)]"
            />
            <motion.aside
              initial={enabled ? { x: "100%" } : false}
              animate={{ x: 0, opacity: 1 }}
              exit={enabled ? { x: "100%" } : { opacity: 0 }}
              transition={enabled ? SPRINGS.gentle : INSTANT_TRANSITION}
              className="relative z-10 h-full w-full max-w-md ea-surface-elevated border-l border-[var(--ea-border-strong)] p-6 flex flex-col justify-between gap-5 overflow-hidden"
            >
              <RubberBandScroll className="flex-1 overflow-y-auto space-y-5 pr-1">
                <div className="flex items-start justify-between gap-4 border-b border-[var(--ea-divider)] pb-4">
                  <div className="space-y-1">
                    <h2 className="font-heading text-lg font-semibold text-[var(--ea-ink)]">{vm.t("dashboard.customizeTitle")}</h2>
                    <p className="text-xs text-[var(--ea-ink-muted)]">{vm.t("dashboard.customizeSubtitle")}</p>
                  </div>
                  <IconButton label="Close customize sheet" tooltipSide="bottom" onClick={() => vm.setCustomizeOpen(false)} className="h-9 w-9 shrink-0">
                    <MaterialIcon name="close" size={20} />
                  </IconButton>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-3.5 py-2.5">
                  <div>
                    <p className="text-xs font-semibold text-[var(--ea-ink)]">Grid density</p>
                    <p className="text-[11px] text-[var(--ea-ink-muted)]">Adjust vertical rhythm</p>
                  </div>
                  <SegmentedControl layoutId="dash-density" value={vm.activeDensity} onChange={(next) => vm.setDraftDensity(next)} options={[{ value: "comfortable", label: "Comfortable" }, { value: "compact", label: "Compact" }]} />
                </div>

                <Reorder.Group
                  axis="y"
                  values={vm.activeLayout.map((item) => item.key)}
                  onReorder={(newKeys) => {
                    const byKey = new Map(vm.activeLayout.map((w) => [w.key, w]));
                    vm.setDraftLayout(newKeys.map((k) => byKey.get(k)).filter((item): item is (typeof DEFAULT_WIDGET_ORDER)[number] => Boolean(item)));
                  }}
                  className="space-y-2.5"
                >
                  {vm.activeLayout.map((item, idx) => (
                    <Reorder.Item key={item.key} value={item.key} layout={enabled ? "position" : undefined} transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION} className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-3.5 py-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span aria-hidden="true" className="cursor-grab text-[var(--ea-ink-muted)]"><MaterialIcon name="drag_indicator" size={20} /></span>
                        <Toggle checked={item.visible} onChange={(checked) => vm.setDraftLayout(vm.activeLayout.map((w) => (w.key === item.key ? { ...w, visible: checked } : w)))} label={item.label} />
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <IconButton label={`Move ${item.label} up`} disabled={idx === 0} onClick={() => vm.moveWidget(idx, -1)} className="h-8 w-8"><MaterialIcon name="arrow_upward" size={20} /></IconButton>
                        <IconButton label={`Move ${item.label} down`} disabled={idx === vm.activeLayout.length - 1} onClick={() => vm.moveWidget(idx, 1)} className="h-8 w-8"><MaterialIcon name="arrow_downward" size={20} /></IconButton>
                      </div>
                    </Reorder.Item>
                  ))}
                </Reorder.Group>
              </RubberBandScroll>

              <div className="flex items-center justify-between gap-2 border-t border-[var(--ea-divider)] pt-4">
                <Button variant="ghost" size="sm" onClick={() => { vm.setDraftLayout(DEFAULT_WIDGET_ORDER); vm.setDraftDensity("comfortable"); }}>Reset Default</Button>
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" onClick={() => vm.setCustomizeOpen(false)}>Cancel</Button>
                  <Button size="sm" sheen loading={vm.savingLayout} onClick={() => vm.saveWidgetLayout(vm.activeLayout, vm.activeDensity, true)}>Save Layout</Button>
                </div>
              </div>
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>
    </PageIntro>
  );
}
