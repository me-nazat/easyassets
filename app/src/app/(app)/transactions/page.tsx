"use client";

import { lazy, Suspense, useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { TX_CATEGORIES, useTransactionsPage } from "@/hooks/useTransactionsPage";
import { convertCurrencyAmount, formatCurrency, SUPPORTED_CURRENCIES } from "@/lib/currency";
import { computePercentDelta, deltaSemantics } from "@/lib/finance-math";
import { INSTANT_TRANSITION, MOTION, popoverOriginVariants, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { BlockRenderer } from "@/components/blocks/BlockRenderer";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { RubberBandScroll } from "@/components/ui/motion-primitives";

const QuickAddModal = lazy(() =>
  import("@/components/layout/QuickAddModal").then((m) => ({ default: m.QuickAddModal }))
);
const BottomSheet = lazy(() =>
  import("@/components/ui/BottomSheet").then((m) => ({ default: m.BottomSheet }))
);
const Modal = lazy(() =>
  import("@/components/ui/Modal").then((m) => ({ default: m.Modal }))
);
const Sparkline = dynamic(
  () => import("@/components/charts/Sparkline").then((m) => m.Sparkline),
  { ssr: false, loading: () => <span aria-hidden="true" className="inline-block h-[20px] w-[68px]" /> }
);
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { PrivacyAmount } from "@/components/ui/PrivacyAmount";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Select } from "@/components/ui/Select";
import { StatCard } from "@/components/ui/StatCard";
import { SurfaceState } from "@/components/ui/SurfaceState";
import type { Table as TableComponent } from "@/components/ui/Table";

const Table = dynamic(
  () => import("@/components/ui/Table").then((m) => m.Table),
  {
    ssr: false,
    loading: () => (
      <div aria-hidden="true" className="ea-skeleton h-64 w-full rounded-[var(--ea-radius-lg)]" />
    ),
  }
) as typeof TableComponent;

export default function TransactionsPage() {
  const { enabled } = useMotionSafe();
  const attachInputRef = useRef<HTMLInputElement>(null);
  const vm = useTransactionsPage();
  const [searchInputBlock, typeToggleBlock, calendarBlock, badgeBlock, merchantHoverBlock, skeletonBlock] =
    vm.descriptors;

  const netFlowPct = computePercentDelta(vm.kpis.earnings, vm.kpis.expenses);
  const netSem = deltaSemantics(
    "savings",
    vm.kpis.expenses === 0 && vm.kpis.earnings === 0 ? 0 : netFlowPct,
    "expenses"
  );

  return (
    <PageIntro>
      <input
        ref={attachInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,application/pdf"
        className="hidden"
        onChange={(e) => {
          void vm.handleAttachFile(e.target.files?.[0]);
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
                  vm.setScanNotice(null);
                  vm.setScanOpen(true);
                }}
                leftIcon={<MaterialIcon name="photo_camera" size={20} />}
              >
                Smart Scan
              </Button>

              <div className="relative">
                <Button
                  variant="secondary"
                  size="sm"
                  loading={Boolean(vm.exportingFmt)}
                  onClick={() => vm.setExportMenuOpen((o) => !o)}
                  rightIcon={
                    <motion.span
                      animate={{ rotate: vm.exportMenuOpen ? 180 : 0 }}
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
                <AnimatePresence mode="popLayout">
                  {vm.exportMenuOpen ? (
                    <motion.div
                      variants={enabled ? popoverOriginVariants : undefined}
                      initial={enabled ? "hidden" : false}
                      animate={enabled ? "visible" : { opacity: 1, scale: 1 }}
                      exit={enabled ? "exit" : undefined}
                      style={{ transformOrigin: "top right" }}
                      className="absolute right-0 mt-2 w-52 rounded-[var(--ea-radius-md)] ea-surface-elevated p-2 space-y-1 z-30"
                    >
                      {(
                        [
                          { fmt: "csv", label: "CSV Ledger", desc: "Raw tabular rows" },
                          { fmt: "xlsx", label: "Excel (.xlsx)", desc: "Formatted workbook" },
                          { fmt: "pdf", label: "PDF Statement", desc: "Audit-ready report" },
                        ] as const
                      ).map((item) => (
                        <button
                          key={item.fmt}
                          type="button"
                          onClick={() => void vm.handleExport(item.fmt)}
                          className="ea-focus-outline block w-full text-left rounded-[var(--radius-control)] px-3 py-2 text-xs hover:bg-[var(--ea-surface-hover)] transition-colors cursor-pointer"
                        >
                          <p className="font-semibold text-[var(--ea-ink)]">{item.label}</p>
                          <p className="text-[11px] text-[var(--ea-ink-muted)]">{item.desc}</p>
                        </button>
                      ))}
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>

              <Button size="sm" sheen onClick={() => vm.setQuickAddOpen(true)} leftIcon={<MaterialIcon name="add" size={20} />}>
                Quick Add
              </Button>
            </>
          }
        />
      </PageSection>

      {!vm.user ? (
        <GuestGuard actionLabel="Sign in to create, edit, duplicate, attach receipts, and export transactions">
          <></>
        </GuestGuard>
      ) : null}

      <PageSection stage="kpi" className="grid grid-cols-1 gap-[var(--space-4)] sm:grid-cols-2 lg:grid-cols-12">
        <StatCard
          tier="hero"
          className="lg:col-span-4"
          label="Net Flow"
          value={vm.kpis.net}
          currency={vm.currency}
          delta={`${vm.rows.length} entries`}
          deltaTone={vm.rows.length === 0 ? "neutral" : netSem.tone}
          deltaArrow={vm.kpis.net > 0 ? "trending_up" : vm.kpis.net < 0 ? "trending_down" : "arrow_forward"}
          deltaTitle={netSem.title}
          iconTone={netSem.tone === "rose" ? "rose" : netSem.tone === "amber" ? "amber" : "primary"}
          icon={<MaterialIcon name="savings" size={20} />}
        />
        <StatCard className="lg:col-span-2" label="Earnings" value={vm.kpis.earnings} currency={vm.currency} delta="Inflows" deltaTone="neutral" iconTone="emerald" icon={<MaterialIcon name="trending_up" size={20} />} />
        <StatCard className="lg:col-span-2" label="Expenses" value={vm.kpis.expenses} currency={vm.currency} delta="Outflows" deltaTone="neutral" iconTone="rose" icon={<MaterialIcon name="credit_card" size={20} />} />
        <StatCard className="lg:col-span-2" label="Largest Outflow" value={vm.kpis.largestExpense} currency={vm.currency} delta={vm.periodStamp.split(" ")[0]} deltaTone="neutral" iconTone="amber" />
        <div className="lg:col-span-2 ea-surface-sunken rounded-[var(--radius-card)] p-[var(--space-5)] flex flex-col justify-between gap-2">
          <span className="ea-eyebrow text-[var(--ea-ink-muted)]">Top Category</span>
          <p className="font-heading text-[length:var(--text-heading)] font-semibold text-[var(--ea-ink)] truncate">
            {vm.kpis.frequentCategory}
          </p>
          <BlockRenderer descriptor={badgeBlock} />
        </div>
      </PageSection>

      <div
        style={{ top: "calc(var(--app-header-h, 64px) + 4px)" }}
        className="sticky z-20 ea-glass rounded-[var(--ea-radius-lg)] p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter month"
              value={vm.selectedMonth}
              disabled={vm.scope === "custom"}
              onChange={(e) => vm.setSelectedMonth(e.target.value)}
              className="h-9 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-3 text-xs font-semibold text-[var(--ea-ink)] disabled:opacity-45 cursor-pointer"
            >
              {vm.monthOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>

            <SegmentedControl
              layoutId="tx-scope"
              value={vm.scope}
              onChange={vm.setScope}
              options={[{ value: "full_month", label: "Full Month" }, { value: "custom", label: "Custom" }]}
            />

            <BlockRenderer
              descriptor={typeToggleBlock}
              runtimeProps={{
                selected: [vm.filterType],
                onChange: (next: string[]) => vm.setFilterType((next[0] as "all" | "expense" | "earning") ?? "all"),
              }}
            />

            <div className="relative">
              <button
                type="button"
                onClick={() => vm.setCatMenuOpen((o) => !o)}
                className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-3 text-xs font-semibold text-[var(--ea-ink)] hover:border-[var(--ea-border-interactive)] cursor-pointer"
              >
                <MaterialIcon name="filter_list" size={20} />
                <span>Categories {vm.selectedCategories.length ? `(${vm.selectedCategories.length})` : "(All)"}</span>
              </button>
              <AnimatePresence mode="popLayout">
                {vm.catMenuOpen ? (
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
                      <button type="button" onClick={() => vm.setSelectedCategories([])} className="text-[var(--ea-primary-text)] hover:underline cursor-pointer">
                        Clear
                      </button>
                    </div>
                    <RubberBandScroll className="max-h-56 overflow-y-auto">
                      <div className="flex flex-wrap gap-1.5">
                        {TX_CATEGORIES.map((cat) => {
                          const active = vm.selectedCategories.includes(cat);
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() =>
                                vm.setSelectedCategories((prev) =>
                                  prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
                                )
                              }
                              className={cn(
                                "ea-focus-outline rounded-[var(--radius-pill)] px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors",
                                active ? "bg-[var(--ea-gold)] text-[var(--ea-accent-ink)]" : "border border-[var(--ea-border)] bg-[var(--ea-surface)] text-[var(--ea-ink-secondary)]"
                              )}
                            >
                              {cat}
                            </button>
                          );
                        })}
                      </div>
                    </RubberBandScroll>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            <BlockRenderer descriptor={merchantHoverBlock} />
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="w-full sm:w-96">
              <BlockRenderer
                descriptor={searchInputBlock}
                runtimeProps={{
                  value: vm.search,
                  onChange: vm.setSearch,
                  onAction: () => {
                    if (vm.search) vm.setSearch("");
                  },
                }}
              />
            </div>
            <Link href="/bank-import" className="shrink-0 text-xs font-semibold text-[var(--ea-primary-text)] hover:underline px-1">
              CSV Import
            </Link>
          </div>
        </div>

        {vm.scope === "custom" ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <DateRangePicker value={vm.range} onChange={vm.setRange} />
            <BlockRenderer descriptor={calendarBlock} runtimeProps={{ onChange: vm.setRange }} />
          </div>
        ) : null}
      </div>

      <SurfaceState
        loading={vm.isLoading}
        error={vm.error}
        onRetry={() => void vm.mutate()}
        skeleton={<BlockRenderer descriptor={skeletonBlock} />}
        isEmpty={vm.rows.length === 0}
        emptyProps={{
          illustration: "transactions",
          title: vm.t("transactions.emptyTitle"),
          description: vm.t("transactions.emptySubtitle"),
          actionLabel: "Quick Add Entry",
          onAction: () => vm.setQuickAddOpen(true),
        }}
      >
        <>
          <div className="hidden md:block">
            <Table
              rows={vm.rows}
              getRowKey={(r) => r.id}
              isRowSelected={(r) => vm.selectedIds.includes(r.id)}
              highlightedRowKey={vm.highlightedTxId}
              footer={
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={vm.toggleAllVisible} className="text-xs font-semibold text-[var(--ea-primary-text)] hover:underline cursor-pointer">
                      {vm.selectedIds.length === vm.rows.length ? "Deselect all" : "Select all"}
                    </button>
                    <span>Showing {vm.rows.length} transactions</span>
                  </div>
                  <span>Active period: {vm.periodStamp}</span>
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
                      checked={vm.selectedIds.includes(tx.id)}
                      onChange={() => vm.toggleRowSelection(tx.id)}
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
                        <p className="truncate font-semibold text-[var(--ea-ink)]">{tx.description || tx.category}</p>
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
                    const series = vm.categoryTrendMap.get(tx.category);
                    if (!series) return null;
                    return <Sparkline values={series.values} labels={series.labels} tone={tx.type === "earning" ? "emerald" : "rose"} deltaTint tooltip width={68} height={20} currency={vm.currency} />;
                  },
                },
                {
                  key: "date",
                  header: "Date",
                  sortValue: (tx) => tx.date,
                  render: (tx) => <span className="text-xs text-[var(--ea-ink-muted)] tabular-nums">{tx.date}</span>,
                },
                {
                  key: "amount",
                  header: "Amount",
                  align: "right",
                  sortValue: (tx) => convertCurrencyAmount(tx.amountMajor, tx.currency, vm.currency, vm.rates) * (tx.type === "earning" ? 1 : -1),
                  render: (tx) => (
                    <div className="text-right">
                      <span className={tx.type === "earning" ? "font-semibold text-[var(--ea-emerald-text)] tabular-nums" : "font-semibold text-[var(--ea-rose-text)] tabular-nums"}>
                        {tx.type === "earning" ? "+" : "−"}
                        <PrivacyAmount amount={tx.amountMajor} currency={tx.currency || vm.currency} />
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
                      <IconButton label="Edit" aria-label="Edit transaction" onClick={() => vm.handleOpenEdit(tx)} className="h-8 w-8"><MaterialIcon name="edit" size={20} /></IconButton>
                      <IconButton label="Duplicate" aria-label="Duplicate transaction" onClick={() => vm.handleDuplicate(tx)} className="h-8 w-8"><MaterialIcon name="content_copy" size={20} /></IconButton>
                      <IconButton label="Attach Receipt" aria-label="Attach receipt" onClick={() => { vm.setAttachingTxId(tx.id); attachInputRef.current?.click(); }} className="h-8 w-8"><MaterialIcon name="attach_file" size={20} /></IconButton>
                      {tx.attachments && tx.attachments.length > 0 ? (
                        <IconButton label="View File" aria-label="View attachment" onClick={() => vm.router.push(`/transactions/tx-${tx.id}/file/${tx.attachments![0].fileToken}`)} className="h-8 w-8 text-[var(--ea-primary-text)]"><MaterialIcon name="visibility" size={20} /></IconButton>
                      ) : null}
                      <IconButton label="Delete" aria-label="Delete transaction" onClick={() => vm.handleDeleteWithUndo(tx)} className="h-8 w-8 hover:bg-accent-rose/10 hover:text-[var(--ea-rose-text)]"><MaterialIcon name="delete" size={20} /></IconButton>
                    </div>
                  ),
                },
              ]}
            />
          </div>

          {/* Mobile Stacked Card Stream */}
          <div className="space-y-2.5 md:hidden">
            <AnimatePresence initial={false}>
              {vm.rows.map((tx) => (
                <motion.div
                  key={tx.id}
                  layout={enabled}
                  initial={enabled ? { opacity: 0, y: 10 } : false}
                  animate={{ opacity: 1, y: 0, transition: enabled ? SPRINGS.gentle : INSTANT_TRANSITION }}
                  exit={!enabled ? { opacity: 0, transition: INSTANT_TRANSITION } : { opacity: 0, scaleY: 0.85, transition: { duration: MOTION.durations.exitStandard, ease: MOTION.easings.standard } }}
                  className="relative overflow-hidden rounded-[var(--ea-radius-md)] bg-accent-rose/15 origin-top"
                >
                  <motion.div
                    drag={enabled ? "x" : false}
                    dragConstraints={{ left: -120, right: 0 }}
                    dragElastic={0.1}
                    transition={MOTION.springs.snappy}
                    onDragEnd={(_, info) => {
                      if (info.offset.x < -85 || info.velocity.x < -500) void vm.handleDeleteWithUndo(tx);
                    }}
                    className="ea-surface rounded-[var(--ea-radius-md)] p-4 flex items-center justify-between gap-3 relative z-10"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <CategoryIcon category={tx.category} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--ea-ink)]">{tx.description || tx.category}</p>
                        <p className="text-xs text-[var(--ea-ink-muted)]">{tx.category} · {tx.date}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className={tx.type === "earning" ? "text-sm font-bold text-[var(--ea-emerald-text)] tabular-nums" : "text-sm font-bold text-[var(--ea-rose-text)] tabular-nums"}>
                        {tx.type === "earning" ? "+" : "−"}
                        <PrivacyAmount amount={tx.amountMajor} currency={tx.currency} />
                      </span>
                      <IconButton label="Edit" aria-label="Edit transaction" onClick={() => vm.handleOpenEdit(tx)} className="h-11 w-11"><MaterialIcon name="edit" size={20} /></IconButton>
                    </div>
                  </motion.div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </>
      </SurfaceState>

      <AnimatePresence>
        {vm.selectedIds.length > 0 ? (
          <motion.div
            initial={enabled ? { y: 40, opacity: 0 } : false}
            animate={{ y: 0, opacity: 1 }}
            exit={enabled ? { y: 40, opacity: 0 } : { opacity: 0 }}
            transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
            className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-40 ea-surface-elevated rounded-[var(--ea-radius-lg)] px-4 py-3 flex flex-wrap items-center gap-3 shadow-[var(--ea-elev-4)] max-w-[95vw]"
          >
            <span className="text-xs font-semibold text-[var(--ea-ink)] tabular-nums">
              {vm.selectedIds.length} {vm.t("transactions.bulkSelected")}
            </span>
            <select aria-label="Bulk recategorize target" value={vm.bulkCategory} onChange={(e) => vm.setBulkCategory(e.target.value)} className="h-9 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-2.5 text-xs font-medium text-[var(--ea-ink)]">
              {TX_CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
            </select>
            <Button size="sm" variant="secondary" loading={vm.bulkBusy} onClick={() => void vm.handleBulkRecategorize()}>{vm.t("transactions.bulkRecategorize")}</Button>
            <Button size="sm" variant="danger" loading={vm.bulkBusy} onClick={() => void vm.handleBulkDelete()}>{vm.t("transactions.bulkDelete")}</Button>
            <Button size="sm" variant="ghost" onClick={() => vm.setSelectedIds([])}>{vm.t("transactions.bulkClear")}</Button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <Suspense fallback={null}>
        {vm.quickAddOpen ? (
          <QuickAddModal open={vm.quickAddOpen} onClose={() => vm.setQuickAddOpen(false)} onCreated={() => vm.mutate()} />
        ) : null}

        {vm.editTarget ? (
          <BottomSheet open={Boolean(vm.editTarget)} onClose={() => vm.setEditTarget(null)} title="Edit Ledger Entry" subtitle={vm.editTarget ? `${vm.editTarget.category} · ${vm.editTarget.date}` : undefined}>
            <form onSubmit={vm.handleSaveEdit} className="space-y-4">
              <SegmentedControl layoutId="tx-edit-type" value={vm.editType} onChange={vm.setEditType} options={[{ value: "expense", label: "Expense" }, { value: "earning", label: "Earning" }, { value: "transfer", label: "Transfer" }]} />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input label="Amount" type="number" step="0.01" min="0.01" required value={vm.editAmount} onChange={(e) => vm.setEditAmount(e.target.value)} />
                <Select label="Currency" value={vm.editCurrency} onChange={(e) => vm.setEditCurrency(e.target.value)} options={SUPPORTED_CURRENCIES.map((c) => ({ value: c, label: c }))} />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Select label="Category" value={vm.editCategory} onChange={(e) => vm.setEditCategory(e.target.value)} options={TX_CATEGORIES.map((c) => ({ value: c, label: c }))} />
                <Input label="Date" type="date" required value={vm.editDate} onChange={(e) => vm.setEditDate(e.target.value)} />
              </div>
              <Input label="Description" value={vm.editDescription} onChange={(e) => vm.setEditDescription(e.target.value)} />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="ghost" onClick={() => vm.setEditTarget(null)}>Cancel</Button>
                <Button type="submit" loading={vm.editSaving} sheen>Save Changes</Button>
              </div>
            </form>
          </BottomSheet>
        ) : null}

        {vm.scanOpen ? (
          <Modal open={vm.scanOpen} onClose={() => vm.setScanOpen(false)} title="Smart Receipt Scanner" description={`Upload or photograph a receipt to extract an editable ${formatCurrency(0, vm.currency).slice(0, 1)} entry via Gemini Vision.`}>
            <div className="space-y-4">
              <input type="file" accept="image/png,image/jpeg,image/webp" capture="environment" disabled={vm.scanning} onChange={(e) => void vm.handleReceiptFile(e.target.files?.[0])} className="block w-full text-sm text-[var(--ea-ink-secondary)] file:mr-4 file:rounded-[var(--radius-control)] file:border-0 file:bg-[var(--ea-gold)] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-[var(--ea-accent-ink)] cursor-pointer" />
              {vm.scanning ? <p className="text-xs text-[var(--ea-primary-text)] font-medium">Extracting merchant, total, currency, and date with Gemini Vision...</p> : null}
              {vm.scanNotice ? <p className="rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] p-3 text-xs text-[var(--ea-ink-secondary)]">{vm.scanNotice}</p> : null}
            </div>
          </Modal>
        ) : null}
      </Suspense>
    </PageIntro>
  );
}
