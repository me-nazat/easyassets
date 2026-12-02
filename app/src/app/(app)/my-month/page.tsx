"use client";

import { AnimatePresence, motion } from "framer-motion";
import { TX_CATEGORIES, useMyMonthPage } from "@/hooks/useMyMonthPage";
import { formatCurrency } from "@/lib/currency";
import { deltaSemantics } from "@/lib/finance-math";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { BlockRenderer } from "@/components/blocks/BlockRenderer";
import { ActivityHeatmap } from "@/components/charts/ActivityHeatmap";
import { CashFlowBarComparison } from "@/components/charts/WealthCharts";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { QuickAddModal } from "@/components/layout/QuickAddModal";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { AppIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Money } from "@/components/ui/Money";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { Select } from "@/components/ui/Select";
import { RubberBandScroll } from "@/components/ui/motion-primitives";
import { RouteSkeleton } from "@/components/ui/Skeleton";
import { SurfaceState } from "@/components/ui/SurfaceState";

export default function MyMonthPage() {
  const { enabled } = useMotionSafe();
  const vm = useMyMonthPage();
  const [periodTabs, flowToggle, activityCal, catBar, envMeter, saveFraction, paceNote, syncSpinner] =
    vm.descriptors;

  const netSem = deltaSemantics("savings", vm.savingsRatio, "monthly inflows");

  return (
    <PageIntro>
      {!vm.user ? (
        <GuestGuard actionLabel="Sign in to create, edit, duplicate, and delete daily entries">
          <></>
        </GuestGuard>
      ) : null}

      <PageSection stage="header">
        <PageHeader
          eyebrow={`My Month · ${vm.activeMonthMeta.year}`}
          title={
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={vm.monthKey}
                initial={enabled ? { opacity: 0, x: vm.slideDir * 18 } : false}
                animate={{ opacity: 1, x: 0 }}
                exit={enabled ? { opacity: 0, x: vm.slideDir * -18 } : { opacity: 0 }}
                transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                className="inline-block font-display italic font-medium text-[length:calc(var(--text-title)*1.2)] tracking-tight"
              >
                {vm.activeMonthMeta.monthUpper}
              </motion.span>
            </AnimatePresence>
          }
          subtitle="Inspect daily cash flow and edit entries directly inside each calendar cell."
          actions={
            <>
              <div className="inline-flex items-center gap-1 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-1">
                <IconButton label={vm.t("myMonth.prevMonth")} onClick={() => vm.stepMonth(-1)} className="h-8 w-8 text-[var(--ea-ink-secondary)]">
                  <AppIcon name="chevron_left" size={20} />
                </IconButton>
                <select
                  value={vm.monthKey}
                  onChange={(e) => vm.setMonthKey(e.target.value)}
                  aria-label="Select month"
                  className="ea-focus-outline h-8 bg-transparent px-2 text-xs font-semibold text-[var(--ea-ink)] cursor-pointer rounded-[var(--ea-radius-sm)]"
                >
                  {vm.monthOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <IconButton label={vm.t("myMonth.nextMonth")} onClick={() => vm.stepMonth(1)} className="h-8 w-8 text-[var(--ea-ink-secondary)]">
                  <AppIcon name="chevron_right" size={20} />
                </IconButton>
              </div>
              <Button size="sm" sheen onClick={() => vm.setQuickAddOpen(true)} leftIcon={<AppIcon name="add" size={20} />}>
                Add Transaction
              </Button>
            </>
          }
        />
      </PageSection>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <BlockRenderer
            descriptor={periodTabs}
            runtimeProps={{
              value: vm.viewMode,
              onChange: (next: string) => vm.setViewMode(next as "calendar" | "ledger"),
            }}
          />
          <BlockRenderer
            descriptor={flowToggle}
            runtimeProps={{
              selected: vm.focusTypes,
              onChange: (next: string[]) => vm.setFocusTypes(next.length > 0 ? next : ["all"]),
            }}
          />
        </div>
        {vm.isValidating ? <BlockRenderer descriptor={syncSpinner} /> : null}
      </div>

      <SurfaceState loading={Boolean(vm.isDataPending)} error={vm.error} onRetry={() => void vm.mutate()} skeleton={<RouteSkeleton preset="calendar" />}>
        <>
          <PageSection stage="kpi">
            <Card tier="hero" className="grid grid-cols-1 gap-[var(--space-5)] lg:grid-cols-12 items-center">
              <div className="lg:col-span-5 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="ea-eyebrow text-[var(--ea-primary-text)]">Monthly Net Position</span>
                  <Badge tone={netSem.tone} title={netSem.title}>{vm.savingsRatio}% net retention</Badge>
                </div>
                <AnimatedCounter
                  value={vm.monthSummary.net}
                  currency={vm.currency}
                  className="font-heading text-[length:calc(var(--text-title)*1.12)] leading-[1.1] font-bold tracking-[-0.025em] tabular-nums text-[var(--ea-ink)] block"
                />
                <p className="text-xs text-[var(--ea-ink-muted)] tabular-nums">
                  {vm.effectiveTransactions.length} {vm.t("myMonth.entriesCount").toLowerCase()} · {vm.t("myMonth.dailyAvgSpend")}:{" "}
                  <span className="font-semibold text-[var(--ea-ink-secondary)]">
                    {formatCurrency(vm.dailyAvgSpend, vm.currency)}
                  </span>
                </p>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--ea-divider)] rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-sunken)]">
                <div className="p-4 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="ea-eyebrow text-[var(--ea-ink-muted)]">Income</span>
                    <AppIcon name="trending_up" size={16} className="text-[var(--ea-emerald-text)]" />
                  </div>
                  <AnimatedCounter value={vm.monthSummary.income} currency={vm.currency} className="font-heading text-lg font-bold tabular-nums text-[var(--ea-emerald-text)] block" />
                  <p className="text-[11px] text-[var(--ea-ink-muted)]">Period inflows</p>
                </div>

                <div className="p-4 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="ea-eyebrow text-[var(--ea-ink-muted)]">Expenses</span>
                    <AppIcon name="credit_card" size={16} className="text-[var(--ea-rose-text)]" />
                  </div>
                  <AnimatedCounter value={vm.monthSummary.expense} currency={vm.currency} className="font-heading text-lg font-bold tabular-nums text-[var(--ea-rose-text)] block" />
                  <p className="text-[11px] text-[var(--ea-ink-muted)]">Period outflows</p>
                </div>

                <div className="p-4 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="ea-eyebrow text-[var(--ea-ink-muted)]">Daily Pace</span>
                    <AppIcon name="calendar_month" size={16} className="text-[var(--ea-primary-text)]" />
                  </div>
                  <AnimatedCounter value={vm.dailyAvgSpend} currency={vm.currency} className="font-heading text-lg font-bold tabular-nums text-[var(--ea-ink)] block" />
                  <p className="text-[11px] text-[var(--ea-ink-muted)]">Avg outflow / day</p>
                </div>
              </div>
            </Card>
          </PageSection>

          <PageSection stage="chart" className="grid grid-cols-1 gap-5 xl:grid-cols-12 items-start">
            {vm.viewMode === "calendar" ? (
              <Card className="xl:col-span-7 xl:sticky xl:top-20 self-start overflow-x-auto">
                <div className="min-w-[540px] sm:min-w-0">
                  <div className="grid grid-cols-7 gap-2 text-center pb-3">
                    {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, wIdx) => (
                      <span key={d} className={cn("ea-eyebrow", wIdx >= 5 ? "text-[var(--ea-ink-secondary)]" : "text-[var(--ea-ink-muted)]")}>{d}</span>
                    ))}
                  </div>
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.div
                      key={vm.monthKey}
                      initial={enabled ? { opacity: 0, x: vm.slideDir * 16 } : false}
                      animate={{ opacity: 1, x: 0 }}
                      exit={enabled ? { opacity: 0, x: vm.slideDir * -16 } : { opacity: 0 }}
                      transition={enabled ? SPRINGS.gentle : INSTANT_TRANSITION}
                      className="grid grid-cols-7 gap-2"
                    >
                      {vm.leadingPrevCells.map((prevIso) => (
                        <div key={`prev-${prevIso}`} aria-hidden="true" data-calendar-adjacent="prev" className="min-h-[84px] rounded-[var(--radius-control)] border border-[var(--ea-border)]/50 bg-[var(--ea-surface-sunken)]/45 p-2 opacity-45 pointer-events-none select-none flex flex-col justify-between">
                          <span className="text-xs font-semibold tabular-nums text-[var(--ea-ink-muted)]">{Number(prevIso.slice(-2))}</span>
                        </div>
                      ))}
                      {vm.dayCells.map((isoDay, idx) => {
                        const list = vm.byDay.get(isoDay) ?? [];
                        const inc = list.filter((tx) => tx.type === "earning").reduce((s, tx) => s + tx.amountMajor, 0);
                        const exp = list.filter((tx) => tx.type === "expense").reduce((s, tx) => s + tx.amountMajor, 0);
                        const flowTotal = inc + exp;
                        const incSharePct = flowTotal > 0 ? Math.round((inc / flowTotal) * 100) : 0;
                        const dayNum = Number(isoDay.slice(-2));
                        const waveCol = (vm.leadingEmptyDays + idx) % 7;
                        const isWeekend = waveCol >= 5;
                        return (
                          <motion.button
                            key={isoDay}
                            type="button"
                            layoutId={enabled ? `day-cell-${isoDay}` : undefined}
                            whileHover={enabled ? { y: -2 } : undefined}
                            whileTap={enabled ? { scale: 0.98 } : undefined}
                            transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                            onClick={() => {
                              vm.setSelectedDay(isoDay);
                              vm.setEditingId(null);
                            }}
                            className={cn(
                              "ea-focus-outline min-h-[84px] rounded-[var(--radius-control)] border border-[var(--ea-border)] p-2 text-left flex flex-col justify-between cursor-pointer",
                              isWeekend ? "bg-[var(--ea-surface-sunken)]" : "bg-[var(--ea-surface-2)]/40",
                              "hover:bg-[var(--ea-surface-hover)] hover:border-[var(--ea-border-interactive)] transition-colors duration-[var(--duration-hover)]",
                              vm.selectedDay === isoDay && "border-[var(--ea-gold-border)] bg-[var(--ea-gold-soft)] shadow-[var(--shadow-soft)]"
                            )}
                          >
                            <div className="flex items-center justify-between w-full">
                              <span className={cn("text-xs font-bold tabular-nums", isWeekend ? "text-[var(--ea-ink-secondary)]" : "text-[var(--ea-ink)]")}>{dayNum}</span>
                              <div className="flex items-center gap-1">
                                {inc > 0 ? <span className="h-2 w-2 rounded-full bg-accent-emerald" /> : null}
                                {exp > 0 ? <span className="h-2 w-2 rounded-full bg-accent-rose" /> : null}
                              </div>
                            </div>
                            {list.length > 0 ? (
                              <div className="space-y-1 w-full">
                                {inc > 0 ? <p className="truncate text-[10px] font-semibold tabular-nums text-[var(--ea-emerald-text)]">+<Money value={inc} currency={vm.currency} compact /></p> : null}
                                {exp > 0 ? <p className="truncate text-[10px] font-semibold tabular-nums text-[var(--ea-rose-text)]">−<Money value={exp} currency={vm.currency} compact /></p> : null}
                                {flowTotal > 0 ? (
                                  <div className="h-[3px] w-full overflow-hidden rounded-full bg-[var(--ea-surface)] flex" aria-hidden="true">
                                    {incSharePct > 0 ? <span style={{ width: `${incSharePct}%` }} className="h-full bg-accent-emerald" /> : null}
                                    {100 - incSharePct > 0 ? <span style={{ width: `${100 - incSharePct}%` }} className="h-full bg-accent-rose" /> : null}
                                  </div>
                                ) : null}
                              </div>
                            ) : (
                              <span className="text-[10px] text-[var(--ea-ink-muted)]">—</span>
                            )}
                          </motion.button>
                        );
                      })}
                      {vm.trailingNextCells.map((nextIso) => (
                        <div key={`next-${nextIso}`} aria-hidden="true" data-calendar-adjacent="next" className="min-h-[84px] rounded-[var(--radius-control)] border border-[var(--ea-border)]/50 bg-[var(--ea-surface-sunken)]/45 p-2 opacity-45 pointer-events-none select-none flex flex-col justify-between">
                          <span className="text-xs font-semibold tabular-nums text-[var(--ea-ink-muted)]">{Number(nextIso.slice(-2))}</span>
                        </div>
                      ))}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </Card>
            ) : (
              <div className="xl:col-span-7 space-y-4">
                <BlockRenderer descriptor={catBar} />
                <BlockRenderer descriptor={envMeter} />
                <BlockRenderer descriptor={saveFraction} />
                <BlockRenderer descriptor={paceNote} />
              </div>
            )}

            <div className="xl:col-span-5 space-y-5">
              <BlockRenderer descriptor={activityCal} />
              <Card>
                <CardHeader title="Daily Cash Flow" subtitle={`Inflows vs outflows for ${vm.activeMonthMeta.label}`} />
                <div className="mt-4">
                  <CashFlowBarComparison data={vm.dailyCashFlowBars} currency={vm.currency} />
                </div>
              </Card>
              <Card>
                <CardHeader title="Calendar View Heatmap" subtitle="Toggle Earnings vs Expenses with normalized intensity" />
                <div className="mt-4">
                  <ActivityHeatmap
                    dailySeries={vm.dailySeries}
                    currency={vm.currency}
                    mode="month"
                    monthKey={vm.monthKey}
                    defaultSeries="expense"
                    rippleOriginDate={vm.selectedDay}
                    onSelectDate={(d) => {
                      vm.setSelectedDay(d);
                      vm.setEditingId(null);
                    }}
                  />
                </div>
              </Card>
            </div>
          </PageSection>
        </>
      </SurfaceState>

      {/* Expanding Day Drawer */}
      <AnimatePresence>
        {vm.selectedDay ? (
          <div className="fixed inset-0 z-50 flex items-center justify-end sm:p-4" role="dialog" aria-modal="true" aria-label={`Day Detail ${vm.selectedDay}`}>
            <motion.div
              initial={enabled ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={enabled ? { duration: MOTION.durations.backdrop, ease: MOTION.easings.standard } : INSTANT_TRANSITION}
              onClick={() => {
                vm.setSelectedDay(null);
                vm.setEditingId(null);
              }}
              className="fixed inset-0 bg-[var(--ea-scrim)]"
            />
            <motion.div
              layoutId={enabled ? `day-cell-${vm.selectedDay}` : undefined}
              transition={enabled ? SPRINGS.gentle : INSTANT_TRANSITION}
              className="relative z-10 h-full max-h-[92dvh] w-full max-w-xl rounded-t-[var(--ea-radius-lg)] sm:rounded-[var(--ea-radius-lg)] ea-surface-elevated p-5 sm:p-6 flex flex-col gap-5 overflow-hidden"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[var(--ea-divider)] pb-4">
                <div>
                  <span className="ea-type-caption font-semibold text-[var(--ea-primary-text)]">Day Detail</span>
                  <h2 className="font-heading text-xl font-semibold text-[var(--ea-ink)] tabular-nums">{vm.selectedDay}</h2>
                </div>
                <IconButton label="Close day detail" tooltipSide="bottom" onClick={() => { vm.setSelectedDay(null); vm.setEditingId(null); }} className="h-9 w-9 shrink-0">
                  <AppIcon name="close" size={20} />
                </IconButton>
              </div>

              <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-4 space-y-3">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <Select
                    label="Type"
                    value={vm.newType}
                    onChange={(e) => {
                      const next = e.target.value as "expense" | "earning";
                      vm.setNewType(next);
                      vm.setNewCategory(next === "earning" ? "Salary" : "Food");
                    }}
                    options={[{ value: "expense", label: "Expense" }, { value: "earning", label: "Earning" }]}
                  />
                  <Select label="Category" value={vm.newCategory} onChange={(e) => vm.setNewCategory(e.target.value)} options={TX_CATEGORIES.map((c) => ({ value: c, label: c }))} />
                  <Input label="Amount" type="number" step="0.01" value={vm.newAmt} onChange={(e) => vm.setNewAmt(e.target.value)} placeholder="0.00" />
                  <Input label="Note" value={vm.newDesc} onChange={(e) => vm.setNewDesc(e.target.value)} placeholder="Merchant / Memo" />
                </div>
                <div className="flex justify-end">
                  <Button size="sm" loading={vm.addingDay} onClick={vm.handleAddForDay} leftIcon={<AppIcon name="add" size={20} />}>
                    Save Entry
                  </Button>
                </div>
              </div>

              <RubberBandScroll className="flex-1 divide-y divide-[var(--ea-divider)] overflow-y-auto pr-1">
                {vm.dayList.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[var(--ea-ink-muted)]">No entries logged on {vm.selectedDay}.</div>
                ) : (
                  vm.dayList.map((tx) =>
                    vm.editingId === tx.id ? (
                      <div key={tx.id} className="py-3 space-y-2.5">
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          <Select label="Type" value={vm.editType} onChange={(e) => vm.setEditType(e.target.value as "expense" | "earning")} options={[{ value: "expense", label: "Expense" }, { value: "earning", label: "Earning" }]} />
                          <Select label="Category" value={vm.editCategory} onChange={(e) => vm.setEditCategory(e.target.value)} options={TX_CATEGORIES.map((c) => ({ value: c, label: c }))} />
                          <Input label="Amount" type="number" step="0.01" value={vm.editAmt} onChange={(e) => vm.setEditAmt(e.target.value)} />
                          <Input label="Date" type="date" value={vm.editDate} onChange={(e) => vm.setEditDate(e.target.value)} />
                          <Input label="Description" value={vm.editDesc} onChange={(e) => vm.setEditDesc(e.target.value)} />
                        </div>
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="ghost" onClick={() => vm.setEditingId(null)}>Cancel</Button>
                          <Button size="sm" loading={vm.savingEditId === tx.id} onClick={() => vm.handleSaveEdit(tx.id)}>Update</Button>
                        </div>
                      </div>
                    ) : (
                      <div key={tx.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[var(--ea-ink)]">{tx.description || tx.category}</p>
                          <p className="text-xs text-[var(--ea-ink-muted)] mt-0.5 tabular-nums">{tx.category} · {tx.date}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className={cn("font-semibold tabular-nums mr-1.5", tx.type === "earning" ? "text-[var(--ea-emerald-text)]" : "text-[var(--ea-rose-text)]")}>
                            {tx.type === "earning" ? "+" : "−"}
                            <Money value={tx.amountMajor} currency={tx.currency} />
                          </span>
                          <IconButton label="Edit transaction" onClick={() => vm.beginEdit(tx)} className="h-8 w-8"><AppIcon name="edit" size={20} /></IconButton>
                          <IconButton label="Duplicate transaction" loading={vm.busyTxId === tx.id} onClick={() => vm.handleDuplicate(tx)} className="h-8 w-8"><AppIcon name="content_copy" size={20} /></IconButton>
                          <IconButton label="Delete transaction" loading={vm.busyTxId === tx.id} onClick={() => vm.handleDelete(tx.id)} className="h-8 w-8"><AppIcon name="delete" size={20} /></IconButton>
                        </div>
                      </div>
                    )
                  )
                )}
              </RubberBandScroll>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      <QuickAddModal open={vm.quickAddOpen} onClose={() => vm.setQuickAddOpen(false)} onCreated={() => vm.mutate()} />
    </PageIntro>
  );
}
