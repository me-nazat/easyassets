"use client";

import { useState, type FormEvent } from "react";
import useSWR from "swr";
import { motion, useReducedMotion } from "framer-motion";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { formatCurrency } from "@/lib/currency";
import { fireMilestoneConfetti, INSTANT_TRANSITION, MOTION } from "@/lib/motion";
import type { DashboardSummary } from "@/lib/types";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { toast } from "@/components/ui/Toast";

interface GoalRow {
  id: number;
  name: string;
  targetAmount: number;
  savedAmount: number;
  currency: string;
  deadline: string | null;
}

function GoalRing({
  saved,
  target,
  reduced,
}: {
  saved: number;
  target: number;
  reduced: boolean | null;
}) {
  const pct = target > 0 ? Math.min(100, Math.max(0, Math.round((saved / target) * 100))) : 0;
  const r = 34;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - pct / 100);

  return (
    <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
      <svg className="h-20 w-20 -rotate-90" viewBox="0 0 84 84" aria-hidden="true">
        <circle
          cx="42"
          cy="42"
          r={r}
          fill="none"
          stroke="var(--ea-surface-2)"
          strokeWidth="8"
        />
        <motion.circle
          cx="42"
          cy="42"
          r={r}
          fill="none"
          stroke={pct >= 100 ? "var(--color-accent-emerald)" : "var(--color-primary)"}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={reduced ? false : { strokeDashoffset: c }}
          animate={{ strokeDashoffset: offset }}
          transition={
            reduced
              ? INSTANT_TRANSITION
              : { duration: MOTION.durations.draw, ease: MOTION.easings.emphasized }
          }
        />
      </svg>
      <AnimatedCounter
        value={pct}
        suffix="%"
        className="absolute font-heading text-sm font-bold tabular-nums text-[var(--ea-ink)]"
      />
    </div>
  );
}

