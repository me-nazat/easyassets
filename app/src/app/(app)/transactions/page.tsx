"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { AnimatePresence, motion } from "framer-motion";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { convertCurrencyAmount, formatCurrency, SUPPORTED_CURRENCIES } from "@/lib/currency";
import { getMonthBounds, getMonthDropdownOptions, toMonthKey } from "@/lib/dateUtils";
import { computePercentDelta, deltaSemantics } from "@/lib/finance-math";
import { buildGuestPreviewSummary } from "@/lib/guest-preview";
import { INSTANT_TRANSITION, MOTION, popoverOriginVariants, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { Sparkline } from "@/components/charts/Sparkline";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { QuickAddModal } from "@/components/layout/QuickAddModal";
import { Badge } from "@/components/ui/Badge";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button, IconButton } from "@/components/ui/Button";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useTactileProps } from "@/components/ui/motion-primitives";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { PrivacyAmount } from "@/components/ui/PrivacyAmount";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Select } from "@/components/ui/Select";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/ui/StatCard";
import { SurfaceState } from "@/components/ui/SurfaceState";
import { Table } from "@/components/ui/Table";
import { toast } from "@/components/ui/Toast";

interface TxAttachment {
  fileToken: string;
  fileName: string;
  mimeType: string;
}

interface TxRow {
  id: number;
  type: "expense" | "earning" | "transfer";
  amountMajor: number;
  currency: string;
  category: string;
  description: string;
  date: string;
  attachments?: TxAttachment[];
}

const TX_CATEGORIES = [
  "Food",
  "Transport",
  "Housing",
  "Utilities",
  "Shopping",
  "Health",
  "Entertainment",
  "Education",
  "Business",
  "Travel",
  "Salary",
  "Freelance",
  "Dividends",
  "Investment",
  "Other",
];

