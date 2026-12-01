"use client";

import { useState, type FormEvent } from "react";
import useSWR from "swr";
import { motion } from "framer-motion";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { formatCurrency } from "@/lib/currency";
import { fireMilestoneConfetti, INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { DashboardSummary } from "@/lib/types";
import { Sparkline } from "@/components/charts/Sparkline";
import { GoalBulletBar } from "@/components/charts/diagrams";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Money } from "@/components/ui/Money";
import { MotionList, MotionListItem } from "@/components/ui/MotionList";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { Skeleton } from "@/components/ui/Skeleton";
import { SurfaceState } from "@/components/ui/SurfaceState";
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
  enabled,
}: {
  saved: number;
  target: number;
  enabled: boolean;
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
          initial={enabled ? { strokeDashoffset: c } : false}
          animate={{ strokeDashoffset: offset }}
          transition={enabled ? SPRINGS.gentle : INSTANT_TRANSITION}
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
  const { enabled } = useMotionSafe();
  const [pulsingGoalId, setPulsingGoalId] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [deadline, setDeadline] = useState("");
  const [creating, setCreating] = useState(false);
  const [contributingKey, setContributingKey] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const { data, isLoading, error, mutate } = useSWR<{ goals: GoalRow[] }>(user ? "/api/goals" : null);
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
    if (creating) return;
    setCreating(true);
    try {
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
    } finally {
      setCreating(false);
    }
  }

  async function handleQuickContribute(goal: GoalRow, amount: number, originEl?: HTMLElement | null) {
    if (!user || contributingKey) return;
    setContributingKey(`${goal.id}:${amount}`);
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
    } finally {
      setContributingKey(null);
    }
  }

  async function handleDelete(id: number) {
    if (deletingId !== null) return;
    setDeletingId(id);
    const prev = data?.goals ?? [];
    await mutate({ goals: prev.filter((g) => g.id !== id) }, false);
    try {
      await apiFetch(`/api/goals?id=${id}`, { method: "DELETE" });
      toast.success("Goal removed");
      void mutate();
    } catch (err) {
      await mutate({ goals: prev }, false);
      toast.error(err instanceof Error ? err.message : "Delete failed — goal restored");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Wealth & Planning"
          title="Savings & Wealth Goals"
          subtitle="Fund targets and track completion synced to your monthly surplus."
          actions={
            <>
              <div className="w-48">
                <Input
                  compact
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

      <SurfaceState
        loading={isLoading && !data}
        error={error}
        isEmpty={goals.length === 0}
        onRetry={() => void mutate()}
        skeleton={
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Skeleton className="h-36 w-full rounded-[var(--ea-radius-lg)]" />
            <Skeleton className="h-36 w-full rounded-[var(--ea-radius-lg)]" />
          </div>
        }
        emptyProps={{
          illustration: "goals",
          icon: <MaterialIcon name="flag" size={20} />,
          title: "No savings goals yet",
          description: "Set an emergency fund, travel reserve, or down-payment target.",
          actionLabel: "Create First Goal",
          onAction: () => setOpen(true),
        }}
      >
        <MotionList className="grid grid-cols-1 gap-5 md:grid-cols-12" stagger={MOTION.stagger.cards} layout="position">
          {goals.map((g, idx) => {
            const remaining = Math.max(0, g.targetAmount - g.savedAmount);
            const isPulsing = enabled && pulsingGoalId === g.id;
            const paceSeries = dash?.sparklines.netSavings ?? [];
            const paceLabels = dash?.monthlyTrends.map((m) => m.month);
            const span =
              idx === 0 && goals.length > 1
                ? "md:col-span-7"
                : idx === 1
                  ? "md:col-span-5"
                  : "md:col-span-6";
            return (
              <MotionListItem key={g.id} index={idx} stagger={MOTION.stagger.cards} layout="position" className={span}>
                <motion.div
                  animate={isPulsing ? { scale: [1, 1.02, 1] } : { scale: 1 }}
                  transition={enabled ? SPRINGS.bouncy : INSTANT_TRANSITION}
                  className="h-full"
                >
                  <Card tier={idx === 0 ? "hero" : "standard"} className={cn("space-y-4 h-full", isPulsing && "border-accent-emerald/50")}>
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4 min-w-0">
                        <GoalRing saved={g.savedAmount} target={g.targetAmount} enabled={enabled} />
                        <div className="min-w-0">
                          <h3 className="truncate font-heading text-base font-semibold text-[var(--ea-ink)]">
                            {g.name}
                          </h3>
                          <p className="text-xs text-[var(--ea-ink-secondary)] tabular-nums mt-0.5">
                            <Money value={g.savedAmount} currency={g.currency} /> /{" "}
                            <Money value={g.targetAmount} currency={g.currency} />
                          </p>
                          <p className="text-[11px] text-[var(--ea-ink-muted)] mt-0.5">
                            {g.deadline ? `Deadline ${g.deadline}` : "Open deadline"} ·{" "}
                            {remaining === 0
                              ? "Funded"
                              : <><Money value={remaining} currency={g.currency} /> left</>}
                          </p>
                        </div>
                      </div>
                      <IconButton
                        label="Delete goal"
                        loading={deletingId === g.id}
                        onClick={() => void handleDelete(g.id)}
                        className="h-8 w-8 text-[var(--ea-ink-muted)] hover:bg-accent-rose/10 hover:text-[var(--ea-rose-text)]"
                      >
                        <MaterialIcon name="delete" size={20} />
                      </IconButton>
                    </div>

                    <GoalBulletBar
                      name={g.name}
                      saved={g.savedAmount}
                      target={g.targetAmount}
                      currency={g.currency}
                      staggerDelay={Math.min(idx, MOTION.stagger.maxCellStagger) * MOTION.stagger.illustration}
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--ea-divider)]">
                      <div className="flex flex-wrap gap-2">
                        {[500, 1000, 5000].map((amt) => (
                          <Button
                            key={amt}
                            size="sm"
                            variant="secondary"
                            loading={contributingKey === `${g.id}:${amt}`}
                            onClick={(e) => {
                              setPulsingGoalId(g.id);
                              window.setTimeout(() => setPulsingGoalId(null), MOTION.durationsMs.tintFade);
                              void handleQuickContribute(g, amt, e.currentTarget);
                            }}
                          >
                            + <Money value={amt} currency={g.currency} />
                          </Button>
                        ))}
                      </div>
                      <Sparkline
                        values={paceSeries}
                        labels={paceLabels}
                        tone="emerald"
                        deltaTint
                        showReferenceLine
                        tooltip
                        width={76}
                        height={20}
                        currency={g.currency}
                      />
                    </div>
                  </Card>
                </motion.div>
              </MotionListItem>
            );
          })}
        </MotionList>
      </SurfaceState>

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
            <Button type="submit" loading={creating}>Create Goal</Button>
          </div>
        </form>
      </Modal>
    </PageIntro>
  );
}
