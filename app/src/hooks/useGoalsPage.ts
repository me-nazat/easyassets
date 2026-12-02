"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import useSWR from "swr";
import type { BlockDescriptor } from "@/blocks";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { formatCurrency } from "@/lib/currency";
import { fireMilestoneConfetti, useMotionSafe } from "@/lib/motion";
import type { DashboardSummary } from "@/lib/types";
import { launchCurvedArcToken } from "@/components/ui/motion-primitives";
import { toast } from "@/components/ui/Toast";
import { usePeakEnd, usePerceivedLatency } from "@/components/motion";

export interface GoalRow {
  id: number;
  name: string;
  targetAmount: number;
  savedAmount: number;
  currency: string;
  deadline: string | null;
}

export function useGoalsPage() {
  const { user, currency } = useApp();
  const { enabled } = useMotionSafe();
  const peak = usePeakEnd();
  const latency = usePerceivedLatency();
  const ringRefs = useRef<Map<number, HTMLElement>>(new Map());

  const [burstGoal, setBurstGoal] = useState<{ id: number; seq: number }>({ id: 0, seq: 0 });
  const [pulsingGoalId, setPulsingGoalId] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [deadline, setDeadline] = useState("");
  const [creating, setCreating] = useState(false);
  const [contributingKey, setContributingKey] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [monthlyCommitTarget, setMonthlyCommitTarget] = useState(15000);

  const { data, isLoading, error, mutate } = useSWR<{ goals: GoalRow[] }>(user ? "/api/goals" : null);
  const { data: dash } = useSWR<DashboardSummary>(user ? `/api/dashboard?currency=${currency}` : null);

  const goals = useMemo(
    () =>
      (data?.goals ?? []).filter((g) =>
        search.trim() ? g.name.toLowerCase().includes(search.trim().toLowerCase()) : true
      ),
    [data?.goals, search]
  );

  const savingsRate = dash?.savingsRate ?? 0;
  const monthlySurplus = dash?.netSavings ?? 0;
  const totalSaved = useMemo(() => goals.reduce((s, g) => s + g.savedAmount, 0), [goals]);
  const totalTarget = useMemo(() => goals.reduce((s, g) => s + g.targetAmount, 0), [goals]);
  const primaryGoal = goals[0];

  const descriptors = useMemo<BlockDescriptor[]>(() => {
    const overallPct = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 77;
    const displaySaved = totalTarget > 0 ? totalSaved : 385000;
    const displayTarget = totalTarget > 0 ? totalTarget : 500000;
    const radialRings =
      goals.length > 0
        ? goals.slice(0, 4).map((g) => ({
            id: String(g.id),
            label: g.name,
            pct: g.targetAmount > 0 ? Math.min(100, Math.round((g.savedAmount / g.targetAmount) * 100)) : 0,
            amountLabel: formatCurrency(g.savedAmount, g.currency),
          }))
        : undefined;

    return [
      {
        id: "chart-radial-text",
        analyticsId: "goals-readiness-radial",
        props: {
          title: "Portfolio Goal Readiness",
          subtitle: `${savingsRate}% monthly savings velocity`,
          percent: overallPct,
          centerValue: formatCurrency(displaySaved, currency),
          centerLabel: `of ${formatCurrency(displayTarget, currency)}`,
          tone: overallPct >= 75 ? "emerald" : "primary",
        },
      },
      {
        id: "radial-chart",
        analyticsId: "goals-buckets-radial",
        props: {
          title: "Goal Completion Rings",
          subtitle: "Funded progress per active goal bucket",
          ...(radialRings ? { rings: radialRings } : {}),
        },
      },
      {
        id: "fraction",
        analyticsId: "goals-primary-fraction",
        props: {
          label: primaryGoal ? `${primaryGoal.name} Progress` : "Primary Reserve Progress",
          numerator: primaryGoal ? primaryGoal.savedAmount : displaySaved,
          denominator: primaryGoal ? primaryGoal.targetAmount : displayTarget,
          unitPrefix: currency === "BDT" ? "৳" : `${currency} `,
          caption: `${goals.length} active savings targets synced to monthly surplus`,
        },
      },
      {
        id: "progress",
        analyticsId: "goals-milestone-progress",
        props: {
          label: "Consolidated Milestone Coverage",
          value: displaySaved,
          max: Math.max(1, displayTarget),
          tone: overallPct >= 75 ? "emerald" : "primary",
          showLabel: true,
        },
      },
      {
        id: "slider",
        analyticsId: "goals-contribution-slider",
        props: {
          label: "Planned Monthly Deposit Allocation",
          defaultValue: monthlyCommitTarget,
          min: 1000,
          max: 100000,
          step: 1000,
          prefix: currency === "BDT" ? "৳" : `${currency} `,
        },
      },
      {
        id: "button",
        analyticsId: "goals-create-button",
        props: {
          label: "Create New Goal",
          variant: "primary",
          size: "sm",
          sheen: true,
        },
      },
      {
        id: "link",
        analyticsId: "goals-fire-link",
        props: {
          label: "Model long-term FIRE projection",
          href: "/fire",
          description: "Simulate compounding runway across your reserve buckets.",
          variant: "card",
        },
      },
    ];
  }, [goals, totalSaved, totalTarget, primaryGoal, savingsRate, currency, monthlyCommitTarget]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    try {
      await latency.run(async () => {
        await apiFetch("/api/goals", {
          method: "POST",
          body: JSON.stringify({
            name,
            targetAmount: Number(targetAmount),
            currency,
            deadline: deadline || null,
          }),
        });
      });
      peak.resolve();
      toast.success("Savings goal created");
      setName("");
      setTargetAmount("");
      setDeadline("");
      setOpen(false);
      void mutate();
    } finally {
      setCreating(false);
    }
  }

  async function handleQuickContribute(goal: GoalRow, amount: number, originEl?: HTMLElement | null) {
    if (!user || contributingKey) return;
    setContributingKey(`${goal.id}:${amount}`);
    const ringEl = ringRefs.current.get(goal.id);
    if (enabled && originEl && ringEl) {
      launchCurvedArcToken({ sourceEl: originEl, targetEl: ringEl, label: `+${amount}` });
    }
    setBurstGoal({ id: goal.id, seq: (burstGoal.seq || 0) + 1 });
    const prev = data?.goals ?? [];
    const nextSaved = goal.savedAmount + amount;

    try {
      await latency.run(
        async () => {
          await apiFetch("/api/goals", {
            method: "PATCH",
            body: JSON.stringify({ id: goal.id, addAmount: amount }),
          });
        },
        () => {
          void mutate(
            {
              goals: prev.map((g) => (g.id === goal.id ? { ...g, savedAmount: nextSaved } : g)),
            },
            false
          );
        }
      );
      if (goal.savedAmount < goal.targetAmount && nextSaved >= goal.targetAmount) {
        fireMilestoneConfetti(originEl);
        peak.climax(1200);
        toast.success(`Milestone reached: "${goal.name}" is 100% funded`);
      } else {
        peak.resolve();
        toast.success(`Added ${formatCurrency(amount, goal.currency)} to ${goal.name}`);
      }
      void mutate();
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

  function setGoalRingRef(goalId: number, el: HTMLElement | null) {
    if (el) ringRefs.current.set(goalId, el);
    else ringRefs.current.delete(goalId);
  }

  return {
    user,
    currency,
    peak,
    latency,
    setGoalRingRef,
    burstGoal,
    pulsingGoalId,
    setPulsingGoalId,
    open,
    setOpen,
    search,
    setSearch,
    name,
    setName,
    targetAmount,
    setTargetAmount,
    deadline,
    setDeadline,
    creating,
    contributingKey,
    deletingId,
    monthlyCommitTarget,
    setMonthlyCommitTarget,
    data,
    dash,
    isLoading,
    error,
    mutate,
    goals,
    savingsRate,
    monthlySurplus,
    totalSaved,
    descriptors,
    handleCreate,
    handleQuickContribute,
    handleDelete,
  };
}
