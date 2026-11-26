"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { convertCurrencyAmount, formatCurrency } from "@/lib/currency";
import { getMonthBounds, getMonthDropdownOptions, toMonthKey } from "@/lib/dateUtils";
import { buildGuestPreviewSummary } from "@/lib/guest-preview";
import { INSTANT_TRANSITION, MOTION } from "@/lib/motion";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { QuickAddModal, type QuickAddInitialValues } from "@/components/layout/QuickAddModal";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { EmptyState } from "@/components/ui/EmptyState";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { PrivacyAmount } from "@/components/ui/PrivacyAmount";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/ui/StatCard";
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

export default function TransactionsPage() {
  const { user, currency, rates } = useApp();
  const reduced = useReducedMotion();
  const currentMonth = toMonthKey();
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [scope, setScope] = useState<"full_month" | "custom">("full_month");
  const [filterType, setFilterType] = useState<"all" | "expense" | "earning">("all");
  const [search, setSearch] = useState("");
  const [range, setRange] = useState({ start: "", end: "" });

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [modalInitialValues, setModalInitialValues] = useState<QuickAddInitialValues | null>(null);
  const [scanOpen, setScanOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanNotice, setScanNotice] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);

  const attachInputRef = useRef<HTMLInputElement>(null);
  const [attachingTxId, setAttachingTxId] = useState<number | null>(null);

  const monthOptions = useMemo(() => getMonthDropdownOptions(currentMonth, 14, 2), [currentMonth]);
  const monthBounds = getMonthBounds(selectedMonth);

  const queryKey = user
    ? scope === "full_month"
      ? `/api/transactions?startDate=${monthBounds.start}&endDate=${monthBounds.end}`
      : "/api/transactions"
    : null;

  const { data, isLoading, mutate } = useSWR<{ transactions: TxRow[] }>(queryKey);

  const baseTransactions: TxRow[] = useMemo(() => {
    if (user) return data?.transactions ?? [];
    const guest = buildGuestPreviewSummary(currency, selectedMonth);
    return guest.periodTransactions.map((t) => ({
      id: t.id,
      type: t.type,
      amountMajor: t.amount,
      currency: t.currency,
      category: t.category,
      description: t.description,
      date: t.date,
      attachments: [],
    }));
  }, [user, data, currency, selectedMonth]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return baseTransactions.filter((tx) => {
      if (filterType !== "all" && tx.type !== filterType) return false;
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
  }, [baseTransactions, filterType, scope, range, search]);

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
              mutate();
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
    setModalInitialValues({
      editId: tx.id,
      type: tx.type,
      amount: tx.amountMajor,
      currency: tx.currency,
      category: tx.category,
      description: tx.description,
      date: tx.date,
    });
    setQuickAddOpen(true);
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
        setModalInitialValues({
          type: "expense",
          amount: res.extracted.amount,
          currency: res.extracted.currency || currency,
          category: res.extracted.category || "Other",
          description: res.extracted.merchant || "Scanned Receipt",
          date: res.extracted.date,
        });
        setQuickAddOpen(true);
        toast.success("Receipt parsed into editable form — verify details and save.");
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
          eyebrow="Ledger"
          title="Transactions Ledger"
          subtitle="Field-encrypted inflows and outflows with receipt attachments, Smart Scan, and instant undo."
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
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setExportOpen(true)}
                leftIcon={<MaterialIcon name="download" size={20} />}
              >
                Export
              </Button>
              <Button
                size="sm"
                sheen
                onClick={() => {
                  setModalInitialValues(null);
                  setQuickAddOpen(true);
                }}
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

      {/* Asymmetric 12-Col Ledger Summary Bento */}
      <PageSection stage="kpi" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <StatCard
          featured
          className="lg:col-span-4"
          label="Net Ledger Flow"
          value={kpis.net}
          currency={currency}
          delta={`${rows.length} entries`}
          deltaTone={kpis.net >= 0 ? "emerald" : "rose"}
          hint={periodStamp}
          icon={<MaterialIcon name="balance" size={20} />}
          sparklineTone={kpis.net >= 0 ? "emerald" : "rose"}
        />
        <div className="lg:col-span-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <StatCard
            label="Earnings"
            value={kpis.earnings}
            currency={currency}
            delta="Inflows"
            deltaTone="emerald"
            icon={<MaterialIcon name="trending_up" size={20} />}
            sparklineTone="emerald"
          />
          <StatCard
            label="Expenses"
            value={kpis.expenses}
            currency={currency}
            delta="Outflows"
            deltaTone="rose"
            icon={<MaterialIcon name="payments" size={20} />}
            sparklineTone="rose"
          />
        </div>
        <div className="lg:col-span-3 flex flex-col justify-between gap-4 ea-surface rounded-[var(--ea-radius-lg)] p-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
              Largest &amp; Top Category
            </p>
            <p className="font-heading text-xl font-bold tabular-nums text-[var(--ea-ink)] mt-2">
              {formatCurrency(kpis.largestExpense, currency)}
            </p>
            <p className="text-xs text-[var(--ea-ink-muted)] mt-0.5">Single largest expense</p>
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-[var(--ea-divider)] text-xs">
            <span className="font-semibold text-[var(--ea-ink)]">{kpis.frequentCategory}</span>
            <Badge tone="neutral">{kpis.frequentCount} entries</Badge>
          </div>
        </div>
      </PageSection>

      {/* Filter Toolbar */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter month"
              value={selectedMonth}
              disabled={scope === "custom"}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="h-10 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-3 text-xs font-semibold text-[var(--ea-ink)] disabled:opacity-45 focus:outline-none focus:border-primary focus:shadow-[var(--ea-focus-ring)] cursor-pointer"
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
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="w-full sm:w-64">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                leftAdornment={<MaterialIcon name="search" size={20} />}
                placeholder="Search description or category..."
              />
            </div>
            <Link
              href="/bank-import"
              className="shrink-0 text-xs font-semibold text-[var(--ea-primary-text)] hover:underline px-2"
            >
              CSV Import
            </Link>
          </div>
        </div>

        {scope === "custom" ? <DateRangePicker value={range} onChange={setRange} /> : null}
      </Card>

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : rows.length === 0 ? (
        <EmptyState
          illustration="ledger"
          icon={<MaterialIcon name="receipt_long" size={20} />}
          title="No matching transactions"
          description="Log a new expense or earning, or clear your active filters."
          actionLabel="Quick Add"
          onAction={() => {
            setModalInitialValues(null);
            setQuickAddOpen(true);
          }}
        />
      ) : (
        <>
          <div className="hidden md:block">
            <Table
              rows={rows}
              getRowKey={(r) => r.id}
              footer={
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>Showing {rows.length} transactions</span>
                  <span>Active period: {periodStamp}</span>
                </div>
              }
              columns={[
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
                            <MaterialIcon name="visibility" size={20} className="!text-[14px] !w-3.5 !h-3.5" />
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
                            : "font-semibold text-[var(--ea-ink)] tabular-nums"
                        }
                      >
                        {tx.type === "earning" ? "+" : "-"}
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
                      <button
                        type="button"
                        aria-label="Edit transaction"
                        title="Edit"
                        onClick={() => handleOpenEdit(tx)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--ea-radius-sm)] text-[var(--ea-ink-muted)] hover:bg-[var(--ea-surface-hover)] hover:text-[var(--ea-primary-text)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer"
                      >
                        <MaterialIcon name="edit" size={20} />
                      </button>
                      <button
                        type="button"
                        aria-label="Duplicate transaction"
                        title="Duplicate"
                        onClick={() => handleDuplicate(tx)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--ea-radius-sm)] text-[var(--ea-ink-muted)] hover:bg-[var(--ea-surface-hover)] hover:text-[var(--ea-emerald-text)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer"
                      >
                        <MaterialIcon name="content_copy" size={20} />
                      </button>
                      <button
                        type="button"
                        aria-label="Attach receipt"
                        title="Attach Receipt"
                        onClick={() => {
                          if (!user) {
                            toast.error("Sign in to attach receipts");
                            return;
                          }
                          setAttachingTxId(tx.id);
                          attachInputRef.current?.click();
                        }}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--ea-radius-sm)] text-[var(--ea-ink-muted)] hover:bg-[var(--ea-surface-hover)] hover:text-[var(--ea-primary-text)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer"
                      >
                        <MaterialIcon name="attach_file" size={20} />
                      </button>
                      {tx.attachments && tx.attachments.length > 0 ? (
                        <Link
                          href={`/transactions/tx-${tx.id}/file/${tx.attachments[0].fileToken}`}
                          aria-label="View attachment"
                          title="View File"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--ea-radius-sm)] text-[var(--ea-primary-text)] hover:bg-primary/10 focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]"
                        >
                          <MaterialIcon name="visibility" size={20} />
                        </Link>
                      ) : null}
                      <button
                        type="button"
                        aria-label="Delete transaction"
                        title="Delete"
                        onClick={() => handleDeleteWithUndo(tx)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--ea-radius-sm)] text-[var(--ea-ink-muted)] hover:bg-accent-rose/10 hover:text-[var(--ea-rose-text)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer"
                      >
                        <MaterialIcon name="delete" size={20} />
                      </button>
                    </div>
                  ),
                },
              ]}
            />
          </div>

          {/* Mobile swipe-to-delete card stream */}
          <div className="space-y-2.5 md:hidden">
            <AnimatePresence initial={false}>
              {rows.map((tx) => (
                <motion.div
                  key={tx.id}
                  layout={!reduced}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0, transition: MOTION.springs.gentle }}
                  exit={
                    reduced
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
                    drag={reduced ? false : "x"}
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
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={
                          tx.type === "earning"
                            ? "text-sm font-bold text-[var(--ea-emerald-text)] tabular-nums"
                            : "text-sm font-bold text-[var(--ea-ink)] tabular-nums"
                        }
                      >
                        {tx.type === "earning" ? "+" : "-"}
                        <PrivacyAmount amount={tx.amountMajor} currency={tx.currency} />
                      </span>
                      <button
                        type="button"
                        aria-label="Edit transaction"
                        onClick={() => handleOpenEdit(tx)}
                        className="p-1.5 text-[var(--ea-ink-muted)] hover:text-[var(--ea-primary-text)] cursor-pointer"
                      >
                        <MaterialIcon name="edit" size={20} />
                      </button>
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
      )}

      <QuickAddModal
        open={quickAddOpen}
        onClose={() => {
          setQuickAddOpen(false);
          setModalInitialValues(null);
        }}
        initialValues={modalInitialValues}
        onCreated={() => mutate()}
      />

      <Modal
        open={scanOpen}
        onClose={() => setScanOpen(false)}
        title="Smart Receipt Scanner"
        description={`Upload or photograph a receipt to pre-fill an editable ${formatCurrency(0, currency).slice(0, 1)} ledger entry via Gemini Vision.`}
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

      <Modal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        title="Export Financial Ledger"
        description="Download audit-logged statements in CSV, Excel, or PDF."
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { fmt: "csv", label: "CSV Ledger", desc: "Spreadsheet & tax tools" },
            { fmt: "xlsx", label: "Excel (.xlsx)", desc: "Multi-tab workbook" },
            { fmt: "pdf", label: "PDF Statement", desc: "Formatted summary" },
          ].map((item) => (
            <a
              key={item.fmt}
              href={`/api/export?format=${item.fmt}`}
              onClick={() => setExportOpen(false)}
              className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-4 text-center hover:border-[var(--ea-border-interactive)] hover:bg-[var(--ea-surface-hover)] transition-colors"
            >
              <p className="font-heading text-sm font-semibold text-[var(--ea-ink)]">{item.label}</p>
              <p className="text-[11px] text-[var(--ea-ink-muted)] mt-0.5">{item.desc}</p>
            </a>
          ))}
        </div>
      </Modal>
    </PageIntro>
  );
}
