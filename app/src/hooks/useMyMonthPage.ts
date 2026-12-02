"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import type { BlockDescriptor } from "@/blocks";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { formatCurrency } from "@/lib/currency";
import {
  addDaysIso,
  getMondayWeekdayIndex,
  getMonthBounds,
  getMonthDropdownOptions,
  shiftMonthKey,
  toMonthKey,
} from "@/lib/dateUtils";
import { buildGuestPreviewSummary } from "@/lib/guest-preview";
import { toast } from "@/components/ui/Toast";

export interface TxItem {
  id: number;
  type: "expense" | "earning" | "transfer";
  amountMajor: number;
  currency: string;
  category: string;
  description: string;
  date: string;
}

export const TX_CATEGORIES = [
  "Food",
  "Housing",
  "Transport",
  "Utilities",
  "Shopping",
  "Health",
  "Entertainment",
  "Education",
  "Travel",
  "Salary",
  "Freelance",
  "Dividends",
  "Other",
];

export function useMyMonthPage() {
  const { user, loadingUser, currency, t } = useApp();
  const currentMonth = toMonthKey();

  const [monthKey, setMonthKey] = useState(currentMonth);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"calendar" | "ledger">("calendar");
  const [focusTypes, setFocusTypes] = useState<string[]>(["all"]);

  const [newAmt, setNewAmt] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newCategory, setNewCategory] = useState("Food");
  const [newType, setNewType] = useState<"expense" | "earning">("expense");

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editType, setEditType] = useState<"expense" | "earning">("expense");
  const [editAmt, setEditAmt] = useState("");
  const [editCategory, setEditCategory] = useState("Food");
  const [editDesc, setEditDesc] = useState("");
  const [editDate, setEditDate] = useState("");
  const [addingDay, setAddingDay] = useState(false);
  const [savingEditId, setSavingEditId] = useState<number | null>(null);
  const [busyTxId, setBusyTxId] = useState<number | null>(null);

  const monthOptions = useMemo(() => getMonthDropdownOptions(currentMonth, 14, 6), [currentMonth]);
  const activeMonthMeta = useMemo(
    () =>
      monthOptions.find((m) => m.value === monthKey) ?? {
        value: monthKey,
        label: monthKey,
        monthUpper: monthKey,
        year: monthKey.slice(0, 4),
      },
    [monthOptions, monthKey]
  );

  const bounds = getMonthBounds(monthKey);
  const { start, end, daysInMonth } = bounds;
  const { data, isLoading, isValidating, error, mutate } = useSWR<{ transactions: TxItem[] }>(
    user ? `/api/transactions?startDate=${start}&endDate=${end}` : null
  );

  const effectiveTransactions: TxItem[] = useMemo(() => {
    const raw = user
      ? data?.transactions ?? []
      : buildGuestPreviewSummary(currency, monthKey).periodTransactions.map((tx) => ({
          id: tx.id,
          type: tx.type,
          amountMajor: tx.amount,
          currency: tx.currency,
          category: tx.category,
          description: tx.description,
          date: tx.date,
        }));
    const activeType = focusTypes[0] ?? "all";
    if (activeType === "all") return raw;
    return raw.filter((tx) => (activeType === "income" ? tx.type === "earning" : tx.type === "expense"));
  }, [user, data, currency, monthKey, focusTypes]);

  const byDay = useMemo(() => {
    const map = new Map<string, TxItem[]>();
    for (const tx of effectiveTransactions) {
      const list = map.get(tx.date) ?? [];
      list.push(tx);
      map.set(tx.date, list);
    }
    return map;
  }, [effectiveTransactions]);

  const monthSummary = useMemo(() => {
    const income = effectiveTransactions
      .filter((i) => i.type === "earning")
      .reduce((s, i) => s + i.amountMajor, 0);
    const expense = effectiveTransactions
      .filter((i) => i.type === "expense")
      .reduce((s, i) => s + i.amountMajor, 0);
    return { income, expense, net: income - expense };
  }, [effectiveTransactions]);

  const dailySeries = useMemo(() => {
    const map = new Map<string, { earning: number; expense: number }>();
    for (const tx of effectiveTransactions) {
      if (tx.type !== "earning" && tx.type !== "expense") continue;
      const cur = map.get(tx.date) ?? { earning: 0, expense: 0 };
      if (tx.type === "earning") cur.earning += tx.amountMajor;
      else cur.expense += tx.amountMajor;
      map.set(tx.date, cur);
    }
    return [...map.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, sums]) => ({ date, ...sums }));
  }, [effectiveTransactions]);

  const dailyCashFlowBars = useMemo(
    () =>
      Array.from({ length: daysInMonth }, (_, i) => {
        const iso = `${monthKey}-${String(i + 1).padStart(2, "0")}`;
        const list = byDay.get(iso) ?? [];
        const income = list.filter((tx) => tx.type === "earning").reduce((s, tx) => s + tx.amountMajor, 0);
        const expense = list.filter((tx) => tx.type === "expense").reduce((s, tx) => s + tx.amountMajor, 0);
        return { label: String(i + 1), income, expense };
      }),
    [daysInMonth, monthKey, byDay]
  );

  const categoryTotals = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of effectiveTransactions) {
      if (tx.type !== "expense") continue;
      map.set(tx.category, (map.get(tx.category) ?? 0) + tx.amountMajor);
    }
    return [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([label, value]) => ({ label, value }));
  }, [effectiveTransactions]);

  const leadingEmptyDays = getMondayWeekdayIndex(start);
  const totalCalendarCells = Math.ceil((leadingEmptyDays + daysInMonth) / 7) * 7;
  const trailingEmptyDays = Math.max(0, totalCalendarCells - (leadingEmptyDays + daysInMonth));
  const leadingPrevCells = Array.from({ length: leadingEmptyDays }, (_, i) =>
    addDaysIso(start, -(leadingEmptyDays - i))
  );
  const dayCells = Array.from({ length: daysInMonth }, (_, i) => `${monthKey}-${String(i + 1).padStart(2, "0")}`);
  const trailingNextCells = Array.from({ length: trailingEmptyDays }, (_, i) => addDaysIso(end, i + 1));

  const descriptors = useMemo<BlockDescriptor[]>(() => {
    const activeDays = [...byDay.keys()]
      .map((iso) => Number(iso.slice(-2)))
      .filter((n) => Number.isFinite(n));
    const topCat = categoryTotals[0];
    const retentionTarget = Math.max(1, Math.round(monthSummary.income * 0.35));

    return [
      {
        id: "tabs",
        analyticsId: "month-period-tabs",
        props: {
          items: [
            { id: "calendar", label: "Calendar Matrix", badge: String(dayCells.length) },
            { id: "ledger", label: "Daily Analytics", badge: String(effectiveTransactions.length) },
          ],
          value: viewMode,
          showPanel: false,
        },
      },
      {
        id: "toggle-group",
        analyticsId: "month-view-toggle",
        props: {
          label: "Cashflow slice",
          options: [
            { id: "all", label: "All", badge: String(effectiveTransactions.length) },
            { id: "income", label: "Inflows" },
            { id: "expense", label: "Outflows" },
          ],
          selectionMode: "single",
          defaultSelected: focusTypes,
        },
      },
      {
        id: "calendar",
        analyticsId: "month-activity-calendar",
        props: {
          title: `Active Flow Days · ${activeMonthMeta.label}`,
          defaultRange: { start, end },
          activeDays: activeDays.length > 0 ? activeDays : [1, 5, 10, 15, 22],
        },
      },
      {
        id: "chart-bar-active",
        analyticsId: "month-category-bar",
        props: {
          title: "Top Expense Categories",
          subtitle: `${activeMonthMeta.label} outflows`,
          ...(categoryTotals.length > 0 ? { bars: categoryTotals } : {}),
          unitPrefix: currency === "BDT" ? "৳" : `${currency} `,
        },
      },
      {
        id: "meter",
        analyticsId: "month-envelope-meter",
        props: {
          category: topCat ? topCat.label : "Leading Expense Category",
          spent: topCat ? topCat.value : monthSummary.expense,
          limit: topCat ? Math.max(topCat.value * 1.25, 15000) : Math.max(monthSummary.income * 0.6, 40000),
          currency,
        },
      },
      {
        id: "fraction",
        analyticsId: "month-savings-fraction",
        props: {
          label: "Net Monthly Savings Target",
          numerator: Math.max(0, monthSummary.net),
          denominator: retentionTarget,
          unitPrefix: currency === "BDT" ? "৳" : `${currency} `,
          caption: `35% savings benchmark of ${formatCurrency(monthSummary.income, currency)} inflows`,
        },
      },
      {
        id: "note",
        analyticsId: "month-pace-note",
        props: {
          title: "Monthly pace advisory",
          body: `${effectiveTransactions.length} entries recorded for ${activeMonthMeta.label}. Daily average spend is ${formatCurrency(Math.round(monthSummary.expense / Math.max(1, daysInMonth)), currency)}.`,
          tone: monthSummary.net >= 0 ? "emerald" : "warning",
          actionLabel: "Adjust category caps",
          actionHref: "/budget",
        },
      },
      {
        id: "spinner",
        analyticsId: "month-sync-spinner",
        props: {
          label: isValidating ? "Refreshing period ledger..." : "Cycle snapshot synced",
          size: "sm",
          tone: "emerald",
        },
      },
    ];
  }, [byDay, categoryTotals, monthSummary, dayCells.length, effectiveTransactions.length, viewMode, focusTypes, activeMonthMeta.label, start, end, currency, daysInMonth, isValidating]);

  function stepMonth(delta: -1 | 1) {
    setSlideDir(delta);
    setSelectedDay(null);
    setMonthKey((prev) => shiftMonthKey(prev, delta));
  }

  function beginEdit(tx: TxItem) {
    setEditingId(tx.id);
    setEditType(tx.type === "earning" ? "earning" : "expense");
    setEditAmt(String(tx.amountMajor));
    setEditCategory(tx.category);
    setEditDesc(tx.description);
    setEditDate(tx.date);
  }

  async function handleAddForDay() {
    if (!user || !selectedDay) {
      toast.error("Sign in to create calendar entries");
      return;
    }
    const amt = Number(newAmt);
    if (!Number.isFinite(amt) || amt <= 0) {
      toast.error("Enter a positive amount");
      return;
    }
    setAddingDay(true);
    try {
      await apiFetch("/api/transactions", {
        method: "POST",
        body: JSON.stringify({
          type: newType,
          amount: amt,
          currency,
          category: newCategory,
          description: newDesc || `${newCategory} entry`,
          date: selectedDay,
        }),
      });
      setNewAmt("");
      setNewDesc("");
      toast.success("Transaction added");
      void mutate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setAddingDay(false);
    }
  }

  async function handleSaveEdit(id: number) {
    if (!user) return;
    const amt = Number(editAmt);
    if (!Number.isFinite(amt) || amt <= 0) {
      toast.error("Enter a valid positive amount");
      return;
    }
    setSavingEditId(id);
    try {
      await apiFetch(`/api/transactions/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          type: editType,
          amount: amt,
          category: editCategory,
          description: editDesc,
          date: editDate,
        }),
      });
      setEditingId(null);
      toast.success("Transaction updated");
      void mutate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update");
    } finally {
      setSavingEditId(null);
    }
  }

  async function handleDuplicate(tx: TxItem) {
    if (!user) {
      toast.error("Sign in to duplicate transactions");
      return;
    }
    setBusyTxId(tx.id);
    try {
      await apiFetch("/api/transactions", {
        method: "POST",
        body: JSON.stringify({
          type: tx.type === "earning" ? "earning" : "expense",
          amount: tx.amountMajor,
          currency: tx.currency,
          category: tx.category,
          description: `${tx.description || tx.category} (Copy)`,
          date: tx.date,
        }),
      });
      toast.success("Transaction duplicated");
      void mutate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to duplicate");
    } finally {
      setBusyTxId(null);
    }
  }

  async function handleDelete(id: number) {
    if (!user) return;
    setBusyTxId(id);
    try {
      await apiFetch(`/api/transactions/${id}`, { method: "DELETE" });
      toast.success("Transaction removed");
      void mutate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete");
    } finally {
      setBusyTxId(null);
    }
  }

  const dayList = selectedDay ? byDay.get(selectedDay) ?? [] : [];
  const savingsRatio =
    monthSummary.income > 0
      ? Math.round(((monthSummary.income - monthSummary.expense) / monthSummary.income) * 100)
      : 0;
  const dailyAvgSpend = Math.round(monthSummary.expense / Math.max(1, daysInMonth));
  const isDataPending = loadingUser || (user && isLoading && !data && !error);

  return {
    user,
    currency,
    t,
    monthKey,
    setMonthKey,
    slideDir,
    selectedDay,
    setSelectedDay,
    quickAddOpen,
    setQuickAddOpen,
    viewMode,
    setViewMode,
    focusTypes,
    setFocusTypes,
    newAmt,
    setNewAmt,
    newDesc,
    setNewDesc,
    newCategory,
    setNewCategory,
    newType,
    setNewType,
    editingId,
    setEditingId,
    editType,
    setEditType,
    editAmt,
    setEditAmt,
    editCategory,
    setEditCategory,
    editDesc,
    setEditDesc,
    editDate,
    setEditDate,
    addingDay,
    savingEditId,
    busyTxId,
    monthOptions,
    activeMonthMeta,
    daysInMonth,
    isValidating,
    error,
    mutate,
    effectiveTransactions,
    byDay,
    monthSummary,
    dailySeries,
    dailyCashFlowBars,
    leadingEmptyDays,
    leadingPrevCells,
    dayCells,
    trailingNextCells,
    dayList,
    savingsRatio,
    dailyAvgSpend,
    isDataPending,
    descriptors,
    stepMonth,
    beginEdit,
    handleAddForDay,
    handleSaveEdit,
    handleDuplicate,
    handleDelete,
  };
}
