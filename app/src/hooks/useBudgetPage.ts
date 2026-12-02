"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import useSWR from "swr";
import type { BlockDescriptor } from "@/blocks";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { getMonthBounds, toIsoDate, toMonthKey } from "@/lib/dateUtils";
import { MOTION, useMotionSafe } from "@/lib/motion";
import type { DashboardSummary } from "@/lib/types";
import { toast } from "@/components/ui/Toast";
import { usePeakEnd, usePerceivedLatency } from "@/components/motion";

export interface BudgetItem {
  id: number;
  category: string;
  limit: number;
  spent: number;
  currency: string;
  periodType: string;
  rolloverEnabled: boolean;
}

export function useBudgetPage() {
  const { user, loadingUser, currency } = useApp();
  const { enabled } = useMotionSafe();
  const peak = usePeakEnd();
  const latency = usePerceivedLatency();
  const monthKey = toMonthKey();

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Food");
  const [limit, setLimit] = useState("");
  const [periodType, setPeriodType] = useState<"monthly" | "weekly" | "biweekly" | "custom">("monthly");
  const [customRange, setCustomRange] = useState({ start: `${monthKey}-01`, end: toIsoDate() });
  const [rollover, setRollover] = useState(false);
  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const [capTarget, setCapTarget] = useState(15000);
  const [policyMode, setPolicyMode] = useState("rollover");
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

  const allBudgets = useMemo(() => data?.budgets ?? [], [data?.budgets]);
  const totalLimit = allBudgets.reduce((s, b) => s + b.limit, 0);
  const totalSpent = allBudgets.reduce((s, b) => s + b.spent, 0);
  const health =
    totalLimit > 0 ? Math.max(0, Math.min(100, Math.round((1.15 - totalSpent / totalLimit) * 100))) : 100;

  const bounds = getMonthBounds(monthKey);
  const [todayDay, setTodayDay] = useState<number>(1);
  useEffect(() => {
    const dayStr = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", day: "numeric" }).format(
      new Date()
    );
    const parsedDay = Number(dayStr) || new Date().getUTCDate();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTodayDay(Math.max(1, Math.min(bounds.daysInMonth, parsedDay)));
  }, [bounds.daysInMonth]);
  const daysRemaining = Math.max(0, bounds.daysInMonth - todayDay);

  const descriptors = useMemo<BlockDescriptor[]>(() => {
    const topBudget = allBudgets[0];
    const barData =
      allBudgets.length > 0
        ? allBudgets.slice(0, 6).map((b) => ({ label: b.category, value: b.spent }))
        : undefined;

    return [
      {
        id: "slider",
        analyticsId: "budget-cap-slider",
        props: {
          label: `Default Monthly Limit (${category})`,
          defaultValue: capTarget,
          min: 1000,
          max: 100000,
          step: 500,
          prefix: currency === "BDT" ? "৳" : `${currency} `,
        },
      },
      {
        id: "radio-group",
        analyticsId: "budget-rollover-radio",
        props: {
          label: "Unused Surplus Policy",
          defaultValue: policyMode,
        },
      },
      {
        id: "meter",
        analyticsId: "budget-envelope-meter",
        props: {
          category: topBudget ? topBudget.category : "Combined Envelopes",
          spent: topBudget ? topBudget.spent : totalSpent,
          limit: topBudget ? topBudget.limit : Math.max(1, totalLimit),
          projected: topBudget ? Math.round((topBudget.spent / todayDay) * bounds.daysInMonth) : undefined,
          daysRemaining,
          currency,
        },
      },
      {
        id: "progress",
        analyticsId: "budget-cap-progress",
        props: {
          label: "Total Cycle Spend vs Combined Cap",
          value: totalSpent,
          max: Math.max(1, totalLimit || 25000),
          tone: "auto",
          showLabel: true,
        },
      },
      {
        id: "chart-bar-active",
        analyticsId: "budget-spend-bar",
        props: {
          title: "Category Spend Breakdown",
          subtitle: "Hover or click a guardrail bar to inspect cap outflow",
          ...(barData ? { bars: barData } : {}),
          unitPrefix: currency === "BDT" ? "৳" : `${currency} `,
        },
      },
      {
        id: "switch",
        analyticsId: "budget-alert-switch",
        props: {
          label: "Warn at 75% velocity threshold",
          description: "Highlight envelopes projected to cross cap before month-end.",
          defaultChecked: alertsEnabled,
        },
      },
      {
        id: "button",
        analyticsId: "budget-save-button",
        props: {
          label: "Set Budget",
          variant: "primary",
          size: "sm",
          sheen: true,
        },
      },
    ];
  }, [allBudgets, category, capTarget, policyMode, totalSpent, totalLimit, todayDay, bounds.daysInMonth, daysRemaining, currency, alertsEnabled]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    const [y, m] = monthKey.split("-").map(Number);
    const numLimit = Number(limit);
    const prev = data?.budgets ?? [];
    setSavingBudget(true);
    try {
      await latency.run(
        async () => {
          await apiFetch("/api/budgets", {
            method: "POST",
            body: JSON.stringify({
              category,
              limit: numLimit,
              currency,
              month: m,
              year: y,
              periodType,
              rolloverEnabled: rollover,
            }),
          });
        },
        () => {
          const exists = prev.some((b) => b.category === category);
          const optimistic: BudgetItem[] = exists
            ? prev.map((b) =>
                b.category === category ? { ...b, limit: numLimit, rolloverEnabled: rollover } : b
              )
            : [
                ...prev,
                {
                  id: -Date.now(),
                  category,
                  limit: numLimit,
                  spent: 0,
                  currency,
                  periodType,
                  rolloverEnabled: rollover,
                },
              ];
          void mutate({ budgets: optimistic }, false);
        }
      );
      peak.climax(900);
      toast.success("Budget guardrail saved");
      setLimit("");
      setOpen(false);
      void mutate();
    } catch (err) {
      await mutate({ budgets: prev }, false);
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
        budgets: snapshot.map((item) => (item.id === b.id ? { ...item, rolloverEnabled: nextRollover } : item)),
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

  return {
    user,
    loadingUser,
    currency,
    enabled,
    peak,
    latency,
    monthKey,
    bounds,
    todayDay,
    daysRemaining,
    open,
    setOpen,
    search,
    setSearch,
    category,
    setCategory,
    limit,
    setLimit,
    periodType,
    setPeriodType,
    customRange,
    setCustomRange,
    rollover,
    setRollover,
    alertsEnabled,
    setAlertsEnabled,
    capTarget,
    setCapTarget,
    policyMode,
    setPolicyMode,
    savingBudget,
    togglingRolloverId,
    deletingId,
    highlightedId,
    data,
    dashData,
    isLoading,
    error,
    mutate,
    budgets,
    allBudgets,
    totalLimit,
    totalSpent,
    health,
    descriptors,
    handleCreate,
    handleToggleRollover,
    handleDelete,
  };
}
