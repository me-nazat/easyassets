"use client";

import { motion } from "framer-motion";
import { useGoalsPage } from "@/hooks/useGoalsPage";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { BlockRenderer } from "@/components/blocks/BlockRenderer";
import { Sparkline } from "@/components/charts/Sparkline";
import { GoalBulletBar } from "@/components/charts/diagrams";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Money } from "@/components/ui/Money";
import { MicroBurst } from "@/components/ui/motion-primitives";
import { MotionList, MotionListItem } from "@/components/ui/MotionList";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { PeakCompletionBanner } from "@/components/ui/PeakSuccess";
import { Skeleton } from "@/components/ui/Skeleton";
import { SurfaceState } from "@/components/ui/SurfaceState";
import { PeakEnd } from "@/components/motion";

function GoalRing({ saved, target, enabled }: { saved: number; target: number; enabled: boolean }) {
  const pct = target > 0 ? Math.min(100, Math.max(0, Math.round((saved / target) * 100))) : 0;
  const r = 34;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - pct / 100);

  return (
    <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
      <svg className="h-20 w-20 -rotate-90" viewBox="0 0 84 84" aria-hidden="true">
        <circle cx="42" cy="42" r={r} fill="none" stroke="var(--ea-surface-2)" strokeWidth="8" />
        <motion.circle
          cx="42"
          cy="42"
          r={r}
          fill="none"
          stroke={pct >= 100 ? "var(--color-accent-emerald)" : "var(--color-primary)"}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={enabled ? { strokeDashoffset: c } : false}
          animate={{ strokeDashoffset: offset }}
          transition={enabled ? SPRINGS.gentle : INSTANT_TRANSITION}
        />
      </svg>
      <AnimatedCounter
        value={pct}
        suffix="%"
        className="absolute font-heading text-sm font-bold tabular-nums text-[var(--ea-ink)]"
      />
    </div>
  );
}

