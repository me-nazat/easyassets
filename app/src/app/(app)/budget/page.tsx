"use client";

import { useMemo, useState, type FormEvent } from "react";
import useSWR from "swr";
import { motion, useReducedMotion } from "framer-motion";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { formatCurrency } from "@/lib/currency";
import { getMonthBounds, toIsoDate, toMonthKey } from "@/lib/dateUtils";
import { INSTANT_TRANSITION, MOTION } from "@/lib/motion";
import type { DashboardSummary } from "@/lib/types";
import { cn } from "@/lib/utils";
import { BudgetBulletBar, BudgetWaterfallDiagram } from "@/components/charts/diagrams";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { EmptyState } from "@/components/ui/EmptyState";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { Select } from "@/components/ui/Select";
import { StatCard } from "@/components/ui/StatCard";
import { Toggle } from "@/components/ui/Toggle";
import { toast } from "@/components/ui/Toast";

interface BudgetItem {
  id: number;
  category: string;
  limit: number;
  spent: number;
  currency: string;
  periodType: string;
  rolloverEnabled: boolean;
}

export default function BudgetPage() {
  const { user, currency } = useApp();
  const reduced = useReducedMotion();
  const monthKey = toMonthKey();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Food");
  const [limit, setLimit] = useState("");
  const [periodType, setPeriodType] = useState<"monthly" | "weekly" | "biweekly" | "custom">(
    "monthly"
  );
  const [customRange, setCustomRange] = useState({
    start: `${monthKey}-01`,
    end: toIsoDate(),
  });
  const [rollover, setRollover] = useState(false);
  const [hoveredId, setHoveredId] = useState<number | null>(null);

  const { data, isLoading, error, mutate } = useSWR<{ budgets: BudgetItem[] }>(
    user ? `/api/budgets?month=${monthKey}` : null
  );
  const { data: dashData } = useSWR<DashboardSummary>(
    user ? `/api/dashboard?month=${monthKey}&currency=${currency}` : null
  );

  const budgets = useMemo(() => {
    const raw = data?.budgets ?? [];
    const q = search.trim().toLowerCase();
    return q ? raw.filter((b) => b.category.toLowerCase().includes(q)) : raw;
  }, [data, search]);

  const allBudgets = data?.budgets ?? [];
  const totalLimit = allBudgets.reduce((s, b) => s + b.limit, 0);
  const totalSpent = allBudgets.reduce((s, b) => s + b.spent, 0);
  const health =
    totalLimit > 0
      ? Math.max(0, Math.min(100, Math.round((1.15 - totalSpent / totalLimit) * 100)))
      : 100;

  const bounds = getMonthBounds(monthKey);
  const todayDay = Math.max(1, Math.min(bounds.daysInMonth, new Date().getUTCDate()));
  const daysRemaining = Math.max(0, bounds.daysInMonth - todayDay);

  const gaugeRadius = 42;
  const gaugeCirc = 2 * Math.PI * gaugeRadius;
  const gaugeOffset = gaugeCirc * (1 - health / 100);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    const [y, m] = monthKey.split("-").map(Number);
    try {
      await apiFetch("/api/budgets", {
        method: "POST",
        body: JSON.stringify({
          category,
          limit: Number(limit),
          currency,
          month: m,
          year: y,
          periodType,
          rolloverEnabled: rollover,
        }),
      });
      toast.success("Budget guardrail saved");
      setLimit("");
      setOpen(false);
      mutate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save budget");
    }
  }

  async function handleToggleRollover(b: BudgetItem) {
    if (!user) return;
    const [y, m] = monthKey.split("-").map(Number);
    await apiFetch("/api/budgets", {
      method: "POST",
      body: JSON.stringify({
        category: b.category,
        limit: b.limit,
        currency: b.currency,
        month: m,
        year: y,
        periodType: b.periodType,
        rolloverEnabled: !b.rolloverEnabled,
      }),
    });
    toast.success(`${b.category} rollover ${!b.rolloverEnabled ? "enabled" : "disabled"}`);
    mutate();
  }

  async function handleDelete(id: number) {
    const prev = data?.budgets ?? [];
    await mutate({ budgets: prev.filter((b) => b.id !== id) }, false);
    await apiFetch(`/api/budgets?id=${id}`, { method: "DELETE" });
    toast.success("Budget removed");
    mutate();
  }

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Spending Controls"
          title="Budgets & Guardrails"
          subtitle="Hover or focus any category meter for projected month-end burn, days remaining, and rollover."
          actions={
            <>
              <div className="w-48">
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  leftAdornment={<MaterialIcon name="search" size={20} />}
                  placeholder="Filter category..."
                />
              </div>
              <Button
                size="sm"
                sheen
                onClick={() => setOpen(true)}
                leftIcon={<MaterialIcon name="add" size={20} />}
              >
                Set Budget
              </Button>
            </>
          }
        />
      </PageSection>

      {!user ? (
        <GuestGuard actionLabel="Sign in to create and track monthly category budgets">
          <></>
        </GuestGuard>
      ) : null}

      {/* Asymmetric 7 / 5 Budget Health Hero + Allocation Summary */}
      <PageSection stage="kpi" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card elevated className="lg:col-span-7 flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="relative h-24 w-24 shrink-0 flex items-center justify-center">
              <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                <circle
                  cx="50"
                  cy="50"
                  r={gaugeRadius}
                  fill="none"
                  stroke="var(--ea-surface)"
                  strokeWidth="9"
                />
                <motion.circle
                  cx="50"
                  cy="50"
                  r={gaugeRadius}
                  fill="none"
                  stroke={
                    health >= 75
                      ? "var(--color-accent-emerald)"
                      : health >= 50
                        ? "var(--color-accent-amber)"
                        : "var(--color-accent-rose)"
                  }
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={gaugeCirc}
                  initial={reduced ? false : { strokeDashoffset: gaugeCirc }}
                  animate={{ strokeDashoffset: gaugeOffset }}
                  transition={
                    reduced
                      ? INSTANT_TRANSITION
                      : { duration: MOTION.durations.draw, ease: MOTION.easings.emphasized }
                  }
                />
              </svg>
              <div className="absolute text-center">
                <AnimatedCounter
                  value={health}
                  className="font-heading text-xl font-bold tabular-nums text-[var(--ea-ink)]"
                />
                <span className="block text-[9px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
                  Health
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <h2 className="font-heading text-lg font-semibold text-[var(--ea-ink)]">
                  Budget Health Score
                </h2>
                <Badge tone={health >= 75 ? "emerald" : health >= 50 ? "amber" : "rose"}>
                  {monthKey}
                </Badge>
              </div>
              <p className="text-xs text-[var(--ea-ink-secondary)] tabular-nums">
                Spent {formatCurrency(totalSpent, currency)} of {formatCurrency(totalLimit, currency)} total cap ·{" "}
                {daysRemaining} days remaining
              </p>
            </div>
          </div>
        </Card>

        <StatCard
          className="lg:col-span-5"
          label="Remaining Budget Room"
          value={Math.max(0, totalLimit - totalSpent)}
          currency={currency}
          delta={`${allBudgets.length} active caps`}
          deltaTone={totalSpent > totalLimit ? "rose" : "emerald"}
          hint={`${daysRemaining} days left in cycle`}
          icon={<MaterialIcon name="pie_chart" size={20} />}
          sparklineTone={totalSpent > totalLimit ? "rose" : "emerald"}
        />
      </PageSection>

      {/* Budget Waterfall Diagram: Income/Pool -> Category Deductions -> Remaining Net */}
      <PageSection stage="chart">
        <Card>
          <CardHeader
            title="Cash-Flow Budget Waterfall"
            subtitle="Period inflows stepping down across category spend guardrails into remaining savings"
            action={<Badge tone={totalSpent > totalLimit ? "rose" : "emerald"}>{monthKey}</Badge>}
          />
          <div className="mt-4">
            <BudgetWaterfallDiagram
              monthlyIncome={dashData?.monthlyIncome ?? 0}
              budgets={allBudgets}
              currency={currency}
              loading={Boolean(user && isLoading && !data)}
              error={error instanceof Error ? error.message : undefined}
              onRetry={() => void mutate()}
            />
          </div>
        </Card>
      </PageSection>

      {budgets.length === 0 ? (
        <EmptyState
          illustration="chart"
          icon={<MaterialIcon name="pie_chart" size={20} />}
          title="No category budgets configured"
          description="Set spending limits per category with optional unused-balance rollover."
          actionLabel="Create First Budget"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
          {budgets.map((b, idx) => {
            const pct = b.limit > 0 ? Math.round((b.spent / b.limit) * 100) : 0;
            const isOver = pct >= 100;
            const isPulsingRose = pct >= 90 && pct < 100;
            const isAmber = pct >= 75 && pct < 90;
            const projectedBurn = Math.round((b.spent / todayDay) * bounds.daysInMonth);

            return (
              <Card
                key={b.id}
                className={cn(
                  "space-y-3 relative",
                  idx === 0 && budgets.length % 2 === 1 ? "md:col-span-12" : "md:col-span-6"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-heading text-base font-semibold text-[var(--ea-ink)]">
                        {b.category}
                      </h3>
                      <Badge
                        tone={isOver || isPulsingRose ? "rose" : isAmber ? "amber" : "emerald"}
                      >
                        {isOver ? "Over Budget" : `${pct}%`}
                      </Badge>
                    </div>
                    <p className="text-xs text-[var(--ea-ink-muted)] mt-0.5">
                      {b.periodType} {b.rolloverEnabled ? "· Rollover ON" : "· Rollover OFF"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleToggleRollover(b)}
                      className="rounded-[var(--ea-radius-sm)] border border-[var(--ea-border)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ea-ink-secondary)] hover:bg-[var(--ea-surface-hover)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer"
                    >
                      {b.rolloverEnabled ? "Rollover ON" : "Enable Rollover"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(b.id)}
                      aria-label="Delete budget"
                      className="flex h-8 w-8 items-center justify-center rounded-[var(--ea-radius-sm)] text-[var(--ea-ink-muted)] hover:bg-accent-rose/10 hover:text-[var(--ea-rose-text)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer"
                    >
                      <MaterialIcon name="delete" size={20} />
                    </button>
                  </div>
                </div>

                <div
                  tabIndex={0}
                  onMouseEnter={() => setHoveredId(b.id)}
                  onFocus={() => setHoveredId(b.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onBlur={() => setHoveredId(null)}
                  className="relative py-1 cursor-help focus-visible:outline-none"
                >
                  <BudgetBulletBar
                    category={b.category}
                    spent={b.spent}
                    limit={b.limit}
                    projected={projectedBurn}
                    currency={b.currency}
                  />

                  {hoveredId === b.id ? (
                    <div
                      role="tooltip"
                      className="mt-2 rounded-[var(--radius-control)] border border-[var(--ea-border-strong)] bg-[var(--ea-surface-2)] px-3 py-2 text-[11px] text-[var(--ea-ink)] flex flex-wrap items-center justify-between gap-2 shadow-[var(--ea-elev-3)]"
                    >
                      <span className="tabular-nums">
                        {formatCurrency(b.spent, b.currency)} / {formatCurrency(b.limit, b.currency)}
                      </span>
                      <span className="tabular-nums text-[var(--ea-ink-secondary)]">
                        {daysRemaining}d left · Proj. burn:{" "}
                        <strong className={projectedBurn > b.limit ? "text-[var(--ea-rose-text)]" : "text-[var(--ea-emerald-text)]"}>
                          {formatCurrency(projectedBurn, b.currency)}
                        </strong>
                      </span>
                    </div>
                  ) : null}
                </div>

                <div className="flex justify-between text-xs text-[var(--ea-ink-secondary)] tabular-nums">
                  <span>Spent: {formatCurrency(b.spent, b.currency)}</span>
                  <span>Limit: {formatCurrency(b.limit, b.currency)}</span>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Configure Category Budget">
        <form onSubmit={handleCreate} className="space-y-4">
          <Select
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={[
              "Food",
              "Transport",
              "Housing",
              "Utilities",
              "Shopping",
              "Health",
              "Entertainment",
              "Education",
              "Travel",
              "Other",
            ].map((c) => ({ value: c, label: c }))}
          />
          <Input
            label="Spending Limit"
            type="number"
            min="1"
            required
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            placeholder="15000"
          />
          <Select
            label="Period"
            value={periodType}
            onChange={(e) =>
              setPeriodType(e.target.value as "monthly" | "weekly" | "biweekly" | "custom")
            }
            options={[
              { value: "monthly", label: "Monthly" },
              { value: "weekly", label: "Weekly" },
              { value: "biweekly", label: "Bi-weekly" },
              { value: "custom", label: "Custom Date Range" },
            ]}
          />
          {periodType === "custom" ? (
            <DateRangePicker value={customRange} onChange={setCustomRange} />
          ) : null}
          <Toggle
            checked={rollover}
            onChange={setRollover}
            label="Roll over unused budget to next month"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Budget</Button>
          </div>
        </form>
      </Modal>
    </PageIntro>
  );
}
