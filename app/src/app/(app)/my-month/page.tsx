"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { formatCurrency } from "@/lib/currency";
import {
  getMondayWeekdayIndex,
  getMonthBounds,
  getMonthDropdownOptions,
  toMonthKey,
} from "@/lib/dateUtils";
import { buildGuestPreviewSummary } from "@/lib/guest-preview";
import { cn } from "@/lib/utils";
import { ActivityHeatmap } from "@/components/charts/ActivityHeatmap";
import { CashFlowBarComparison } from "@/components/charts/WealthCharts";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { QuickAddModal } from "@/components/layout/QuickAddModal";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { Select } from "@/components/ui/Select";
import { StatCard } from "@/components/ui/StatCard";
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
  const { user, currency } = useApp();
  const currentMonth = toMonthKey();
  const [monthKey, setMonthKey] = useState(currentMonth);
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
  const { data, mutate } = useSWR<{ transactions: TxItem[] }>(
    user ? `/api/transactions?startDate=${start}&endDate=${end}` : null
  );

  const effectiveTransactions: TxItem[] = useMemo(() => {
    if (user) return data?.transactions ?? [];
    const guest = buildGuestPreviewSummary(currency, monthKey);
    return guest.periodTransactions.map((t) => ({
      id: t.id,
      type: t.type,
      amountMajor: t.amount,
      currency: t.currency,
      category: t.category,
      description: t.description,
      date: t.date,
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
    const income = list.filter((t) => t.type === "earning").reduce((s, t) => s + t.amountMajor, 0);
    const expense = list.filter((t) => t.type === "expense").reduce((s, t) => s + t.amountMajor, 0);
    return { label: String(i + 1), income, expense };
  });

  const leadingEmptyDays = getMondayWeekdayIndex(start);
  const dayCells = Array.from({ length: daysInMonth }, (_, i) => {
    const dayStr = String(i + 1).padStart(2, "0");
    return `${monthKey}-${dayStr}`;
  });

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
    }
  }

  async function handleSaveEdit(id: number) {
    if (!user) return;
    const amt = Number(editAmt);
    if (!Number.isFinite(amt) || amt <= 0) {
      toast.error("Enter a valid positive amount");
      return;
    }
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
    }
  }

  async function handleDuplicate(tx: TxItem) {
    if (!user) {
      toast.error("Sign in to duplicate transactions");
      return;
    }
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
    }
  }

  async function handleDelete(id: number) {
    if (!user) return;
    await apiFetch(`/api/transactions/${id}`, { method: "DELETE" });
    toast.success("Transaction removed");
    mutate();
  }

  const dayList = selectedDay ? byDay.get(selectedDay) ?? [] : [];
  const savingsRatio =
    monthSummary.income > 0
      ? Math.round(((monthSummary.income - monthSummary.expense) / monthSummary.income) * 100)
      : 0;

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
          title={activeMonthMeta.monthUpper}
          subtitle="Daily cash-flow grid — select any date to inspect, edit, or duplicate transactions."
          actions={
            <>
              <select
                value={monthKey}
                onChange={(e) => setMonthKey(e.target.value)}
                aria-label="Select month"
                className="h-10 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-3.5 text-xs font-semibold text-[var(--ea-ink)] focus:outline-none focus:border-primary focus:shadow-[var(--ea-focus-ring)] cursor-pointer"
              >
                {monthOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <Button
                size="sm"
                sheen
                onClick={() => setQuickAddOpen(true)}
                leftIcon={<MaterialIcon name="add" size={20} />}
              >
                Add Transaction
              </Button>
            </>
          }
        />
      </PageSection>

      {/* Asymmetric 6 / 3 / 3 Month Position Bento */}
      <PageSection stage="kpi" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <StatCard
          featured
          className="lg:col-span-6"
          label="Monthly Net Position"
          value={monthSummary.net}
          currency={currency}
          delta={`${savingsRatio}% net retention`}
          deltaTone={monthSummary.net >= 0 ? "emerald" : "rose"}
          hint={`${effectiveTransactions.length} entries recorded in ${activeMonthMeta.label}`}
          icon={<MaterialIcon name="savings" size={20} />}
          sparklineTone={monthSummary.net >= 0 ? "emerald" : "rose"}
        />
        <StatCard
          className="lg:col-span-3"
          label="Income"
          value={monthSummary.income}
          currency={currency}
          delta="Period inflows"
          deltaTone="emerald"
          icon={<MaterialIcon name="trending_up" size={20} />}
          sparklineTone="emerald"
        />
        <StatCard
          className="lg:col-span-3"
          label="Expenses"
          value={monthSummary.expense}
          currency={currency}
          delta="Period outflows"
          deltaTone="rose"
          icon={<MaterialIcon name="credit_card" size={20} />}
          sparklineTone="rose"
        />
      </PageSection>

      {/* Main Split: 7-col Calendar Grid + 5-col Analytics Rail */}
      <PageSection stage="chart" className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)] pb-3">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>

          <div
            key={monthKey}
            className="grid grid-cols-7 gap-2"
          >
            {Array.from({ length: leadingEmptyDays }).map((_, i) => (
              <div key={`pad-${i}`} className="min-h-[82px] rounded-[var(--radius-control)] bg-[var(--ea-surface-2)]/25" />
            ))}
            {dayCells.map((isoDay) => {
              const list = byDay.get(isoDay) ?? [];
              const inc = list
                .filter((t) => t.type === "earning")
                .reduce((s, t) => s + t.amountMajor, 0);
              const exp = list
                .filter((t) => t.type === "expense")
                .reduce((s, t) => s + t.amountMajor, 0);
              const net = inc - exp;
              const dayNum = Number(isoDay.slice(-2));
              const flowTotal = inc + exp;
              const incSharePct = flowTotal > 0 ? Math.round((inc / flowTotal) * 100) : 0;
              const expSharePct = flowTotal > 0 ? 100 - incSharePct : 0;
              return (
                <button
                  key={isoDay}
                  type="button"
                  onClick={() => {
                    setSelectedDay(isoDay);
                    setEditingId(null);
                  }}
                  className={cn(
                    "min-h-[84px] rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/40 p-2 text-left flex flex-col justify-between cursor-pointer",
                    "hover:border-[var(--ea-border-interactive)] hover:bg-[var(--ea-surface-hover)] active:scale-[0.98] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] transition-colors"
                  )}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-xs font-bold tabular-nums text-[var(--ea-ink)]">
                      {dayNum}
                    </span>
                    <div className="flex gap-1">
                      {inc > 0 ? <span className="h-2 w-2 rounded-full bg-accent-emerald" /> : null}
                      {exp > 0 ? <span className="h-2 w-2 rounded-full bg-accent-rose" /> : null}
                    </div>
                  </div>
                  {list.length > 0 ? (
                    <div className="space-y-1 w-full">
                      {inc > 0 ? (
                        <p className="truncate text-[10px] font-semibold tabular-nums text-[var(--ea-emerald-text)]">
                          +{formatCurrency(inc, currency, { compact: true })}
                        </p>
                      ) : null}
                      {exp > 0 ? (
                        <p className="truncate text-[10px] font-semibold tabular-nums text-[var(--ea-rose-text)]">
                          -{formatCurrency(exp, currency, { compact: true })}
                        </p>
                      ) : null}
                      {inc > 0 && exp > 0 ? (
                        <span
                          className={cn(
                            "inline-block rounded px-1 py-0.2 text-[9px] font-bold tabular-nums",
                            net >= 0
                              ? "bg-accent-emerald/10 text-[var(--ea-emerald-text)]"
                              : "bg-accent-rose/10 text-[var(--ea-rose-text)]"
                          )}
                        >
                          {formatCurrency(net, currency, { compact: true, showSign: true })}
                        </span>
                      ) : null}
                      {/* 3px micro stacked flow bar turning each cell into a daily mini-diagram */}
                      {flowTotal > 0 ? (
                        <div
                          className={cn(
                            "h-[3px] w-full overflow-hidden rounded-full bg-[var(--ea-surface)] flex",
                            net >= 0 ? "ring-1 ring-accent-emerald/30" : "ring-1 ring-accent-rose/30"
                          )}
                          aria-hidden="true"
                        >
                          {incSharePct > 0 ? (
                            <span
                              style={{ width: `${incSharePct}%` }}
                              className="h-full bg-accent-emerald"
                            />
                          ) : null}
                          {expSharePct > 0 ? (
                            <span
                              style={{ width: `${expSharePct}%` }}
                              className="h-full bg-accent-rose"
                            />
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    <span className="text-[10px] text-[var(--ea-ink-muted)]">—</span>
                  )}
                </button>
              );
            })}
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
              />
            </div>
          </Card>
        </div>
      </PageSection>

      {/* DayDetailPopup with full CRUD */}
      <Modal
        open={Boolean(selectedDay)}
        onClose={() => {
          setSelectedDay(null);
          setEditingId(null);
        }}
        title={selectedDay ? `Day Detail · ${selectedDay}` : undefined}
        description="Create, edit, duplicate, or delete transactions without leaving My Month."
        maxWidthClassName="max-w-2xl"
      >
        <div className="space-y-5">
          <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-4 space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
              Add Entry to {selectedDay}
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-4">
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
              <Button size="sm" onClick={handleAddForDay} leftIcon={<MaterialIcon name="add" size={20} />}>
                Save Entry
              </Button>
            </div>
          </div>

          <div className="divide-y divide-[var(--ea-divider)] max-h-[340px] overflow-y-auto pr-1">
            {dayList.length === 0 ? (
              <div className="py-8 text-center text-xs text-[var(--ea-ink-muted)] flex flex-col items-center gap-2">
                <MaterialIcon name="calendar_month" size={24} />
                <span>No entries logged on {selectedDay}.</span>
              </div>
            ) : (
              dayList.map((tx) =>
                editingId === tx.id ? (
                  <div key={tx.id} className="py-3 space-y-2.5">
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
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
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditingId(null)}
                        leftIcon={<MaterialIcon name="close" size={20} />}
                      >
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleSaveEdit(tx.id)}
                        leftIcon={<MaterialIcon name="check" size={20} />}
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

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={cn(
                          "font-semibold tabular-nums mr-2",
                          tx.type === "earning" ? "text-[var(--ea-emerald-text)]" : "text-[var(--ea-ink)]"
                        )}
                      >
                        {tx.type === "earning" ? "+" : "-"}
                        {formatCurrency(tx.amountMajor, tx.currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => beginEdit(tx)}
                        aria-label="Edit transaction"
                        title="Edit"
                        className="flex h-8 w-8 items-center justify-center rounded-[var(--ea-radius-sm)] text-[var(--ea-ink-muted)] hover:bg-[var(--ea-surface-hover)] hover:text-[var(--ea-primary-text)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer"
                      >
                        <MaterialIcon name="edit" size={20} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicate(tx)}
                        aria-label="Duplicate transaction"
                        title="Duplicate"
                        className="flex h-8 w-8 items-center justify-center rounded-[var(--ea-radius-sm)] text-[var(--ea-ink-muted)] hover:bg-[var(--ea-surface-hover)] hover:text-[var(--ea-emerald-text)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer"
                      >
                        <MaterialIcon name="content_copy" size={20} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(tx.id)}
                        aria-label="Delete transaction"
                        title="Delete"
                        className="flex h-8 w-8 items-center justify-center rounded-[var(--ea-radius-sm)] text-[var(--ea-ink-muted)] hover:bg-accent-rose/10 hover:text-[var(--ea-rose-text)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer"
                      >
                        <MaterialIcon name="delete" size={20} />
                      </button>
                    </div>
                  </div>
                )
              )
            )}
          </div>
        </div>
      </Modal>

      <QuickAddModal
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onCreated={() => mutate()}
      />
    </PageIntro>
  );
}