export default function GoalsPage() {
  const { enabled } = useMotionSafe();
  const vm = useGoalsPage();

  const [radialText, radialRings, primaryFraction, milestoneProgress, commitSlider, createBtn, fireLink] =
    vm.descriptors;

  return (
    <PageIntro>
      <div data-ttfb={vm.latency.dataTtfb} className="space-y-4">
        <PeakEnd
          phase={vm.peak.phase}
          title="Goal milestone updated"
          subtitle="Your savings reserve has been recorded."
          frequencyActionId="action:goal-contribute"
        />
        <PageSection stage="header">
          <PageHeader
            eyebrow="Wealth & Planning"
            title="Savings & Wealth Goals"
            subtitle="Fund targets and track completion synced to your monthly surplus."
            actions={
              <>
                <div className="w-48">
                  <Input
                    compact
                    value={vm.search}
                    leftAdornment={<MaterialIcon name="search" size={20} />}
                    onChange={(e) => vm.setSearch(e.target.value)}
                    placeholder="Search goals..."
                  />
                </div>
                <BlockRenderer
                  descriptor={createBtn}
                  runtimeProps={{
                    leftIcon: <MaterialIcon name="add" size={20} />,
                    onClick: () => vm.setOpen(true),
                  }}
                />
              </>
            }
          />
        </PageSection>

        {!vm.user ? (
          <GuestGuard actionLabel="Sign in to create and fund savings goals">
            <></>
          </GuestGuard>
        ) : null}

        <PageSection stage="kpi" className="space-y-4">
          <Card elevated className="flex flex-wrap items-center justify-between gap-4 border-primary/25">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-primary-text)]">
                  Overall Savings Rate
                </span>
                <Badge tone={vm.savingsRate >= 20 ? "emerald" : "amber"}>
                  {vm.savingsRate}% of Income
                </Badge>
              </div>
              <p className="font-heading text-2xl font-bold tabular-nums text-[var(--ea-ink)]">
                <AnimatedCounter value={vm.monthlySurplus} currency={vm.currency} />{" "}
                <span className="text-sm font-normal text-[var(--ea-ink-muted)]">
                  current month funding capacity
                </span>
              </p>
            </div>
            <div className="text-right text-xs text-[var(--ea-ink-secondary)] tabular-nums">
              <p>{vm.goals.length} active {vm.goals.length === 1 ? "goal" : "goals"}</p>
              <p>
                Total reserved:{" "}
                <strong className="text-[var(--ea-ink)]">
                  <AnimatedCounter value={vm.totalSaved} currency={vm.currency} />
                </strong>
              </p>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <BlockRenderer descriptor={radialText} />
            </div>
            <div className="lg:col-span-7">
              <BlockRenderer descriptor={radialRings} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-4">
              <BlockRenderer descriptor={primaryFraction} />
              <div className="ea-surface rounded-[var(--ea-radius-lg)] p-4">
                <BlockRenderer descriptor={milestoneProgress} />
              </div>
            </div>
            <div className="lg:col-span-6 space-y-4">
              <div className="ea-surface rounded-[var(--ea-radius-lg)] p-5">
                <BlockRenderer
                  descriptor={commitSlider}
                  runtimeProps={{
                    value: vm.monthlyCommitTarget,
                    onChange: (next: number) => vm.setMonthlyCommitTarget(next),
                  }}
                />
              </div>
              <BlockRenderer descriptor={fireLink} />
            </div>
          </div>
        </PageSection>

        <SurfaceState
          loading={vm.isLoading && !vm.data}
          error={vm.error}
          isEmpty={vm.goals.length === 0}
          onRetry={() => void vm.mutate()}
          skeleton={
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Skeleton className="h-36 w-full rounded-[var(--ea-radius-lg)]" />
              <Skeleton className="h-36 w-full rounded-[var(--ea-radius-lg)]" />
            </div>
          }
          emptyProps={{
            illustration: "goals",
            icon: <MaterialIcon name="flag" size={20} />,
            title: "No savings goals yet",
            description: "Set an emergency fund, travel reserve, or down-payment target.",
            actionLabel: "Create First Goal",
            onAction: () => vm.setOpen(true),
          }}
        >
          <MotionList className="grid grid-cols-1 gap-5 md:grid-cols-12" stagger={MOTION.stagger.cards} layout="position">
            {vm.goals.map((g, idx) => {
              const remaining = Math.max(0, g.targetAmount - g.savedAmount);
              const isPulsing = enabled && vm.pulsingGoalId === g.id;
              const paceSeries = vm.dash?.sparklines.netSavings ?? [];
              const paceLabels = vm.dash?.monthlyTrends.map((m) => m.month);
              const span = idx === 0 && vm.goals.length > 1 ? "md:col-span-7" : idx === 1 ? "md:col-span-5" : "md:col-span-6";
              return (
                <MotionListItem key={g.id} index={idx} stagger={MOTION.stagger.cards} layout="position" className={span}>
                  <motion.div
                    animate={isPulsing ? { scale: [1, 1.02, 1] } : { scale: 1 }}
                    transition={enabled ? SPRINGS.bouncy : INSTANT_TRANSITION}
                    className="h-full"
                  >
                    <Card tier={idx === 0 ? "hero" : "standard"} className={cn("space-y-4 h-full", isPulsing && "border-accent-emerald/50")}>
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-4 min-w-0">
                          <div
                            ref={(el) => vm.setGoalRingRef(g.id, el)}
                            className="relative shrink-0"
                          >
                            <MicroBurst triggerKey={vm.burstGoal.id === g.id ? vm.burstGoal.seq : 0} tone="emerald" radius={32} />
                            <GoalRing saved={g.savedAmount} target={g.targetAmount} enabled={enabled} />
                          </div>
                          <div className="min-w-0">
                            <h3 className="truncate font-heading text-base font-semibold text-[var(--ea-ink)]">{g.name}</h3>
                            <p className="text-xs text-[var(--ea-ink-secondary)] tabular-nums mt-0.5">
                              <Money value={g.savedAmount} currency={g.currency} /> / <Money value={g.targetAmount} currency={g.currency} />
                            </p>
                            <p className="text-[11px] text-[var(--ea-ink-muted)] mt-0.5">
                              {g.deadline ? `Deadline ${g.deadline}` : "Open deadline"} ·{" "}
                              {remaining === 0 ? "Funded" : <><Money value={remaining} currency={g.currency} /> left</>}
                            </p>
                          </div>
                        </div>
                        <IconButton
                          label="Delete goal"
                          loading={vm.deletingId === g.id}
                          onClick={() => void vm.handleDelete(g.id)}
                          className="h-8 w-8 text-[var(--ea-ink-muted)] hover:bg-accent-rose/10 hover:text-[var(--ea-rose-text)]"
                        >
                          <MaterialIcon name="delete" size={20} />
                        </IconButton>
                      </div>

                      <PeakCompletionBanner show={remaining === 0} title="Goal 100% funded" subtitle="Target milestone reached cleanly." />

                      <GoalBulletBar
                        name={g.name}
                        saved={g.savedAmount}
                        target={g.targetAmount}
                        currency={g.currency}
                        staggerDelay={Math.min(idx, MOTION.stagger.maxCellStagger) * MOTION.stagger.illustration}
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--ea-divider)]">
                        <div className="flex flex-wrap gap-2">
                          {[500, 1000, 5000].map((amt) => (
                            <Button
                              key={amt}
                              size="sm"
                              variant="secondary"
                              loading={vm.contributingKey === `${g.id}:${amt}`}
                              onClick={(e) => {
                                vm.setPulsingGoalId(g.id);
                                window.setTimeout(() => vm.setPulsingGoalId(null), MOTION.durationsMs.tintFade);
                                void vm.handleQuickContribute(g, amt, e.currentTarget);
                              }}
                            >
                              + <Money value={amt} currency={g.currency} />
                            </Button>
                          ))}
                        </div>
                        <Sparkline values={paceSeries} labels={paceLabels} tone="emerald" deltaTint showReferenceLine tooltip width={76} height={20} currency={g.currency} />
                      </div>
                    </Card>
                  </motion.div>
                </MotionListItem>
              );
            })}
          </MotionList>
        </SurfaceState>

        <Modal open={vm.open} onClose={() => vm.setOpen(false)} title="Create Savings Goal">
          <form onSubmit={vm.handleCreate} className="space-y-4">
            <Input label="Goal Name" required value={vm.name} onChange={(e) => vm.setName(e.target.value)} placeholder="Emergency Fund" />
            <Input label="Target Amount" type="number" min="1" required value={vm.targetAmount} onChange={(e) => vm.setTargetAmount(e.target.value)} />
            <Input label="Target Date" type="date" value={vm.deadline} onChange={(e) => vm.setDeadline(e.target.value)} />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => vm.setOpen(false)}>Cancel</Button>
              <Button type="submit" loading={vm.creating}>Create Goal</Button>
            </div>
          </form>
        </Modal>
      </div>
    </PageIntro>
  );
}
