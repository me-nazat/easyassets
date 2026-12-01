"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import useSWR from "swr";
import { AnimatePresence, motion } from "framer-motion";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { getMonthBounds, toIsoDate, toMonthKey } from "@/lib/dateUtils";
import { getCategoryColorVar } from "@/lib/design-tokens";
import { deltaSemantics } from "@/lib/finance-math";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import type { DashboardSummary } from "@/lib/types";
import { BudgetBulletBar, BudgetWaterfallDiagram } from "@/components/charts/diagrams";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Money } from "@/components/ui/Money";
import { Modal } from "@/components/ui/Modal";
import { MotionList, MotionListItem } from "@/components/ui/MotionList";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { Select } from "@/components/ui/Select";
import { RouteSkeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/ui/StatCard";
import { SurfaceErrorState } from "@/components/ui/SurfaceState";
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
  const { user, loadingUser, currency } = useApp();
  const { enabled } = useMotionSafe();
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
  const [savingBudget, setSavingBudget] = useState(false);
  const [togglingRolloverId, setTogglingRolloverId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [highlightedId, setHighlightedId] = useState<number | null>(null);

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
  const [todayDay, setTodayDay] = useState<number>(1);
  useEffect(() => {
    const dayStr = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Dhaka",
      day: "numeric",
    }).format(new Date());
    const parsedDay = Number(dayStr) || new Date().getUTCDate();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTodayDay(Math.max(1, Math.min(bounds.daysInMonth, parsedDay)));
  }, [bounds.daysInMonth]);
  const daysRemaining = Math.max(0, bounds.daysInMonth - todayDay);

  const gaugeRadius = 42;
  const gaugeCirc = 2 * Math.PI * gaugeRadius;
  const gaugeOffset = gaugeCirc * (1 - health / 100);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    const [y, m] = monthKey.split("-").map(Number);
    setSavingBudget(true);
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
    } finally {
      setSavingBudget(false);
    }
  }

  async function handleToggleRollover(b: BudgetItem) {
    if (!user || togglingRolloverId === b.id) return;
    setTogglingRolloverId(b.id);
    const [y, m] = monthKey.split("-").map(Number);
    const snapshot = data?.budgets ?? [];
    const nextRollover = !b.rolloverEnabled;
    setHighlightedId(b.id);
    window.setTimeout(() => setHighlightedId((cur) => (cur === b.id ? null : cur)), MOTION.durationsMs.tintFade);
    await mutate(
      {
        budgets: snapshot.map((item) =>
          item.id === b.id ? { ...item, rolloverEnabled: nextRollover } : item
        ),
      },
      false
    );
    try {
      await apiFetch("/api/budgets", {
        method: "POST",
        body: JSON.stringify({
          category: b.category,
          limit: b.limit,
          currency: b.currency,
          month: m,
          year: y,
          periodType: b.periodType,
          rolloverEnabled: nextRollover,
        }),
      });
      toast.success(`${b.category} rollover ${nextRollover ? "enabled" : "disabled"}`);
      void mutate();
    } catch (err) {
      await mutate({ budgets: snapshot }, false);
      toast.error(err instanceof Error ? err.message : "Could not update rollover — reverted");
    } finally {
      setTogglingRolloverId(null);
    }
  }

  async function handleDelete(id: number) {
    if (deletingId !== null) return;
    setDeletingId(id);
    const prev = data?.budgets ?? [];
    await mutate({ budgets: prev.filter((b) => b.id !== id) }, false);
    try {
      await apiFetch(`/api/budgets?id=${id}`, { method: "DELETE" });
      toast.success("Budget removed");
      void mutate();
    } catch (err) {
      await mutate({ budgets: prev }, false);
      toast.error(err instanceof Error ? err.message : "Delete failed — restored budget");
    } finally {
      setDeletingId(null);
    }
  }

  if (loadingUser || (user && isLoading && !data && !error)) {
    return <RouteSkeleton preset="kpis-charts" />;
  }

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Spending Controls"
          title="Budgets & Guardrails"
          subtitle="Monitor category spending limits, rollover balances, and projected burn."
          actions={
            <>
              <div className="w-48">
                <Input
                  compact
                  value={search}
                  clearable
                  onClear={() => setSearch("")}
                  onChange={(e) => setSearch(e.target.value)}
                  leftAdornment={<AppIcon name="search" size={20} />}
                  placeholder="Filter category..."
                />
              </div>
              <Button
                size="sm"
                sheen
                onClick={() => setOpen(true)}
                leftIcon={<AppIcon name="add" size={20} />}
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

      {error ? (
        <SurfaceErrorState
          message={error instanceof Error ? error.message : "Failed to load budget guardrails"}
          onRetry={() => void mutate()}
        />
      ) : (
        <>
          <PageSection stage="kpi" className="grid grid-cols-1 gap-[var(--space-4)] lg:grid-cols-12">
            <Card tier="hero" className="lg:col-span-7 flex flex-wrap items-center justify-between gap-6">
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
                      initial={enabled ? { strokeDashoffset: gaugeCirc } : false}
                      animate={{ strokeDashoffset: gaugeOffset }}
                      transition={
                        enabled
                          ? SPRINGS.gentle
                          : INSTANT_TRANSITION
                      }
                    />
                  </svg>
                  <div className="absolute text-center">
                    <AnimatedCounter
                      value={health}
                      className="font-heading text-xl font-bold tabular-nums text-[var(--ea-ink)]"
                    />
                    <span className="block ea-eyebrow text-[var(--ea-ink-muted)]">
                      Health
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <h2 className="font-heading text-[length:var(--text-heading)] font-semibold text-[var(--ea-ink)]">
                      Budget Health Score
                    </h2>
                    <Badge tone={health >= 75 ? "emerald" : health >= 50 ? "amber" : "rose"}>
                      {monthKey}
                    </Badge>
                  </div>
                  <p className="text-[length:var(--text-small)] text-[var(--ea-ink-secondary)] tabular-nums">
                    Spent <AnimatedCounter value={totalSpent} currency={currency} /> of{" "}
                    <AnimatedCounter value={totalLimit} currency={currency} /> total cap · {daysRemaining} days remaining
                  </p>
                </div>
              </div>
            </Card>

            {(() => {
              const overPct =
                totalLimit > 0
                  ? Math.round(((totalSpent - totalLimit) / totalLimit) * 1000) / 10
                  : 0;
              const budgetSem = deltaSemantics("expense", overPct, "monthly cap");
              return (
                <StatCard
                  className="lg:col-span-5"
                  label="Remaining Budget Room"
                  value={Math.max(0, totalLimit - totalSpent)}
                  currency={currency}
                  delta={`${allBudgets.length} active guardrails`}
                  deltaTone={budgetSem.tone}
                  deltaArrow={budgetSem.arrow}
                  deltaTitle={budgetSem.title}
                  iconTone={budgetSem.tone === "rose" ? "rose" : budgetSem.tone === "amber" ? "amber" : "emerald"}
                  hint={`${daysRemaining} days left in cycle`}
                  icon={<AppIcon name="pie_chart" size={20} />}
                  sparklineTone={budgetSem.tone === "rose" ? "rose" : budgetSem.tone === "amber" ? "amber" : "emerald"}
                />
              );
            })()}
          </PageSection>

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
              illustration="budgets"
              icon={<AppIcon name="pie_chart" size={20} />}
              title="No category budgets configured"
              description="Set spending limits per category with optional unused-balance rollover."
              actionLabel="Create First Budget"
              onAction={() => setOpen(true)}
            />
          ) : (
            <MotionList className="grid grid-cols-1 gap-5 md:grid-cols-12" stagger={MOTION.stagger.cards} layout="position">
              <AnimatePresence initial={false}>
                {budgets.map((b, idx) => {
                  const pct = b.limit > 0 ? Math.round((b.spent / b.limit) * 100) : 0;
                  const isOver = pct >= 100;
                  const isPulsingRose = pct >= 90 && pct < 100;
                  const isAmber = pct >= 75 && pct < 90;
                  const projectedBurn = Math.round((b.spent / todayDay) * bounds.daysInMonth);
                  const isFlashing = highlightedId === b.id;

                  return (
                    <MotionListItem
                      key={b.id}
                      index={idx}
                      stagger={MOTION.stagger.cards}
                      layout="position"
                      className={
                        idx === 0 && budgets.length % 2 === 1 ? "md:col-span-12" : "md:col-span-6"
                      }
                    >
                      <Card className="space-y-3 relative h-full overflow-hidden">
                        {enabled && isFlashing ? (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 rounded-[inherit] border border-primary/85 ea-row-flash-bar"
                          />
                        ) : null}
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: getCategoryColorVar(b.category) }}
                                aria-hidden="true"
                              />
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
                            <Button
                              size="sm"
                              variant="secondary"
                              loading={togglingRolloverId === b.id}
                              onClick={() => void handleToggleRollover(b)}
                              className="h-7 px-2.5 text-[11px]"
                            >
                              {b.rolloverEnabled ? "Rollover ON" : "Enable Rollover"}
                            </Button>
                            <IconButton
                              label="Delete budget"
                              loading={deletingId === b.id}
                              onClick={() => void handleDelete(b.id)}
                              className="h-8 w-8 text-[var(--ea-ink-muted)] hover:bg-accent-rose/10 hover:text-[var(--ea-rose-text)]"
                            >
                              <AppIcon name="delete" size={20} />
                            </IconButton>
                          </div>
                        </div>

                        <div className="py-1">
                          <BudgetBulletBar
                            category={b.category}
                            spent={b.spent}
                            limit={b.limit}
                            projected={projectedBurn}
                            daysRemaining={daysRemaining}
                            currency={b.currency}
                            staggerDelay={Math.min(idx, MOTION.stagger.maxRowStagger) * MOTION.stagger.cards}
                            pulseNearLimit
                          />
                        </div>

                        <div className="flex justify-between text-xs text-[var(--ea-ink-secondary)] tabular-nums">
                          <span>Spent: <Money value={b.spent} currency={b.currency} /></span>
                          <span>Limit: <Money value={b.limit} currency={b.currency} /></span>
                        </div>
                      </Card>
                    </MotionListItem>
                  );
                })}
              </AnimatePresence>
            </MotionList>
          )}
        </>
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
            <Button type="submit" loading={savingBudget}>Save Budget</Button>
          </div>
        </form>
      </Modal>
    </PageIntro>
  );
}
