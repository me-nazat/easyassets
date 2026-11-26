"use client";

import useSWR from "swr";
import { useApp } from "@/contexts/AppContext";
import { buildGuestPreviewSummary } from "@/lib/guest-preview";
import type { DashboardSummary } from "@/lib/types";
import {
  CashFlowBarComparison,
  CategoryAllocationDonut,
  SpendingTrendsAreaChart,
} from "@/components/charts/WealthCharts";
import { FinancialHealthRadarDiagram } from "@/components/charts/diagrams";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { StatCard } from "@/components/ui/StatCard";

export default function AnalyticsPage() {
  const { user, loadingUser, currency } = useApp();
  const { data, isLoading, error, mutate } = useSWR<DashboardSummary>(
    user ? `/api/dashboard?period=quarter&currency=${currency}` : null
  );

  const summary =
    user && data ? data : !user && !loadingUser ? buildGuestPreviewSummary(currency) : null;

  const isLoadingView = Boolean(loadingUser || (user && isLoading && !data));
  const errMessage = error instanceof Error ? error.message : error ? "Failed to load analytics" : undefined;

  const barData = summary
    ? [
        { label: "Period", income: summary.monthlyIncome, expense: summary.monthlyExpense },
        { label: "Liquid Runway", income: summary.liquidCash, expense: Math.round(summary.monthlyExpense * 0.8) },
      ]
    : [];

  const categories = summary?.categoryBreakdown ?? [];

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

      {/* Asymmetric 6 / 3 / 3 KPI Bento */}
      <PageSection stage="kpi" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <StatCard
          featured
          className="lg:col-span-6"
          label="Quarter Income"
          value={summary?.monthlyIncome ?? 0}
          currency={currency}
          delta="Gross inflows"
          deltaTone="emerald"
          icon={<MaterialIcon name="trending_up" size={20} />}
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
          icon={<MaterialIcon name="credit_card" size={20} />}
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
          icon={<MaterialIcon name="savings" size={20} />}
          sparkline={summary?.sparklines.netSavings}
          sparklineTone="primary"
        />
      </PageSection>

      {/* 7 / 5 Asymmetric Charts */}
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
              loading={isLoadingView}
              error={errMessage}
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
              loading={isLoadingView}
              error={errMessage}
              onRetry={() => void mutate()}
            />
          </div>
        </Card>
      </PageSection>

      {/* 7 / 5 Rolling Trends + 5-Pillar Financial Health Radar */}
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
              loading={isLoadingView}
              error={errMessage}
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
                loading={isLoadingView}
                error={errMessage}
                onRetry={() => void mutate()}
              />
            ) : null}
          </div>
        </Card>
      </PageSection>
    </PageIntro>
  );
}
