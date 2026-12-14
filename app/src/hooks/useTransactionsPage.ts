"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import type { BlockDescriptor } from "@/blocks";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { downloadExport } from "@/lib/export-client";
import { convertCurrencyAmount, formatCurrency } from "@/lib/currency";
import { getMonthBounds, getMonthDropdownOptions, toMonthKey } from "@/lib/dateUtils";
import { buildGuestPreviewSummary } from "@/lib/guest-preview";
import { MOTION } from "@/lib/motion";
import type { ExternalToast } from "sonner";
import { useTactileProps } from "@/components/ui/motion-primitives";

const toast = {
  success: (message: string, opts?: ExternalToast) => {
    void import("@/components/ui/Toast").then((m) => m.toast.success(message, opts));
  },
  error: (message: string, opts?: ExternalToast) => {
    void import("@/components/ui/Toast").then((m) => m.toast.error(message, opts));
  },
};

export interface TxAttachment {
  fileToken: string;
  fileName: string;
  mimeType: string;
}

export interface TxRow {
  id: number;
  type: "expense" | "earning" | "transfer";
  amountMajor: number;
  currency: string;
  category: string;
  description: string;
  date: string;
  attachments?: TxAttachment[];
}

export const TX_CATEGORIES = [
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

export function useTransactionsPage() {
  const router = useRouter();
  const { user, currency, rates, t } = useApp();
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
  const [exportingFmt, setExportingFmt] = useState<string | null>(null);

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
      if (q && !tx.description.toLowerCase().includes(q) && !tx.category.toLowerCase().includes(q)) {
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
      if (tx.type === "earning") earnings += converted;
      else if (tx.type === "expense") {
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

  const periodStamp =
    scope === "full_month"
      ? `${selectedMonth} (Full Month)`
      : range.start || range.end
        ? `${range.start || "..."} → ${range.end || "..."}`
        : "All Dates";

  const descriptors = useMemo<BlockDescriptor[]>(() => {
    const topTx = rows[0];
    return [
      {
        id: "input-group",
        analyticsId: "tx-search-input-group",
        props: {
          label: "",
          placeholder: "Search description or category...",
          value: search,
          prefix: "",
          suffix: `${rows.length} rows`,
          actionLabel: search ? "Clear" : "Find",
          showSearchIcon: true,
        },
      },
      {
        id: "toggle-group",
        analyticsId: "tx-type-toggle",
        props: {
          label: "",
          options: [
            { id: "all", label: "All" },
            { id: "expense", label: "Expenses" },
            { id: "earning", label: "Earnings" },
          ],
          selectionMode: "single",
          defaultSelected: [filterType],
        },
      },
      {
        id: "calendar",
        analyticsId: "tx-date-calendar",
        props: {
          title: `Window Activity · ${selectedMonth}`,
          defaultRange: {
            start: range.start || monthBounds.start,
            end: range.end || monthBounds.end,
          },
          activeDays: [...new Set(rows.map((r) => Number(r.date.slice(-2))).filter(Number.isFinite))].slice(0, 14),
        },
      },
      {
        id: "badge",
        analyticsId: "tx-status-badge",
        props: {
          label: `${kpis.frequentCategory} · ${kpis.frequentCount} entries`,
          tone: "neutral",
          dot: false,
        },
      },
      {
        id: "hover-card",
        analyticsId: "tx-merchant-hover",
        props: {
          triggerLabel: topTx ? `Inspect ${topTx.category}` : "Inspect latest merchant",
          headline: topTx ? topTx.description || topTx.category : "City Bank Checking",
          subtitle: topTx ? `${topTx.category} · ${topTx.date}` : "No entries matched",
          metric: topTx ? formatCurrency(topTx.amountMajor, topTx.currency) : formatCurrency(0, currency),
          detail: "Click any ledger row or receipt badge below to inspect details or attach receipts.",
        },
      },
      {
        id: "skeleton",
        analyticsId: "tx-loading-skeleton",
        props: {
          preset: "table",
          rows: 6,
        },
      },
      {
        id: "rows",
        analyticsId: "tx-ledger-rows",
        props: {
          rows: rows.slice(0, 5).map((r) => ({
            id: String(r.id),
            title: r.description || r.category,
            category: r.category,
            date: r.date,
            amount: r.amountMajor,
            type: r.type === "earning" ? ("income" as const) : ("expense" as const),
            account: r.currency,
          })),
        },
      },
    ];
  }, [rows, search, filterType, selectedMonth, range.start, range.end, monthBounds.start, monthBounds.end, kpis.frequentCategory, kpis.frequentCount, currency]);

  function toggleRowSelection(id: number) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }

  function toggleAllVisible() {
    if (selectedIds.length === rows.length && rows.length > 0) setSelectedIds([]);
    else setSelectedIds(rows.map((r) => r.id));
  }

  async function handleBulkDelete() {
    if (!user || selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      await Promise.all(selectedIds.map((id) => apiFetch(`/api/transactions/${id}`, { method: "DELETE" })));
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
    await mutate({ transactions: snapshot.filter((item) => item.id !== tx.id) }, false);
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
                await mutate({ transactions: snapshot.filter((item) => item.id !== tx.id) }, false);
                toast.error(undoErr instanceof Error ? undoErr.message : "Could not restore transaction");
              }
            })();
          },
        },
      });
      void mutate();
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
      void mutate();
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
        extracted?: { merchant: string; amount: number; currency: string; category: string; date: string };
      }>("/api/transactions/scan", {
        method: "POST",
        body: JSON.stringify({ imageBase64: base64, mimeType: file.type }),
      });

      if (!res.configured) setScanNotice(res.message || "AI receipt scanning is not configured.");
      else if (res.extracted) {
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
      void mutate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Attachment upload failed");
    }
  }

  async function handleExport(fmt: "csv" | "xlsx" | "pdf") {
    if (exportingFmt) return;
    setExportMenuOpen(false);
    setExportingFmt(fmt);
    try {
      await downloadExport({
        format: fmt,
        currency,
        fallbackName: `easyassets-summary-ledger.${fmt}`,
        successMessage: `Downloaded ${fmt.toUpperCase()} ledger`,
      });
    } finally {
      setExportingFmt(null);
    }
  }

  return {
    router,
    user,
    currency,
    rates,
    t,
    cardMotion,
    monthOptions,
    selectedMonth,
    setSelectedMonth,
    scope,
    setScope,
    filterType,
    setFilterType,
    selectedCategories,
    setSelectedCategories,
    catMenuOpen,
    setCatMenuOpen,
    search,
    setSearch,
    range,
    setRange,
    selectedIds,
    setSelectedIds,
    bulkCategory,
    setBulkCategory,
    bulkBusy,
    quickAddOpen,
    setQuickAddOpen,
    highlightedTxId,
    editTarget,
    setEditTarget,
    editType,
    setEditType,
    editAmount,
    setEditAmount,
    editCurrency,
    setEditCurrency,
    editCategory,
    setEditCategory,
    editDescription,
    setEditDescription,
    editDate,
    setEditDate,
    editSaving,
    scanOpen,
    setScanOpen,
    scanning,
    scanNotice,
    setScanNotice,
    exportMenuOpen,
    setExportMenuOpen,
    exportingFmt,
    setAttachingTxId,
    isLoading,
    error,
    mutate,
    rows,
    categoryTrendMap,
    kpis,
    periodStamp,
    descriptors,
    toggleRowSelection,
    toggleAllVisible,
    handleBulkDelete,
    handleBulkRecategorize,
    handleDeleteWithUndo,
    handleDuplicate,
    handleOpenEdit,
    handleSaveEdit,
    handleReceiptFile,
    handleAttachFile,
    handleExport,
  };
}
