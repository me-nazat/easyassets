"use client";

import useSWR from "swr";
import { useApp } from "@/contexts/AppContext";
import { formatCurrency } from "@/lib/currency";
import type { DashboardSummary } from "@/lib/types";
import { CashFlowBarComparison, CategoryAllocationDonut } from "@/components/charts/WealthCharts";
import { Card, CardHeader } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";

export default function AnalyticsPage() {
  const { user, currency } = useApp();
  const { data } = useSWR<DashboardSummary>(
    user ? `/api/dashboard?period=quarter&currency=${currency}` : null
  );

  const barData = [
    { label: "Current", income: data?.monthlyIncome ?? 0, expense: data?.monthlyExpense ?? 0 },
    { label: "Liquid", income: data?.liquidCash ?? 0, expense: (data?.monthlyExpense ?? 0) * 0.8 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ea-ink)]">
          Cash Flow Analytics
        </h1>
        <p className="text-sm text-[var(--ea-ink-secondary)]">
          Compare inflows vs outflows and inspect top spending categories.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Quarter Income" value={data?.monthlyIncome ?? 0} currency={currency} />
        <StatCard label="Quarter Expenses" value={data?.monthlyExpense ?? 0} currency={currency} />
        <StatCard label="Savings Rate" value={data?.savingsRate ?? 0} suffix="%" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Income vs Expense" />
          <div className="mt-4">
            <CashFlowBarComparison data={barData} currency={currency} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Category Share" />
          <div className="mt-4">
            <CategoryAllocationDonut data={data?.categoryBreakdown ?? []} currency={currency} />
            <div className="mt-3 space-y-1.5 text-xs">
              {(data?.categoryBreakdown ?? []).map((c) => (
                <div key={c.category} className="flex justify-between">
                  <span>{c.category}</span>
                  <span className="tabular-nums font-semibold">
                    {formatCurrency(c.amount, currency)} ({c.share}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
