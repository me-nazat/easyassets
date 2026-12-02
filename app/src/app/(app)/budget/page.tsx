"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useBudgetPage } from "@/hooks/useBudgetPage";
import { getCategoryColorVar } from "@/lib/design-tokens";
import { deltaSemantics } from "@/lib/finance-math";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { BlockRenderer } from "@/components/blocks/BlockRenderer";
import { BudgetBulletBar, BudgetWaterfallDiagram } from "@/components/charts/diagrams";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Money } from "@/components/ui/Money";
import { MotionList, MotionListItem } from "@/components/ui/MotionList";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { Select } from "@/components/ui/Select";
import { RouteSkeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/ui/StatCard";
import { SurfaceErrorState } from "@/components/ui/SurfaceState";
import { Toggle } from "@/components/ui/Toggle";
import { PeakEnd } from "@/components/motion";

export default function BudgetPage() {
  const { enabled } = useMotionSafe();
  const vm = useBudgetPage();

  if (vm.loadingUser || (vm.user && vm.isLoading && !vm.data && !vm.error)) {
    return <RouteSkeleton preset="kpis-charts" />;
  }

  const [capSlider, policyRadio, topMeter, totalProgress, spendBar, alertSwitch, saveButton] = vm.descriptors;
  const gaugeRadius = 42;
  const gaugeCirc = 2 * Math.PI * gaugeRadius;
  const gaugeOffset = gaugeCirc * (1 - vm.health / 100);
  const overPct =
    vm.totalLimit > 0 ? Math.round(((vm.totalSpent - vm.totalLimit) / vm.totalLimit) * 1000) / 10 : 0;
  const budgetSem = deltaSemantics("expense", overPct, "monthly cap");

  return (
    <PageIntro>
      <div data-ttfb={vm.latency.dataTtfb} className="space-y-4">
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {`${vm.budgets.length} budget guardrails visible for ${vm.monthKey}.`}
        </div>
        <PeakEnd
          phase={vm.peak.phase}
          title="Budget guardrail locked"
          subtitle="Spend tracking is live against your monthly limit."
          frequencyActionId="action:budget-save"
        />
        <PageSection stage="header">
          <PageHeader
            eyebrow="Spending Controls"
            title="Budgets & Guardrails"
            subtitle="Monitor category spending limits, rollover balances, and projected burn."
            actions={
              <>
                <div className="w-48">
                  <Input
                    compact
                    value={vm.search}
                    clearable
                    onClear={() => vm.setSearch("")}
                    onChange={(e) => vm.setSearch(e.target.value)}
                    leftAdornment={<AppIcon name="search" size={20} />}
                    placeholder="Filter category..."
                  />
                </div>
                <BlockRenderer
                  descriptor={saveButton}
                  runtimeProps={{
                    leftIcon: <AppIcon name="add" size={20} />,
                    onClick: () => vm.setOpen(true),
                  }}
                />
              </>
            }
          />
        </PageSection>

        {!vm.user ? (
          <GuestGuard actionLabel="Sign in to create and track monthly category budgets">
            <></>
          </GuestGuard>
        ) : null}

        {vm.error ? (
          <SurfaceErrorState
            message={vm.error instanceof Error ? vm.error.message : "Failed to load budget guardrails"}
            onRetry={() => void vm.mutate()}
          />
        ) : (
          <>
            <PageSection stage="kpi" className="grid grid-cols-1 gap-[var(--space-4)] lg:grid-cols-12">
              <Card tier="hero" className="lg:col-span-7 flex flex-wrap items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                  <div className="relative h-24 w-24 shrink-0 flex items-center justify-center">
                    <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                      <circle cx="50" cy="50" r={gaugeRadius} fill="none" stroke="var(--ea-surface)" strokeWidth="9" />
                      <motion.circle
                        cx="50"
                        cy="50"
                        r={gaugeRadius}
                        fill="none"
                        stroke={vm.health >= 75 ? "var(--color-accent-emerald)" : vm.health >= 50 ? "var(--color-accent-amber)" : "var(--color-accent-rose)"}
                        strokeWidth="9"
                        strokeLinecap="round"
                        strokeDasharray={gaugeCirc}
                        initial={enabled ? { strokeDashoffset: gaugeCirc } : false}
                        animate={{ strokeDashoffset: gaugeOffset }}
                        transition={enabled ? SPRINGS.gentle : INSTANT_TRANSITION}
                      />
                    </svg>
                    <div className="absolute text-center">
                      <AnimatedCounter value={vm.health} className="font-heading text-xl font-bold tabular-nums text-[var(--ea-ink)]" />
                      <span className="block ea-eyebrow text-[var(--ea-ink-muted)]">Health</span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <h2 className="font-heading text-[length:var(--text-heading)] font-semibold text-[var(--ea-ink)]">
                        Budget Health Score
                      </h2>
                      <Badge tone={vm.health >= 75 ? "emerald" : vm.health >= 50 ? "amber" : "rose"}>{vm.monthKey}</Badge>
                    </div>
                    <p className="text-[length:var(--text-small)] text-[var(--ea-ink-secondary)] tabular-nums">
                      Spent <AnimatedCounter value={vm.totalSpent} currency={vm.currency} /> of{" "}
                      <AnimatedCounter value={vm.totalLimit} currency={vm.currency} /> total cap · {vm.daysRemaining} days remaining
                    </p>
                  </div>
                </div>
              </Card>

              <StatCard
                className="lg:col-span-5"
                label="Remaining Budget Room"
                value={Math.max(0, vm.totalLimit - vm.totalSpent)}
                currency={vm.currency}
                delta={`${vm.allBudgets.length} active guardrails`}
                deltaTone={budgetSem.tone}
                deltaArrow={budgetSem.arrow}
                deltaTitle={budgetSem.title}
                iconTone={budgetSem.tone === "rose" ? "rose" : budgetSem.tone === "amber" ? "amber" : "emerald"}
                hint={`${vm.daysRemaining} days left in cycle`}
                icon={<AppIcon name="pie_chart" size={20} />}
                sparklineTone={budgetSem.tone === "rose" ? "rose" : budgetSem.tone === "amber" ? "amber" : "emerald"}
              />
            </PageSection>

            <PageSection stage="chart" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <Card>
                  <CardHeader
                    title="Cash-Flow Budget Waterfall"
                    subtitle="Period inflows stepping down across category spend guardrails into remaining savings"
                    action={<Badge tone={vm.totalSpent > vm.totalLimit ? "rose" : "emerald"}>{vm.monthKey}</Badge>}
                  />
                  <div className="mt-4">
                    <BudgetWaterfallDiagram
                      monthlyIncome={vm.dashData?.monthlyIncome ?? 0}
                      budgets={vm.allBudgets}
                      currency={vm.currency}
                      loading={Boolean(vm.user && vm.isLoading && !vm.data)}
                      error={vm.error instanceof Error ? vm.error.message : undefined}
                      onRetry={() => void vm.mutate()}
                    />
                  </div>
                </Card>
              </div>
              <div className="lg:col-span-5 space-y-4">
                <BlockRenderer descriptor={spendBar} />
                <div className="ea-surface rounded-[var(--ea-radius-lg)] p-4">
                  <BlockRenderer descriptor={totalProgress} />
                </div>
              </div>
            </PageSection>

            <PageSection stage="section" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-5 space-y-4">
                <div className="ea-surface rounded-[var(--ea-radius-lg)] p-5 space-y-4">
                  <BlockRenderer
                    descriptor={capSlider}
                    runtimeProps={{
                      value: vm.capTarget,
                      onChange: (next: number) => {
                        vm.setCapTarget(next);
                        vm.setLimit(String(next));
                      },
                    }}
                  />
                  <BlockRenderer
                    descriptor={alertSwitch}
                    runtimeProps={{
                      checked: vm.alertsEnabled,
                      onChange: vm.setAlertsEnabled,
                    }}
                  />
                </div>
              </div>
              <div className="lg:col-span-7 space-y-4">
                <BlockRenderer
                  descriptor={policyRadio}
                  runtimeProps={{
                    value: vm.policyMode,
                    onChange: (next: string) => {
                      vm.setPolicyMode(next);
                      vm.setRollover(next === "carry");
                    },
                  }}
                />
                <BlockRenderer descriptor={topMeter} />
              </div>
            </PageSection>

            {vm.budgets.length === 0 ? (
              <EmptyState
                illustration="budgets"
                icon={<AppIcon name="pie_chart" size={20} />}
                title="No category budgets configured"
                description="Set spending limits per category with optional unused-balance rollover."
                actionLabel="Create First Budget"
                onAction={() => vm.setOpen(true)}
              />
            ) : (
              <MotionList className="grid grid-cols-1 gap-5 md:grid-cols-12" stagger={MOTION.stagger.cards} layout="position">
                <AnimatePresence initial={false}>
                  {vm.budgets.map((b, idx) => {
                    const pct = b.limit > 0 ? Math.round((b.spent / b.limit) * 100) : 0;
                    const isOver = pct >= 100;
                    const isPulsingRose = pct >= 90 && pct < 100;
                    const isAmber = pct >= 75 && pct < 90;
                    const projectedBurn = Math.round((b.spent / vm.todayDay) * vm.bounds.daysInMonth);
                    const isFlashing = vm.highlightedId === b.id;

                    return (
                      <MotionListItem
                        key={b.id}
                        index={idx}
                        stagger={MOTION.stagger.cards}
                        layout="position"
                        className={idx === 0 && vm.budgets.length % 2 === 1 ? "md:col-span-12" : "md:col-span-6"}
                      >
                        <Card className="space-y-3 relative h-full overflow-hidden">
                          {enabled && isFlashing ? (
                            <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] border border-primary/85 ea-row-flash-bar" />
                          ) : null}
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: getCategoryColorVar(b.category) }} aria-hidden="true" />
                                <h3 className="font-heading text-base font-semibold text-[var(--ea-ink)]">{b.category}</h3>
                                <Badge tone={isOver || isPulsingRose ? "rose" : isAmber ? "amber" : "emerald"}>
                                  {isOver ? "Over Budget" : `${pct}%`}
                                </Badge>
                              </div>
                              <p className="text-xs text-[var(--ea-ink-muted)] mt-0.5">
                                {b.periodType} {b.rolloverEnabled ? "· Rollover ON" : "· Rollover OFF"}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="secondary"
                                loading={vm.togglingRolloverId === b.id}
                                onClick={() => void vm.handleToggleRollover(b)}
                                className="h-7 px-2.5 text-[11px]"
                              >
                                {b.rolloverEnabled ? "Rollover ON" : "Enable Rollover"}
                              </Button>
                              <IconButton
                                label="Delete budget"
                                loading={vm.deletingId === b.id}
                                onClick={() => void vm.handleDelete(b.id)}
                                className="h-8 w-8 text-[var(--ea-ink-muted)] hover:bg-accent-rose/10 hover:text-[var(--ea-rose-text)]"
                              >
                                <AppIcon name="delete" size={20} />
                              </IconButton>
                            </div>
                          </div>

                          <div className="py-1">
                            <BudgetBulletBar
                              category={b.category}
                              spent={b.spent}
                              limit={b.limit}
                              projected={projectedBurn}
                              daysRemaining={vm.daysRemaining}
                              currency={b.currency}
                              staggerDelay={Math.min(idx, MOTION.stagger.maxRowStagger) * MOTION.stagger.cards}
                              pulseNearLimit={vm.alertsEnabled}
                            />
                          </div>

                          <div className="flex justify-between text-xs text-[var(--ea-ink-secondary)] tabular-nums">
                            <span>Spent: <Money value={b.spent} currency={b.currency} /></span>
                            <span>Limit: <Money value={b.limit} currency={b.currency} /></span>
                          </div>
                        </Card>
                      </MotionListItem>
                    );
                  })}
                </AnimatePresence>
              </MotionList>
            )}
          </>
        )}

        <Modal open={vm.open} onClose={() => vm.setOpen(false)} title="Configure Category Budget">
          <form onSubmit={vm.handleCreate} className="space-y-4">
            <Select
              label="Category"
              value={vm.category}
              onChange={(e) => vm.setCategory(e.target.value)}
              options={["Food", "Transport", "Housing", "Utilities", "Shopping", "Health", "Entertainment", "Education", "Travel", "Other"].map((c) => ({ value: c, label: c }))}
            />
            <Input label="Spending Limit" type="number" min="1" required value={vm.limit} onChange={(e) => vm.setLimit(e.target.value)} placeholder="15000" />
            <Select
              label="Period"
              value={vm.periodType}
              onChange={(e) => vm.setPeriodType(e.target.value as "monthly" | "weekly" | "biweekly" | "custom")}
              options={[
                { value: "monthly", label: "Monthly" },
                { value: "weekly", label: "Weekly" },
                { value: "biweekly", label: "Bi-weekly" },
                { value: "custom", label: "Custom Date Range" },
              ]}
            />
            {vm.periodType === "custom" ? <DateRangePicker value={vm.customRange} onChange={vm.setCustomRange} /> : null}
            <Toggle checked={vm.rollover} onChange={vm.setRollover} label="Roll over unused budget to next month" />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => vm.setOpen(false)}>Cancel</Button>
              <Button type="submit" loading={vm.savingBudget}>Save Budget</Button>
            </div>
          </form>
        </Modal>
      </div>
    </PageIntro>
  );
}