function StarterIllustration({ kind }: { kind: "quick" | "scan" | "csv" }) {
  return (
    <svg viewBox="0 0 80 52" fill="none" className="h-12 w-20" aria-hidden="true">
      <rect x="6" y="6" width="68" height="40" rx="8" fill="var(--ea-surface-2)" stroke="var(--ea-border-strong)" strokeWidth="1.5" />
      {kind === "quick" ? (
        <>
          <path d="M16 20H46M16 29H36" stroke="var(--ea-ink-muted)" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="58" cy="26" r="8" fill="var(--color-primary)" fillOpacity="0.16" stroke="var(--color-primary)" strokeWidth="1.5" />
          <path d="M58 22V30M54 26H62" stroke="var(--color-primary)" strokeWidth="1.5" strokeLinecap="round" />
        </>
      ) : kind === "scan" ? (
        <>
          <path d="M18 16H28M18 16V24M62 16H52M62 16V24M18 36H28M18 36V28M62 36H52M62 36V28" stroke="var(--color-primary)" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M24 26H56" stroke="var(--color-accent-emerald)" strokeWidth="1.5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M18 18H62M18 26H62M18 34H46" stroke="var(--ea-ink-muted)" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M56 30L62 36M62 30L56 36" stroke="var(--color-accent-emerald)" strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export default function TransactionsPage() {
  const router = useRouter();
  const { user, currency, rates, t } = useApp();
  const { enabled } = useMotionSafe();
  const cardMotion = useTactileProps("interactiveCard");
  const currentMonth = toMonthKey();
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [scope, setScope] = useState<"full_month" | "custom">("full_month");
  const [filterType, setFilterType] = useState<"all" | "expense" | "earning">("all");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [catMenuOpen, setCatMenuOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [range, setRange] = useState({ start: "", end: "" });

  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkCategory, setBulkCategory] = useState("Food");
  const [bulkBusy, setBulkBusy] = useState(false);

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [highlightedTxId, setHighlightedTxId] = useState<number | null>(null);
  const [editTarget, setEditTarget] = useState<TxRow | null>(null);
  const [editType, setEditType] = useState<"expense" | "earning" | "transfer">("expense");
  const [editAmount, setEditAmount] = useState("");
  const [editCurrency, setEditCurrency] = useState(currency);
  const [editCategory, setEditCategory] = useState("Food");
  const [editDescription, setEditDescription] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editSaving, setEditSaving] = useState(false);

  const [scanOpen, setScanOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanNotice, setScanNotice] = useState<string | null>(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  const attachInputRef = useRef<HTMLInputElement>(null);
  const [attachingTxId, setAttachingTxId] = useState<number | null>(null);

  const monthOptions = useMemo(() => getMonthDropdownOptions(currentMonth, 14, 2), [currentMonth]);
  const monthBounds = getMonthBounds(selectedMonth);

  const queryKey = user
    ? scope === "full_month"
      ? `/api/transactions?startDate=${monthBounds.start}&endDate=${monthBounds.end}`
      : "/api/transactions"
    : null;

  const { data, isLoading, error, mutate } = useSWR<{ transactions: TxRow[] }>(queryKey);

  const baseTransactions: TxRow[] = useMemo(() => {
    if (user) return data?.transactions ?? [];
    const guest = buildGuestPreviewSummary(currency, selectedMonth);
    return guest.periodTransactions.map((tx) => ({
      id: tx.id,
      type: tx.type,
      amountMajor: tx.amount,
      currency: tx.currency,
      category: tx.category,
      description: tx.description,
      date: tx.date,
      attachments: [],
    }));
  }, [user, data, currency, selectedMonth]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return baseTransactions.filter((tx) => {
      if (filterType !== "all" && tx.type !== filterType) return false;
      if (selectedCategories.length > 0 && !selectedCategories.includes(tx.category)) return false;
      if (scope === "custom") {
        if (range.start && tx.date < range.start) return false;
        if (range.end && tx.date > range.end) return false;
      }
      if (
        q &&
        !tx.description.toLowerCase().includes(q) &&
        !tx.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [baseTransactions, filterType, selectedCategories, scope, range, search]);

  const categoryTrendMap = useMemo(() => {
    const grouped = new Map<string, Array<{ date: string; val: number }>>();
    for (const tx of baseTransactions) {
      const amt = convertCurrencyAmount(tx.amountMajor, tx.currency, currency, rates);
      const list = grouped.get(tx.category) ?? [];
      list.push({ date: tx.date, val: amt });
      grouped.set(tx.category, list);
    }
    const out = new Map<string, { values: number[]; labels: string[] }>();
    for (const [cat, list] of grouped.entries()) {
      if (list.length < 2) continue;
      list.sort((a, b) => a.date.localeCompare(b.date));
      const slice = list.slice(-10);
      out.set(cat, {
        values: slice.map((item) => item.val),
        labels: slice.map((item) => item.date),
      });
    }
    return out;
  }, [baseTransactions, currency, rates]);

  const kpis = useMemo(() => {
    let earnings = 0;
    let expenses = 0;
    let largestExpense = 0;
    const catCounts = new Map<string, number>();

    for (const tx of rows) {
      const converted = convertCurrencyAmount(tx.amountMajor, tx.currency, currency, rates);
      if (tx.type === "earning") {
        earnings += converted;
      } else if (tx.type === "expense") {
        expenses += converted;
        if (converted > largestExpense) largestExpense = converted;
        catCounts.set(tx.category, (catCounts.get(tx.category) ?? 0) + 1);
      }
    }

    let frequentCategory = "None";
    let maxCount = 0;
    for (const [cat, cnt] of catCounts.entries()) {
      if (cnt > maxCount) {
        maxCount = cnt;
        frequentCategory = cat;
      }
    }

    return {
      earnings: Math.round(earnings * 100) / 100,
      expenses: Math.round(expenses * 100) / 100,
      net: Math.round((earnings - expenses) * 100) / 100,
      largestExpense: Math.round(largestExpense * 100) / 100,
      frequentCategory,
      frequentCount: maxCount,
    };
  }, [rows, currency, rates]);

  function toggleRowSelection(id: number) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function toggleAllVisible() {
    if (selectedIds.length === rows.length && rows.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(rows.map((r) => r.id));
    }
  }

  async function handleBulkDelete() {
    if (!user || selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      await Promise.all(
        selectedIds.map((id) => apiFetch(`/api/transactions/${id}`, { method: "DELETE" }))
      );
      toast.success(`Removed ${selectedIds.length} entries`);
      setSelectedIds([]);
      await mutate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Bulk delete failed");
    } finally {
      setBulkBusy(false);
    }
  }

  async function handleBulkRecategorize() {
    if (!user || selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      await Promise.all(
        selectedIds.map((id) =>
          apiFetch(`/api/transactions/${id}`, {
            method: "PATCH",
            body: JSON.stringify({ category: bulkCategory }),
          })
        )
      );
      toast.success(`Updated ${selectedIds.length} entries to ${bulkCategory}`);
      setSelectedIds([]);
      await mutate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Bulk recategorize failed");
    } finally {
      setBulkBusy(false);
    }
  }

  async function handleDeleteWithUndo(tx: TxRow) {
    if (!user) {
      toast.error("Sign in to delete ledger entries");
      return;
    }
    const snapshot = data?.transactions ?? [];
    await mutate(
      { transactions: snapshot.filter((item) => item.id !== tx.id) },
      false
    );

    try {
      await apiFetch(`/api/transactions/${tx.id}`, { method: "DELETE" });
      toast.success(`Removed "${tx.description || tx.category}"`, {
        action: {
          label: "Undo",
          onClick: () => {
            void (async () => {
              await mutate({ transactions: snapshot }, false);
              try {
                await apiFetch("/api/transactions", {
                  method: "POST",
                  body: JSON.stringify({
                    type: tx.type,
                    amount: tx.amountMajor,
                    currency: tx.currency,
                    category: tx.category,
                    description: tx.description,
                    date: tx.date,
                  }),
                });
                toast.success("Restored transaction");
                void mutate();
              } catch (undoErr) {
                await mutate(
                  { transactions: snapshot.filter((item) => item.id !== tx.id) },
                  false
                );
                toast.error(
                  undoErr instanceof Error ? undoErr.message : "Could not restore transaction"
                );
              }
            })();
          },
        },
      });
      mutate();
    } catch (err) {
      await mutate({ transactions: snapshot }, false);
      toast.error(err instanceof Error ? err.message : "Delete failed — restored entry");
    }
  }

  async function handleDuplicate(tx: TxRow) {
    if (!user) {
      toast.error("Sign in to duplicate entries");
      return;
    }
    try {
      await apiFetch("/api/transactions", {
        method: "POST",
        body: JSON.stringify({
          type: tx.type,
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
      toast.error(err instanceof Error ? err.message : "Duplicate failed");
    }
  }

  function handleOpenEdit(tx: TxRow) {
    setEditTarget(tx);
    setEditType(tx.type);
    setEditAmount(String(tx.amountMajor));
    setEditCurrency(tx.currency);
    setEditCategory(tx.category);
    setEditDescription(tx.description);
    setEditDate(tx.date);
  }

  async function handleSaveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editTarget) return;
    if (!user) {
      toast.error("Sign in to save edits");
      return;
    }
    const num = Number(editAmount);
    if (!Number.isFinite(num) || num <= 0) {
      toast.error("Amount must be greater than zero");
      return;
    }
    setEditSaving(true);
    try {
      await apiFetch(`/api/transactions/${editTarget.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          type: editType,
          amount: num,
          currency: editCurrency,
          category: editCategory,
          description: editDescription,
          date: editDate,
        }),
      });
      const savedId = editTarget.id;
      toast.success("Transaction updated");
      setEditTarget(null);
      setHighlightedTxId(savedId);
      window.setTimeout(() => setHighlightedTxId((cur) => (cur === savedId ? null : cur)), MOTION.durationsMs.tintFade);
      await mutate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update entry");
    } finally {
      setEditSaving(false);
    }
  }

  async function handleReceiptFile(file: File | undefined) {
    if (!file) return;
    setScanning(true);
    setScanNotice(null);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Could not read file"));
        reader.readAsDataURL(file);
      });
      const res = await apiFetch<{
        configured: boolean;
        message?: string;
        extracted?: {
          merchant: string;
          amount: number;
          currency: string;
          category: string;
          date: string;
          notes?: string;
        };
      }>("/api/transactions/scan", {
        method: "POST",
        body: JSON.stringify({ imageBase64: base64, mimeType: file.type }),
      });

      if (!res.configured) {
        setScanNotice(res.message || "AI receipt scanning is not configured.");
      } else if (res.extracted) {
        setScanOpen(false);
        setQuickAddOpen(true);
        toast.success("Receipt extracted — confirm details.");
      } else {
        setScanNotice(res.message || "No structured receipt totals detected.");
      }
    } catch (err) {
      setScanNotice(err instanceof Error ? err.message : "Receipt scan failed.");
    } finally {
      setScanning(false);
    }
  }

  async function handleAttachFile(file: File | undefined) {
    if (!file || !attachingTxId) return;
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Failed to read file"));
        reader.readAsDataURL(file);
      });
      await apiFetch(`/api/transactions/${attachingTxId}/attachments`, {
        method: "POST",
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type || "image/png",
          dataUrl,
        }),
      });
      toast.success(`Attached "${file.name}"`);
      setAttachingTxId(null);
      mutate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Attachment upload failed");
    }
  }

  const periodStamp =
    scope === "full_month"
      ? `${selectedMonth} (Full Month)`
      : range.start || range.end
        ? `${range.start || "..."} → ${range.end || "..."}`
        : "All Dates";

  return (
    <PageIntro>
      <input
        ref={attachInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,application/pdf"
        className="hidden"
        onChange={(e) => {
          void handleAttachFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <PageSection stage="header">
        <PageHeader
          eyebrow="Ledger Command Center"
          title="Transactions Ledger"
          subtitle="Record, scan receipts, filter categories, and reconcile multi-currency entries."
          actions={
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setScanNotice(null);
                  setScanOpen(true);
                }}
                leftIcon={<MaterialIcon name="photo_camera" size={20} />}
              >
                Smart Scan
              </Button>

              <div className="relative">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setExportMenuOpen((o) => !o)}
                  rightIcon={
                    <motion.span
                      animate={{ rotate: exportMenuOpen ? 180 : 0 }}
                      transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                      className="inline-flex"
                    >
                      <MaterialIcon name="keyboard_arrow_down" size={20} />
                    </motion.span>
                  }
                  leftIcon={<MaterialIcon name="download" size={20} />}
                >
                  Export
                </Button>

                <AnimatePresence>
                  {exportMenuOpen ? (
                    <motion.div
                      variants={enabled ? popoverOriginVariants : undefined}
                      initial={enabled ? "hidden" : false}
                      animate={enabled ? "visible" : { opacity: 1, scale: 1 }}
                      exit={enabled ? "exit" : undefined}
                      style={{ transformOrigin: "top right" }}
                      className="absolute right-0 mt-2 w-52 rounded-[var(--ea-radius-md)] ea-surface-elevated p-2 space-y-1 z-30"
                    >
                      {[
                        { fmt: "csv", label: "CSV Ledger", desc: "Raw tabular rows" },
                        { fmt: "xlsx", label: "Excel (.xlsx)", desc: "Formatted workbook" },
                        { fmt: "pdf", label: "PDF Statement", desc: "Audit-ready report" },
                      ].map((item) => (
                        <a
                          key={item.fmt}
                          href={`/api/export?format=${item.fmt}`}
                          onClick={() => setExportMenuOpen(false)}
                          className="ea-focus-outline block rounded-[var(--radius-control)] px-3 py-2 text-xs hover:bg-[var(--ea-surface-hover)] transition-colors duration-[var(--duration-hover)]"
                        >
                          <p className="font-semibold text-[var(--ea-ink)]">{item.label}</p>
                          <p className="text-[11px] text-[var(--ea-ink-muted)]">{item.desc}</p>
                        </a>
                      ))}
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>

              <Button
                size="sm"
                sheen
                onClick={() => setQuickAddOpen(true)}
                leftIcon={<MaterialIcon name="add" size={20} />}
              >
                Quick Add
              </Button>
            </>
          }
        />
      </PageSection>

      {!user ? (
        <GuestGuard actionLabel="Sign in to create, edit, duplicate, attach receipts, and export transactions">
          <></>
        </GuestGuard>
      ) : null}

      {/* Asymmetric Tiered Summary Strip: Hero Net Flow + Supporting Metrics + Sunken Top Category */}
      {(() => {
        const netFlowPct = computePercentDelta(kpis.earnings, kpis.expenses);
        const netSem = deltaSemantics("savings", kpis.expenses === 0 && kpis.earnings === 0 ? 0 : netFlowPct, "expenses");
        return (
          <PageSection stage="kpi" className="grid grid-cols-1 gap-[var(--space-4)] sm:grid-cols-2 lg:grid-cols-12">
            <StatCard
              tier="hero"
              className="lg:col-span-4"
              label="Net Flow"
              value={kpis.net}
              currency={currency}
              delta={`${rows.length} entries`}
              deltaTone={rows.length === 0 ? "neutral" : netSem.tone}
              deltaArrow={kpis.net > 0 ? "trending_up" : kpis.net < 0 ? "trending_down" : "arrow_forward"}
              deltaTitle={netSem.title}
              iconTone={netSem.tone === "rose" ? "rose" : netSem.tone === "amber" ? "amber" : "primary"}
              icon={<MaterialIcon name="savings" size={20} />}
            />
            <StatCard
              className="lg:col-span-2"
              label="Earnings"
              value={kpis.earnings}
              currency={currency}
              delta="Inflows"
              deltaTone="neutral"
              iconTone="emerald"
              icon={<MaterialIcon name="trending_up" size={20} />}
            />
            <StatCard
              className="lg:col-span-2"
              label="Expenses"
              value={kpis.expenses}
              currency={currency}
              delta="Outflows"
              deltaTone="neutral"
              iconTone="rose"
              icon={<MaterialIcon name="credit_card" size={20} />}
            />
            <StatCard
              className="lg:col-span-2"
              label="Largest Outflow"
              value={kpis.largestExpense}
              currency={currency}
              delta={periodStamp.split(" ")[0]}
              deltaTone="neutral"
              iconTone="amber"
            />
            <div className="lg:col-span-2 ea-surface-sunken rounded-[var(--radius-card)] p-[var(--space-5)] flex flex-col justify-between gap-2">
              <span className="ea-eyebrow text-[var(--ea-ink-muted)]">
                Top Category
              </span>
              <p className="font-heading text-[length:var(--text-heading)] font-semibold text-[var(--ea-ink)] truncate">
                {kpis.frequentCategory}
              </p>
              <Badge tone="neutral">{kpis.frequentCount} entries</Badge>
            </div>
          </PageSection>
        );
      })()}

      {/* Sticky Glass Filter Dock */}
      <div className="sticky top-[68px] z-20 ea-glass rounded-[var(--ea-radius-lg)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter month"
              value={selectedMonth}
              disabled={scope === "custom"}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="h-9 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-3 text-xs font-semibold text-[var(--ea-ink)] disabled:opacity-45 cursor-pointer"
            >
              {monthOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <SegmentedControl
              layoutId="tx-scope"
              value={scope}
              onChange={setScope}
              options={[
                { value: "full_month", label: "Full Month" },
                { value: "custom", label: "Custom" },
              ]}
            />

            <SegmentedControl
              layoutId="tx-filter"
              value={filterType}
              onChange={setFilterType}
              options={[
                { value: "all", label: "All" },
                { value: "expense", label: "Expenses" },
                { value: "earning", label: "Earnings" },
              ]}
            />

            {/* Category Multi-Select Trigger */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setCatMenuOpen((o) => !o)}
                className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-3 text-xs font-semibold text-[var(--ea-ink)] hover:border-[var(--ea-border-interactive)] cursor-pointer"
              >
                <MaterialIcon name="filter_list" size={20} />
                <span>
                  Categories {selectedCategories.length ? `(${selectedCategories.length})` : "(All)"}
                </span>
              </button>

              <AnimatePresence>
                {catMenuOpen ? (
                  <motion.div
                    variants={enabled ? popoverOriginVariants : undefined}
                    initial={enabled ? "hidden" : false}
                    animate={enabled ? "visible" : { opacity: 1, scale: 1 }}
                    exit={enabled ? "exit" : undefined}
                    style={{ transformOrigin: "top left" }}
                    className="absolute left-0 mt-2 w-64 rounded-[var(--ea-radius-md)] ea-surface-elevated p-3 space-y-2.5 z-30"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--ea-ink)]">Filter Categories</span>
                      <button
                        type="button"
                        onClick={() => setSelectedCategories([])}
                        className="text-[var(--ea-primary-text)] hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {TX_CATEGORIES.map((cat) => {
                        const active = selectedCategories.includes(cat);
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() =>
                              setSelectedCategories((prev) =>
                                prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
                              )
                            }
                            className={cn(
                              "ea-focus-outline rounded-[var(--radius-pill)] px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors duration-[var(--duration-hover)]",
                              active
                                ? "bg-primary text-white"
                                : "border border-[var(--ea-border)] bg-[var(--ea-surface)] text-[var(--ea-ink-secondary)]"
                            )}
                          >
                            {cat}
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="w-full sm:w-60">
              <Input
                value={search}
                clearable
                onClear={() => setSearch("")}
                onChange={(e) => setSearch(e.target.value)}
                leftAdornment={<MaterialIcon name="search" size={20} />}
                placeholder="Search description or category..."
              />
            </div>
            <Link
              href="/bank-import"
              className="shrink-0 text-xs font-semibold text-[var(--ea-primary-text)] hover:underline px-1"
            >
              CSV Import
            </Link>
          </div>
        </div>

        {scope === "custom" ? <DateRangePicker value={range} onChange={setRange} /> : null}
      </div>

      <SurfaceState
        loading={isLoading}
        error={error}
        onRetry={() => void mutate()}
        skeleton={<TableSkeleton rows={6} />}
        isEmpty={rows.length === 0}
        empty={
          /* Designed Empty State with 3 Starter Actions */
          <div className="ea-surface rounded-[var(--ea-radius-lg)] p-6 sm:p-8 space-y-6">
            <div className="space-y-1 text-center max-w-lg mx-auto">
              <h2 className="font-heading text-lg font-semibold text-[var(--ea-ink)]">
                {t("transactions.emptyTitle")}
              </h2>
              <p className="text-xs text-[var(--ea-ink-muted)] leading-relaxed">
                {t("transactions.emptySubtitle")}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <motion.button
                type="button"
                {...cardMotion}
                onClick={() => setQuickAddOpen(true)}
                className="ea-focus-outline lg:col-span-6 rounded-[var(--ea-radius-md)] border border-primary/25 bg-primary/6 p-5 text-left space-y-3 cursor-pointer hover:shadow-[var(--ea-elev-3)]"
              >
                <StarterIllustration kind="quick" />
                <div>
                  <p className="font-heading text-sm font-semibold text-[var(--ea-ink)]">
                    {t("transactions.starterQuickAdd")}
                  </p>
                  <p className="text-xs text-[var(--ea-ink-muted)] mt-1">
                    {t("transactions.starterQuickAddDesc")}
                  </p>
                </div>
              </motion.button>

              <motion.button
                type="button"
                {...cardMotion}
                onClick={() => {
                  setScanNotice(null);
                  setScanOpen(true);
                }}
                className="ea-focus-outline lg:col-span-3 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/50 p-5 text-left space-y-3 cursor-pointer hover:shadow-[var(--ea-elev-3)]"
              >
                <StarterIllustration kind="scan" />
                <div>
                  <p className="font-heading text-sm font-semibold text-[var(--ea-ink)]">
                    {t("transactions.starterScan")}
                  </p>
                  <p className="text-xs text-[var(--ea-ink-muted)] mt-1">
                    {t("transactions.starterScanDesc")}
                  </p>
                </div>
              </motion.button>

              <motion.button
                type="button"
                {...cardMotion}
                onClick={() => router.push("/bank-import")}
                className="ea-focus-outline lg:col-span-3 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/50 p-5 text-left space-y-3 cursor-pointer hover:shadow-[var(--ea-elev-3)]"
              >
                <StarterIllustration kind="csv" />
                <div>
                  <p className="font-heading text-sm font-semibold text-[var(--ea-ink)]">
                    {t("transactions.starterCsv")}
                  </p>
                  <p className="text-xs text-[var(--ea-ink-muted)] mt-1">
                    {t("transactions.starterCsvDesc")}
                  </p>
                </div>
              </motion.button>
            </div>
          </div>
        }
      >
        <>
          <div className="hidden md:block">
            <Table
              rows={rows}
              getRowKey={(r) => r.id}
              isRowSelected={(r) => selectedIds.includes(r.id)}
              highlightedRowKey={highlightedTxId}
              footer={
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={toggleAllVisible}
                      className="text-xs font-semibold text-[var(--ea-primary-text)] hover:underline cursor-pointer"
                    >
                      {selectedIds.length === rows.length ? "Deselect all" : "Select all"}
                    </button>
                    <span>Showing {rows.length} transactions</span>
                  </div>
                  <span>Active period: {periodStamp}</span>
                </div>
              }
              columns={[
                {
                  key: "select",
                  header: "Select",
                  render: (tx) => (
                    <input
                      type="checkbox"
                      aria-label={`Select ${tx.description || tx.category}`}
                      checked={selectedIds.includes(tx.id)}
                      onChange={() => toggleRowSelection(tx.id)}
                      className="h-4 w-4 rounded accent-primary cursor-pointer"
                    />
                  ),
                },
                {
                  key: "transaction",
                  header: "Transaction",
                  sortValue: (tx) => (tx.description || tx.category).toLowerCase(),
                  render: (tx) => (
                    <div className="flex items-center gap-3">
                      <CategoryIcon category={tx.category} />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[var(--ea-ink)]">
                          {tx.description || tx.category}
                        </p>
                        {tx.attachments && tx.attachments.length > 0 ? (
                          <Link
                            href={`/transactions/tx-${tx.id}/file/${tx.attachments[0].fileToken}`}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ea-primary-text)] hover:underline mt-0.5"
                          >
                            <MaterialIcon name="visibility" size={20} />
                            <span>{tx.attachments[0].fileName}</span>
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  ),
                },
                {
                  key: "category",
                  header: "Category",
                  sortValue: (tx) => tx.category.toLowerCase(),
                  render: (tx) => <Badge tone="neutral">{tx.category}</Badge>,
                },
                {
                  key: "trend",
                  header: "Trend",
                  render: (tx) => {
                    const series = categoryTrendMap.get(tx.category);
                    if (!series) return null;
                    return (
                      <Sparkline
                        values={series.values}
                        labels={series.labels}
                        tone={tx.type === "earning" ? "emerald" : "rose"}
                        deltaTint
                        tooltip
                        width={68}
                        height={20}
                        currency={currency}
                      />
                    );
                  },
                },
                {
                  key: "date",
                  header: "Date",
                  sortValue: (tx) => tx.date,
                  render: (tx) => (
                    <span className="text-xs text-[var(--ea-ink-muted)] tabular-nums">{tx.date}</span>
                  ),
                },
                {
                  key: "amount",
                  header: "Amount",
                  align: "right",
                  sortValue: (tx) =>
                    convertCurrencyAmount(tx.amountMajor, tx.currency, currency, rates) *
                    (tx.type === "earning" ? 1 : -1),
                  render: (tx) => (
                    <div className="text-right">
                      <span
                        className={
                          tx.type === "earning"
                            ? "font-semibold text-[var(--ea-emerald-text)] tabular-nums"
                            : "font-semibold text-[var(--ea-rose-text)] tabular-nums"
                        }
                      >
                        {tx.type === "earning" ? "+" : "−"}
                        <PrivacyAmount amount={tx.amountMajor} currency={tx.currency || currency} />
                      </span>
                    </div>
                  ),
                },
                {
                  key: "actions",
                  header: "Actions",
                  align: "right",
                  isAction: true,
                  render: (tx) => (
                    <div className="inline-flex items-center justify-end gap-1">
                      <IconButton
                        label="Edit"
                        aria-label="Edit transaction"
                        onClick={() => handleOpenEdit(tx)}
                        className="h-8 w-8 text-[var(--ea-ink-muted)] hover:text-[var(--ea-primary-text)]"
                      >
                        <MaterialIcon name="edit" size={20} />
                      </IconButton>
                      <IconButton
                        label="Duplicate"
                        aria-label="Duplicate transaction"
                        onClick={() => handleDuplicate(tx)}
                        className="h-8 w-8 text-[var(--ea-ink-muted)] hover:text-[var(--ea-emerald-text)]"
                      >
                        <MaterialIcon name="content_copy" size={20} />
                      </IconButton>
                      <IconButton
                        label="Attach Receipt"
                        aria-label="Attach receipt"
                        onClick={() => {
                          if (!user) {
                            toast.error("Sign in to attach receipts");
                            return;
                          }
                          setAttachingTxId(tx.id);
                          attachInputRef.current?.click();
                        }}
                        className="h-8 w-8 text-[var(--ea-ink-muted)] hover:text-[var(--ea-primary-text)]"
                      >
                        <MaterialIcon name="attach_file" size={20} />
                      </IconButton>
                      {tx.attachments && tx.attachments.length > 0 ? (
                        <IconButton
                          label="View File"
                          aria-label="View attachment"
                          onClick={() => router.push(`/transactions/tx-${tx.id}/file/${tx.attachments![0].fileToken}`)}
                          className="h-8 w-8 text-[var(--ea-primary-text)] hover:bg-primary/10"
                        >
                          <MaterialIcon name="visibility" size={20} />
                        </IconButton>
                      ) : null}
                      <IconButton
                        label="Delete"
                        aria-label="Delete transaction"
                        onClick={() => handleDeleteWithUndo(tx)}
                        className="h-8 w-8 text-[var(--ea-ink-muted)] hover:bg-accent-rose/10 hover:text-[var(--ea-rose-text)]"
                      >
                        <MaterialIcon name="delete" size={20} />
                      </IconButton>
                    </div>
                  ),
                },
              ]}
            />
          </div>

          {/* Mobile Stacked Card Stream (44px touch targets, swipe-to-delete) */}
          <div className="space-y-2.5 md:hidden">
            <AnimatePresence initial={false}>
              {rows.map((tx) => (
                <motion.div
                  key={tx.id}
                  layout={enabled}
                  initial={enabled ? { opacity: 0, y: 10 } : false}
                  animate={{ opacity: 1, y: 0, transition: enabled ? SPRINGS.gentle : INSTANT_TRANSITION }}
                  exit={
                    !enabled
                      ? { opacity: 0, transition: INSTANT_TRANSITION }
                      : {
                        opacity: 0,
                        scaleY: 0.85,
                        transition: {
                          duration: MOTION.durations.exitStandard,
                          ease: MOTION.easings.standard,
                        },
                      }
                  }
                  className="relative overflow-hidden rounded-[var(--ea-radius-md)] bg-accent-rose/15 origin-top"
                >
                  <div className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-xs font-bold uppercase tracking-wider text-[var(--ea-rose-text)]">
                    Swipe left to delete
                  </div>
                  <motion.div
                    drag={enabled ? "x" : false}
                    dragConstraints={{ left: -120, right: 0 }}
                    dragElastic={0.1}
                    transition={MOTION.springs.snappy}
                    onDragEnd={(_, info) => {
                      if (info.offset.x < -85 || info.velocity.x < -500) {
                        void handleDeleteWithUndo(tx);
                      }
                    }}
                    className="ea-surface rounded-[var(--ea-radius-md)] p-4 flex items-center justify-between gap-3 relative z-10"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <CategoryIcon category={tx.category} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--ea-ink)]">
                          {tx.description || tx.category}
                        </p>
                        <p className="text-xs text-[var(--ea-ink-muted)]">
                          {tx.category} · {tx.date}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        className={
                          tx.type === "earning"
                            ? "text-sm font-bold text-[var(--ea-emerald-text)] tabular-nums"
                            : "text-sm font-bold text-[var(--ea-rose-text)] tabular-nums"
                        }
                      >
                        {tx.type === "earning" ? "+" : "−"}
                        <PrivacyAmount amount={tx.amountMajor} currency={tx.currency} />
                      </span>
                      <IconButton
                        label="Edit"
                        aria-label="Edit transaction"
                        onClick={() => handleOpenEdit(tx)}
                        className="h-11 w-11 text-[var(--ea-ink-muted)] hover:text-[var(--ea-primary-text)]"
                      >
                        <MaterialIcon name="edit" size={20} />
                      </IconButton>
                    </div>
                  </motion.div>
                </motion.div>
              ))}
            </AnimatePresence>
            <p className="text-xs text-center text-[var(--ea-ink-muted)] pt-1">
              Showing {rows.length} transactions · {periodStamp}
            </p>
          </div>
        </>
      </SurfaceState>

      {/* Bulk-Select Action Bar sliding up from bottom */}
      <AnimatePresence>
        {selectedIds.length > 0 ? (
          <motion.div
            initial={enabled ? { y: 40, opacity: 0 } : false}
            animate={{ y: 0, opacity: 1 }}
            exit={enabled ? { y: 40, opacity: 0 } : { opacity: 0 }}
            transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
            className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-40 ea-glass rounded-[var(--ea-radius-lg)] px-4 py-3 flex flex-wrap items-center gap-3 shadow-[var(--ea-elev-4)] max-w-[95vw]"
          >
            <span className="text-xs font-semibold text-[var(--ea-ink)] tabular-nums">
              {selectedIds.length} {t("transactions.bulkSelected")}
            </span>
            <select
              aria-label="Bulk recategorize target"
              value={bulkCategory}
              onChange={(e) => setBulkCategory(e.target.value)}
              className="h-9 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-2.5 text-xs font-medium text-[var(--ea-ink)]"
            >
              {TX_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <Button size="sm" variant="secondary" loading={bulkBusy} onClick={() => void handleBulkRecategorize()}>
              {t("transactions.bulkRecategorize")}
            </Button>
            <Button size="sm" variant="danger" loading={bulkBusy} onClick={() => void handleBulkDelete()}>
              {t("transactions.bulkDelete")}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelectedIds([])}>
              {t("transactions.bulkClear")}
            </Button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <QuickAddModal
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onCreated={() => mutate()}
      />

      {/* Spring BottomSheet for Quick Edit */}
      <BottomSheet
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit Ledger Entry"
        subtitle={editTarget ? `${editTarget.category} · ${editTarget.date}` : undefined}
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <SegmentedControl
            layoutId="tx-edit-type"
            value={editType}
            onChange={setEditType}
            options={[
              { value: "expense", label: "Expense" },
              { value: "earning", label: "Earning" },
              { value: "transfer", label: "Transfer" },
            ]}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Amount"
              type="number"
              step="0.01"
              min="0.01"
              required
              value={editAmount}
              onChange={(e) => setEditAmount(e.target.value)}
            />
            <Select
              label="Currency"
              value={editCurrency}
              onChange={(e) => setEditCurrency(e.target.value)}
              options={SUPPORTED_CURRENCIES.map((c) => ({ value: c, label: c }))}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Category"
              value={editCategory}
              onChange={(e) => setEditCategory(e.target.value)}
              options={TX_CATEGORIES.map((c) => ({ value: c, label: c }))}
            />
            <Input
              label="Date"
              type="date"
              required
              value={editDate}
              onChange={(e) => setEditDate(e.target.value)}
            />
          </div>
          <Input
            label="Description"
            value={editDescription}
            onChange={(e) => setEditDescription(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setEditTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={editSaving} sheen>
              Save Changes
            </Button>
          </div>
        </form>
      </BottomSheet>

      <Modal
        open={scanOpen}
        onClose={() => setScanOpen(false)}
        title="Smart Receipt Scanner"
        description={`Upload or photograph a receipt to extract an editable ${formatCurrency(0, currency).slice(0, 1)} entry via Gemini Vision.`}
      >
        <div className="space-y-4">
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            capture="environment"
            disabled={scanning}
            onChange={(e) => void handleReceiptFile(e.target.files?.[0])}
            className="block w-full text-sm text-[var(--ea-ink-secondary)] file:mr-4 file:rounded-[var(--radius-control)] file:border-0 file:bg-primary file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white cursor-pointer"
          />
          {scanning ? (
            <p className="text-xs text-[var(--ea-primary-text)] font-medium">
              Extracting merchant, total, currency, and date with Gemini Vision...
            </p>
          ) : null}
          {scanNotice ? (
            <p className="rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] p-3 text-xs text-[var(--ea-ink-secondary)]">
              {scanNotice}
            </p>
          ) : null}
        </div>
      </Modal>
    </PageIntro>
  );
}
