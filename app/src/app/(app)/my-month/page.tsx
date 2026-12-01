"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import { AnimatePresence, motion } from "framer-motion";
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
import { deltaSemantics } from "@/lib/finance-math";
import { buildGuestPreviewSummary } from "@/lib/guest-preview";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { ActivityHeatmap } from "@/components/charts/ActivityHeatmap";
import { CashFlowBarComparison } from "@/components/charts/WealthCharts";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { QuickAddModal } from "@/components/layout/QuickAddModal";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { AppIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Money } from "@/components/ui/Money";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { Select } from "@/components/ui/Select";
import { RouteSkeleton } from "@/components/ui/Skeleton";
import { SurfaceState } from "@/components/ui/SurfaceState";
import { toast } from "@/components/ui/Toast";

interface TxItem {
  id: number;
  type: "expense" | "earning" | "transfer";
  amountMajor: number;
  currency: string;
  category: string;
  description: string;
  date: string;
}

const TX_CATEGORIES = [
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

export default function MyMonthPage() {
  const { user, loadingUser, currency, t } = useApp();
  const { enabled } = useMotionSafe();
  const currentMonth = toMonthKey();
  const [monthKey, setMonthKey] = useState(currentMonth);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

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
  const { data, isLoading, error, mutate } = useSWR<{ transactions: TxItem[] }>(
    user ? `/api/transactions?startDate=${start}&endDate=${end}` : null
  );

  const effectiveTransactions: TxItem[] = useMemo(() => {
    if (user) return data?.transactions ?? [];
    const guest = buildGuestPreviewSummary(currency, monthKey);
    return guest.periodTransactions.map((tx) => ({
      id: tx.id,
      type: tx.type,
      amountMajor: tx.amount,
      currency: tx.currency,
      category: tx.category,
      description: tx.description,
      date: tx.date,
    }));
  }, [user, data, currency, monthKey]);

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

  const dailyCashFlowBars = Array.from({ length: daysInMonth }, (_, i) => {
    const iso = `${monthKey}-${String(i + 1).padStart(2, "0")}`;
    const list = byDay.get(iso) ?? [];
    const income = list.filter((tx) => tx.type === "earning").reduce((s, tx) => s + tx.amountMajor, 0);
    const expense = list.filter((tx) => tx.type === "expense").reduce((s, tx) => s + tx.amountMajor, 0);
    return { label: String(i + 1), income, expense };
  });

  const leadingEmptyDays = getMondayWeekdayIndex(start);
  const totalCalendarCells = Math.ceil((leadingEmptyDays + daysInMonth) / 7) * 7;
  const trailingEmptyDays = Math.max(0, totalCalendarCells - (leadingEmptyDays + daysInMonth));
  const leadingPrevCells = Array.from({ length: leadingEmptyDays }, (_, i) =>
    addDaysIso(start, -(leadingEmptyDays - i))
  );
  const dayCells = Array.from({ length: daysInMonth }, (_, i) => {
    const dayStr = String(i + 1).padStart(2, "0");
    return `${monthKey}-${dayStr}`;
  });
  const trailingNextCells = Array.from({ length: trailingEmptyDays }, (_, i) =>
    addDaysIso(end, i + 1)
  );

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
      mutate();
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
      mutate();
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
      mutate();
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
      mutate();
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

  return (
    <PageIntro>
      {!user ? (
        <GuestGuard actionLabel="Sign in to create, edit, duplicate, and delete daily entries">
          <></>
        </GuestGuard>
      ) : null}

      <PageSection stage="header">
        <PageHeader
          eyebrow={`My Month · ${activeMonthMeta.year}`}
          title={
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={monthKey}
                initial={enabled ? { opacity: 0, x: slideDir * 18 } : false}
                animate={{ opacity: 1, x: 0 }}
                exit={enabled ? { opacity: 0, x: slideDir * -18 } : { opacity: 0 }}
                transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                className="inline-block font-display italic font-medium text-[length:calc(var(--text-title)*1.2)] tracking-tight"
              >
                {activeMonthMeta.monthUpper}
              </motion.span>
            </AnimatePresence>
          }
          subtitle="Inspect daily cash flow and edit entries directly inside each calendar cell."
          actions={
            <>
              <div className="inline-flex items-center gap-1 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-1">
                <IconButton
                  label={t("myMonth.prevMonth")}
                  onClick={() => stepMonth(-1)}
                  className="h-8 w-8 text-[var(--ea-ink-secondary)]"
                >
                  <AppIcon name="chevron_left" size={20} />
                </IconButton>
                <select
                  value={monthKey}
                  onChange={(e) => setMonthKey(e.target.value)}
                  aria-label="Select month"
                  className="ea-focus-outline h-8 bg-transparent px-2 text-xs font-semibold text-[var(--ea-ink)] cursor-pointer rounded-[var(--ea-radius-sm)]"
                >
                  {monthOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <IconButton
                  label={t("myMonth.nextMonth")}
                  onClick={() => stepMonth(1)}
                  className="h-8 w-8 text-[var(--ea-ink-secondary)]"
                >
                  <AppIcon name="chevron_right" size={20} />
                </IconButton>
              </div>

              <Button
                size="sm"
                sheen
                onClick={() => setQuickAddOpen(true)}
                leftIcon={<AppIcon name="add" size={20} />}
              >
                Add Transaction
              </Button>
            </>
          }
        />
      </PageSection>

      <SurfaceState
        loading={Boolean(isDataPending)}
        error={error}
        onRetry={() => void mutate()}
        skeleton={<RouteSkeleton preset="calendar" />}
      >
        <>
          {/* Month-Command Summary Hero Band */}
          {(() => {
            const netSem = deltaSemantics("savings", savingsRatio, "monthly inflows");
            return (
              <PageSection stage="kpi">
                <Card tier="hero" className="grid grid-cols-1 gap-[var(--space-5)] lg:grid-cols-12 items-center">
                  <div className="lg:col-span-5 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="ea-eyebrow text-[var(--ea-primary-text)]">
                        Monthly Net Position
                      </span>
                      <Badge tone={netSem.tone} title={netSem.title}>
                        {savingsRatio}% net retention
                      </Badge>
                    </div>
                    <AnimatedCounter
                      value={monthSummary.net}
                      currency={currency}
                      className="font-heading text-[length:calc(var(--text-title)*1.12)] leading-[1.1] font-bold tracking-[-0.025em] tabular-nums text-[var(--ea-ink)] block"
                    />
                    <p className="text-xs text-[var(--ea-ink-muted)] tabular-nums">
                      {effectiveTransactions.length} {t("myMonth.entriesCount").toLowerCase()} · {t("myMonth.dailyAvgSpend")}:{" "}
                      <span className="font-semibold text-[var(--ea-ink-secondary)]">
                        {formatCurrency(dailyAvgSpend, currency)}
                      </span>
                    </p>
                  </div>

                  <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--ea-divider)] rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-sunken)]">
                    <div className="p-4 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="ea-eyebrow text-[var(--ea-ink-muted)]">Income</span>
                        <AppIcon name="trending_up" size={16} className="text-[var(--ea-emerald-text)]" />
                      </div>
                      <AnimatedCounter
                        value={monthSummary.income}
                        currency={currency}
                        className="font-heading text-lg font-bold tabular-nums text-[var(--ea-emerald-text)] block"
                      />
                      <p className="text-[11px] text-[var(--ea-ink-muted)]">Period inflows</p>
                    </div>

                    <div className="p-4 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="ea-eyebrow text-[var(--ea-ink-muted)]">Expenses</span>
                        <AppIcon name="credit_card" size={16} className="text-[var(--ea-rose-text)]" />
                      </div>
                      <AnimatedCounter
                        value={monthSummary.expense}
                        currency={currency}
                        className="font-heading text-lg font-bold tabular-nums text-[var(--ea-rose-text)] block"
                      />
                      <p className="text-[11px] text-[var(--ea-ink-muted)]">Period outflows</p>
                    </div>

                    <div className="p-4 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="ea-eyebrow text-[var(--ea-ink-muted)]">Daily Pace</span>
                        <AppIcon name="calendar_month" size={16} className="text-[var(--ea-primary-text)]" />
                      </div>
                      <AnimatedCounter
                        value={dailyAvgSpend}
                        currency={currency}
                        className="font-heading text-lg font-bold tabular-nums text-[var(--ea-ink)] block"
                      />
                      <p className="text-[11px] text-[var(--ea-ink-muted)]">Avg outflow / day</p>
                    </div>
                  </div>
                </Card>
              </PageSection>
            );
          })()}

          {/* 7-Col Calendar Matrix + 5-Col Right Analytics Rail */}
          <PageSection stage="chart" className="grid grid-cols-1 gap-5 xl:grid-cols-12 items-start">
            <Card className="xl:col-span-7 xl:sticky xl:top-20 self-start overflow-x-auto">
              <div className="min-w-[540px] sm:min-w-0">
                <div className="grid grid-cols-7 gap-2 text-center pb-3">
                  {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, wIdx) => (
                    <span
                      key={d}
                      className={cn(
                        "ea-eyebrow",
                        wIdx >= 5 ? "text-[var(--ea-ink-secondary)]" : "text-[var(--ea-ink-muted)]"
                      )}
                    >
                      {d}
                    </span>
                  ))}
                </div>

                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={monthKey}
                    initial={enabled ? { opacity: 0, x: slideDir * 16 } : false}
                    animate={{ opacity: 1, x: 0 }}
                    exit={enabled ? { opacity: 0, x: slideDir * -16 } : { opacity: 0 }}
                    transition={enabled ? SPRINGS.gentle : INSTANT_TRANSITION}
                    className="grid grid-cols-7 gap-2"
                  >
                    {leadingPrevCells.map((prevIso) => (
                      <div
                        key={`prev-${prevIso}`}
                        aria-hidden="true"
                        data-calendar-adjacent="prev"
                        className="min-h-[84px] rounded-[var(--radius-control)] border border-[var(--ea-border)]/50 bg-[var(--ea-surface-sunken)]/45 p-2 opacity-45 pointer-events-none select-none flex flex-col justify-between"
                      >
                        <span className="text-xs font-semibold tabular-nums text-[var(--ea-ink-muted)]">
                          {Number(prevIso.slice(-2))}
                        </span>
                      </div>
                    ))}
                    {(() => {
                      const activeAbsNets = dayCells
                        .map((isoDay) => {
                          const list = byDay.get(isoDay) ?? [];
                          const dInc = list
                            .filter((tx) => tx.type === "earning")
                            .reduce((s, tx) => s + tx.amountMajor, 0);
                          const dExp = list
                            .filter((tx) => tx.type === "expense")
                            .reduce((s, tx) => s + tx.amountMajor, 0);
                          return dInc + dExp > 0 ? Math.abs(dInc - dExp) : -1;
                        })
                        .filter((v) => v >= 0)
                        .sort((a, b) => a - b);
                      const maxDailyExp = Math.max(
                        1,
                        ...dayCells.map((isoDay) =>
                          (byDay.get(isoDay) ?? [])
                            .filter((tx) => tx.type === "expense")
                            .reduce((s, tx) => s + tx.amountMajor, 0)
                        )
                      );
                      const midIdx = Math.floor(activeAbsNets.length / 2);
                      const monthlyMedianAbsNet =
                        activeAbsNets.length === 0
                          ? 0
                          : activeAbsNets.length % 2 === 1
                            ? activeAbsNets[midIdx]
                            : (activeAbsNets[midIdx - 1] + activeAbsNets[midIdx]) / 2;

                      return dayCells.map((isoDay, idx) => {
                        const list = byDay.get(isoDay) ?? [];
                        const inc = list
                          .filter((tx) => tx.type === "earning")
                          .reduce((s, tx) => s + tx.amountMajor, 0);
                        const exp = list
                          .filter((tx) => tx.type === "expense")
                          .reduce((s, tx) => s + tx.amountMajor, 0);
                        const net = inc - exp;
                        const dayNum = Number(isoDay.slice(-2));
                        const flowTotal = inc + exp;
                        const incSharePct = flowTotal > 0 ? Math.round((inc / flowTotal) * 100) : 0;
                        const expSharePct = flowTotal > 0 ? 100 - incSharePct : 0;
                        const isNetOutlier =
                          net < 0 && flowTotal > 0 && Math.abs(net) > monthlyMedianAbsNet;
                        const expRatio = exp / maxDailyExp;
                        const gridPos = leadingEmptyDays + idx;
                        const waveRow = Math.floor(gridPos / 7);
                        const waveCol = gridPos % 7;
                        const isWeekend = waveCol === 5 || waveCol === 6;
                        const diagonalDelay = Math.min((waveRow + waveCol) * MOTION.stagger.fast, MOTION.durations.standard);
                        const microBarDelay = Math.min(idx, MOTION.stagger.maxRowStagger) * MOTION.stagger.microBarStep;
                        return (
                          <motion.button
                            key={isoDay}
                            type="button"
                            layoutId={enabled ? `day-cell-${isoDay}` : undefined}
                            initial={enabled ? { opacity: 0, scale: 0.94 } : false}
                            animate={{ opacity: 1, scale: 1 }}
                            whileHover={
                              enabled
                                ? { y: -2, borderColor: "var(--ea-border-interactive)", transition: SPRINGS.snappy }
                                : undefined
                            }
                            whileTap={enabled ? { scale: 0.98, transition: SPRINGS.snappy } : undefined}
                            transition={
                              enabled
                                ? { ...SPRINGS.snappy, delay: diagonalDelay }
                                : INSTANT_TRANSITION
                            }
                            onClick={() => {
                              setSelectedDay(isoDay);
                              setEditingId(null);
                            }}
                            className={cn(
                              "ea-focus-outline min-h-[84px] rounded-[var(--radius-control)] border border-[var(--ea-border)] p-2 text-left flex flex-col justify-between cursor-pointer",
                              isWeekend ? "bg-[var(--ea-surface-sunken)]" : "bg-[var(--ea-surface-2)]/40",
                              "hover:bg-[var(--ea-surface-hover)] transition-colors duration-[var(--duration-hover)]",
                              selectedDay === isoDay && "border-primary bg-primary/8"
                            )}
                          >
                            <div className="flex items-center justify-between w-full">
                              <span
                                className={cn(
                                  "text-xs font-bold tabular-nums",
                                  isWeekend ? "text-[var(--ea-ink-secondary)]" : "text-[var(--ea-ink)]"
                                )}
                              >
                                {dayNum}
                              </span>
                              <div className="flex items-center gap-1">
                                {inc > 0 ? <span className="h-2 w-2 rounded-full bg-accent-emerald" /> : null}
                                {exp > 0 ? (
                                  <span
                                    title={`Outflow intensity: ${Math.round(expRatio * 100)}% of peak day`}
                                    className={cn(
                                      "rounded-full",
                                      expRatio >= 0.66
                                        ? "h-2.5 w-2.5 bg-accent-rose ring-2 ring-accent-rose/25"
                                        : expRatio >= 0.25
                                          ? "h-2 w-2 bg-accent-rose/85"
                                          : "h-1.5 w-1.5 bg-accent-rose/55"
                                    )}
                                  />
                                ) : null}
                              </div>
                            </div>
                            {list.length > 0 ? (
                              <div className="space-y-1 w-full">
                                {inc > 0 ? (
                                  <p className="truncate text-[10px] font-semibold tabular-nums text-[var(--ea-emerald-text)]">
                                    +<Money value={inc} currency={currency} compact />
                                  </p>
                                ) : null}
                                {exp > 0 ? (
                                  <p className="truncate text-[10px] font-semibold tabular-nums text-[var(--ea-rose-text)]">
                                    −<Money value={exp} currency={currency} compact />
                                  </p>
                                ) : null}
                                {flowTotal > 0 ? (
                                  <div
                                    className="h-[3px] w-full overflow-hidden rounded-full bg-[var(--ea-surface)] flex"
                                    aria-hidden="true"
                                  >
                                    {incSharePct > 0 ? (
                                      <motion.span
                                        key={`inc-${monthKey}`}
                                        initial={enabled ? { scaleX: 0 } : false}
                                        animate={{ scaleX: 1 }}
                                        transition={
                                          enabled
                                            ? {
                                              ...SPRINGS.smooth,
                                              delay: microBarDelay,
                                            }
                                            : INSTANT_TRANSITION
                                        }
                                        style={{ width: `${incSharePct}%`, transformOrigin: "left center" }}
                                        className="h-full bg-accent-emerald"
                                      />
                                    ) : null}
                                    {expSharePct > 0 ? (
                                      <motion.span
                                        key={`exp-${monthKey}`}
                                        initial={enabled ? { scaleX: 0 } : false}
                                        animate={{ scaleX: 1 }}
                                        transition={
                                          enabled
                                            ? {
                                              ...SPRINGS.smooth,
                                              delay: microBarDelay + MOTION.stagger.microBarStep,
                                            }
                                            : INSTANT_TRANSITION
                                        }
                                        style={{ width: `${expSharePct}%`, transformOrigin: "left center" }}
                                        className="h-full bg-accent-rose"
                                      />
                                    ) : null}
                                  </div>
                                ) : null}
                                {isNetOutlier ? (
                                  <span
                                    data-outlier-underline="true"
                                    title="Outlier day: |net| above monthly median"
                                    className="mt-0.5 block h-[2px] w-full rounded-full bg-accent-rose"
                                    aria-hidden="true"
                                  />
                                ) : null}
                              </div>
                            ) : (
                              <span className="text-[10px] text-[var(--ea-ink-muted)]">—</span>
                            )}
                          </motion.button>
                        );
                      });
                    })()}
                    {trailingNextCells.map((nextIso) => (
                      <div
                        key={`next-${nextIso}`}
                        aria-hidden="true"
                        data-calendar-adjacent="next"
                        className="min-h-[84px] rounded-[var(--radius-control)] border border-[var(--ea-border)]/50 bg-[var(--ea-surface-sunken)]/45 p-2 opacity-45 pointer-events-none select-none flex flex-col justify-between"
                      >
                        <span className="text-xs font-semibold tabular-nums text-[var(--ea-ink-muted)]">
                          {Number(nextIso.slice(-2))}
                        </span>
                      </div>
                    ))}
                  </motion.div>
                </AnimatePresence>
              </div>
            </Card>

            <div className="xl:col-span-5 space-y-5">
              <Card>
                <CardHeader
                  title="Daily Cash Flow"
                  subtitle={`Inflows vs outflows for ${activeMonthMeta.label}`}
                />
                <div className="mt-4">
                  <CashFlowBarComparison data={dailyCashFlowBars} currency={currency} />
                </div>
              </Card>

              <Card>
                <CardHeader
                  title="Calendar View Heatmap"
                  subtitle="Toggle Earnings vs Expenses with normalized intensity"
                />
                <div className="mt-4">
                  <ActivityHeatmap
                    dailySeries={dailySeries}
                    currency={currency}
                    mode="month"
                    monthKey={monthKey}
                    defaultSeries="expense"
                    rippleOriginDate={selectedDay}
                    onSelectDate={(d) => {
                      setSelectedDay(d);
                      setEditingId(null);
                    }}
                  />
                </div>
              </Card>
            </div>
          </PageSection>
        </>
      </SurfaceState>

      {/* Shared-Layout Expanding Day Drawer */}
      <AnimatePresence>
        {selectedDay ? (
          <div
            className="fixed inset-0 z-50 flex items-center justify-end sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label={`Day Detail ${selectedDay}`}
          >
            <motion.div
              initial={enabled ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              exit={
                enabled
                  ? {
                    opacity: 0,
                    transition: { duration: MOTION.durations.exitFeedback, ease: MOTION.easings.standard },
                  }
                  : { opacity: 0 }
              }
              transition={
                enabled
                  ? { duration: MOTION.durations.backdrop, ease: MOTION.easings.standard }
                  : INSTANT_TRANSITION
              }
              onClick={() => {
                setSelectedDay(null);
                setEditingId(null);
              }}
              className={cn(
                "fixed inset-0 bg-[var(--ea-scrim)]",
                enabled && "backdrop-blur-[5px]"
              )}
            />

            <motion.div
              layoutId={enabled ? `day-cell-${selectedDay}` : undefined}
              transition={enabled ? SPRINGS.gentle : INSTANT_TRANSITION}
              className="relative z-10 h-full max-h-[92dvh] w-full max-w-xl rounded-t-[var(--ea-radius-lg)] sm:rounded-[var(--ea-radius-lg)] ea-surface-elevated p-5 sm:p-6 flex flex-col gap-5 overflow-hidden"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[var(--ea-divider)] pb-4">
                <div>
                  <span className="ea-type-caption font-semibold text-[var(--ea-primary-text)]">
                    Day Detail
                  </span>
                  <h2 className="font-heading text-xl font-semibold text-[var(--ea-ink)] tabular-nums">
                    {selectedDay}
                  </h2>
                  <p className="text-xs text-[var(--ea-ink-muted)]">
                    Create, edit, duplicate, or delete entries without leaving My Month.
                  </p>
                </div>
                <IconButton
                  label="Close day detail"
                  tooltipSide="bottom"
                  onClick={() => {
                    setSelectedDay(null);
                    setEditingId(null);
                  }}
                  className="h-9 w-9 shrink-0 text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)]"
                >
                  <AppIcon name="close" size={20} />
                </IconButton>
              </div>

              <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-4 space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
                  Add Entry to {selectedDay}
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <Select
                    label="Type"
                    value={newType}
                    onChange={(e) => {
                      const next = e.target.value as "expense" | "earning";
                      setNewType(next);
                      setNewCategory(next === "earning" ? "Salary" : "Food");
                    }}
                    options={[
                      { value: "expense", label: "Expense" },
                      { value: "earning", label: "Earning" },
                    ]}
                  />
                  <Select
                    label="Category"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    options={TX_CATEGORIES.map((c) => ({ value: c, label: c }))}
                  />
                  <Input
                    label="Amount"
                    type="number"
                    step="0.01"
                    value={newAmt}
                    onChange={(e) => setNewAmt(e.target.value)}
                    placeholder="0.00"
                  />
                  <Input
                    label="Note"
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Merchant / Memo"
                  />
                </div>
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    loading={addingDay}
                    onClick={handleAddForDay}
                    leftIcon={<AppIcon name="add" size={20} />}
                  >
                    Save Entry
                  </Button>
                </div>
              </div>

              <div className="flex-1 divide-y divide-[var(--ea-divider)] overflow-y-auto pr-1">
                {dayList.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[var(--ea-ink-muted)] flex flex-col items-center gap-2">
                    <AppIcon name="calendar_month" size={24} />
                    <span>No entries logged on {selectedDay}.</span>
                  </div>
                ) : (
                  dayList.map((tx) =>
                    editingId === tx.id ? (
                      <div key={tx.id} className="py-3 space-y-2.5">
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          <Select
                            label="Type"
                            value={editType}
                            onChange={(e) => setEditType(e.target.value as "expense" | "earning")}
                            options={[
                              { value: "expense", label: "Expense" },
                              { value: "earning", label: "Earning" },
                            ]}
                          />
                          <Select
                            label="Category"
                            value={editCategory}
                            onChange={(e) => setEditCategory(e.target.value)}
                            options={TX_CATEGORIES.map((c) => ({ value: c, label: c }))}
                          />
                          <Input
                            label="Amount"
                            type="number"
                            step="0.01"
                            value={editAmt}
                            onChange={(e) => setEditAmt(e.target.value)}
                          />
                          <Input
                            label="Date"
                            type="date"
                            value={editDate}
                            onChange={(e) => setEditDate(e.target.value)}
                          />
                          <Input
                            label="Description"
                            value={editDesc}
                            onChange={(e) => setEditDesc(e.target.value)}
                          />
                        </div>
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                            Cancel
                          </Button>
                          <Button
                            size="sm"
                            loading={savingEditId === tx.id}
                            onClick={() => handleSaveEdit(tx.id)}
                          >
                            Update
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div key={tx.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate font-semibold text-[var(--ea-ink)]">
                              {tx.description || tx.category}
                            </p>
                            <Badge tone={tx.type === "earning" ? "emerald" : "neutral"}>
                              {tx.category}
                            </Badge>
                          </div>
                          <p className="text-xs text-[var(--ea-ink-muted)] mt-0.5 tabular-nums">{tx.date}</p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <span
                            className={cn(
                              "font-semibold tabular-nums mr-1.5",
                              tx.type === "earning" ? "text-[var(--ea-emerald-text)]" : "text-[var(--ea-rose-text)]"
                            )}
                          >
                            {tx.type === "earning" ? "+" : "−"}
                            <Money value={tx.amountMajor} currency={tx.currency} />
                          </span>
                          <IconButton
                            label="Edit transaction"
                            onClick={() => beginEdit(tx)}
                            className="h-8 w-8 text-[var(--ea-ink-muted)] hover:text-[var(--ea-primary-text)]"
                          >
                            <AppIcon name="edit" size={20} />
                          </IconButton>
                          <IconButton
                            label="Duplicate transaction"
                            loading={busyTxId === tx.id}
                            onClick={() => handleDuplicate(tx)}
                            className="h-8 w-8 text-[var(--ea-ink-muted)] hover:text-[var(--ea-emerald-text)]"
                          >
                            <AppIcon name="content_copy" size={20} />
                          </IconButton>
                          <IconButton
                            label="Delete transaction"
                            loading={busyTxId === tx.id}
                            onClick={() => handleDelete(tx.id)}
                            className="h-8 w-8 text-[var(--ea-ink-muted)] hover:bg-accent-rose/10 hover:text-[var(--ea-rose-text)]"
                          >
                            <AppIcon name="delete" size={20} />
                          </IconButton>
                        </div>
                      </div>
                    )
                  )
                )}
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      <QuickAddModal
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onCreated={() => mutate()}
      />
    </PageIntro>
  );
}