export default function GoalsPage() {
  const { user, currency } = useApp();
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [deadline, setDeadline] = useState("");

  const { data, mutate } = useSWR<{ goals: GoalRow[] }>(user ? "/api/goals" : null);
  const { data: dash } = useSWR<DashboardSummary>(
    user ? `/api/dashboard?currency=${currency}` : null
  );

  const goals = (data?.goals ?? []).filter((g) =>
    search.trim() ? g.name.toLowerCase().includes(search.trim().toLowerCase()) : true
  );

  const savingsRate = dash?.savingsRate ?? 0;
  const monthlySurplus = dash?.netSavings ?? 0;

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    await apiFetch("/api/goals", {
      method: "POST",
      body: JSON.stringify({
        name,
        targetAmount: Number(targetAmount),
        currency,
        deadline: deadline || null,
      }),
    });
    toast.success("Savings goal created");
    setName("");
    setTargetAmount("");
    setDeadline("");
    setOpen(false);
    mutate();
  }

  async function handleQuickContribute(goal: GoalRow, amount: number, originEl?: HTMLElement | null) {
    if (!user) return;
    const prev = data?.goals ?? [];
    const nextSaved = goal.savedAmount + amount;
    await mutate(
      {
        goals: prev.map((g) =>
          g.id === goal.id ? { ...g, savedAmount: nextSaved } : g
        ),
      },
      false
    );

    try {
      await apiFetch("/api/goals", {
        method: "PATCH",
        body: JSON.stringify({ id: goal.id, addAmount: amount }),
      });
      if (goal.savedAmount < goal.targetAmount && nextSaved >= goal.targetAmount) {
        fireMilestoneConfetti(originEl);
        toast.success(`Milestone reached: "${goal.name}" is 100% funded`);
      } else {
        toast.success(`Added ${formatCurrency(amount, goal.currency)} to ${goal.name}`);
      }
      mutate();
    } catch (err) {
      await mutate({ goals: prev }, false);
      toast.error(err instanceof Error ? err.message : "Contribution failed — rolled back");
    }
  }

  async function handleDelete(id: number) {
    const prev = data?.goals ?? [];
    await mutate({ goals: prev.filter((g) => g.id !== id) }, false);
    await apiFetch(`/api/goals?id=${id}`, { method: "DELETE" });
    toast.success("Goal removed");
    mutate();
  }

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Wealth & Planning"
          title="Savings & Wealth Goals"
          subtitle="One-tap contributions with progress rings synced to your monthly savings rate."
          actions={
            <>
              <div className="w-48">
                <Input
                  value={search}
                  leftAdornment={<MaterialIcon name="search" size={20} />}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search goals..."
                />
              </div>
              <Button
                size="sm"
                sheen
                onClick={() => setOpen(true)}
                leftIcon={<MaterialIcon name="add" size={20} />}
              >
                New Goal
              </Button>
            </>
          }
        />
      </PageSection>

      {!user ? (
        <GuestGuard actionLabel="Sign in to create and fund savings goals">
          <></>
        </GuestGuard>
      ) : null}

      <PageSection stage="kpi">
        <Card elevated className="flex flex-wrap items-center justify-between gap-4 border-primary/25">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-primary-text)]">
                Overall Savings Rate
              </span>
              <Badge tone={savingsRate >= 20 ? "emerald" : "amber"}>
                {savingsRate}% of Income
              </Badge>
            </div>
            <p className="font-heading text-2xl font-bold tabular-nums text-[var(--ea-ink)]">
              <AnimatedCounter value={monthlySurplus} currency={currency} />{" "}
              <span className="text-sm font-normal text-[var(--ea-ink-muted)]">
                current month funding capacity
              </span>
            </p>
          </div>
          <div className="text-right text-xs text-[var(--ea-ink-secondary)] tabular-nums">
            <p>{goals.length} active {goals.length === 1 ? "goal" : "goals"}</p>
            <p>
              Total reserved:{" "}
              <strong className="text-[var(--ea-ink)]">
                <AnimatedCounter
                  value={goals.reduce((s, g) => s + g.savedAmount, 0)}
                  currency={currency}
                />
              </strong>
            </p>
          </div>
        </Card>
      </PageSection>

      {goals.length === 0 ? (
        <EmptyState
          illustration="chart"
          icon={<MaterialIcon name="flag" size={20} />}
          title="No savings goals yet"
          description="Set an emergency fund, travel reserve, or down-payment target."
          actionLabel="Create First Goal"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {goals.map((g) => {
            const remaining = Math.max(0, g.targetAmount - g.savedAmount);
            return (
              <Card key={g.id} className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <GoalRing saved={g.savedAmount} target={g.targetAmount} reduced={reduced} />
                    <div className="min-w-0">
                      <h3 className="truncate font-heading text-base font-semibold text-[var(--ea-ink)]">
                        {g.name}
                      </h3>
                      <p className="text-xs text-[var(--ea-ink-secondary)] tabular-nums mt-0.5">
                        {formatCurrency(g.savedAmount, g.currency)} /{" "}
                        {formatCurrency(g.targetAmount, g.currency)}
                      </p>
                      <p className="text-[11px] text-[var(--ea-ink-muted)] mt-0.5">
                        {g.deadline ? `Deadline ${g.deadline}` : "Open deadline"} ·{" "}
                        {remaining === 0
                          ? "Funded"
                          : `${formatCurrency(remaining, g.currency)} left`}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDelete(g.id)}
                    aria-label="Delete goal"
                    className="flex h-8 w-8 items-center justify-center rounded-[var(--ea-radius-sm)] text-[var(--ea-ink-muted)] hover:bg-accent-rose/10 hover:text-[var(--ea-rose-text)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer"
                  >
                    <MaterialIcon name="delete" size={20} />
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 pt-3 border-t border-[var(--ea-divider)]">
                  {[500, 1000, 5000].map((amt) => (
                    <Button
                      key={amt}
                      size="sm"
                      variant="secondary"
                      onClick={(e) => void handleQuickContribute(g, amt, e.currentTarget)}
                    >
                      + {formatCurrency(amt, g.currency)}
                    </Button>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Create Savings Goal">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            label="Goal Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Emergency Fund"
          />
          <Input
            label="Target Amount"
            type="number"
            min="1"
            required
            value={targetAmount}
            onChange={(e) => setTargetAmount(e.target.value)}
          />
          <Input
            label="Target Date"
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Goal</Button>
          </div>
        </form>
      </Modal>
    </PageIntro>
  );
}
