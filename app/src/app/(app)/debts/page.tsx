"use client";

import { useMemo, useState, type FormEvent } from "react";
import useSWR from "swr";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { simulateDebtPayoff } from "@/lib/finance-math";
import { fireMilestoneConfetti, MOTION } from "@/lib/motion";
import { FollowThrough, MotionRouteReveal, RubberBand } from "@/components/motion";
import { cn } from "@/lib/utils";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { DebtPayoffTimelineDiagram } from "@/components/charts/diagrams";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Money } from "@/components/ui/Money";
import { MotionList, MotionListItem } from "@/components/ui/MotionList";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { PeakCompletionBanner } from "@/components/ui/PeakSuccess";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/ui/StatCard";
import { SurfaceState } from "@/components/ui/SurfaceState";
import { toast } from "@/components/ui/Toast";

interface DebtItem {
  id: number;
  name: string;
  debtType: string;
  balance: number;
  initialBalance: number;
  aprPct: number;
  minimumPayment: number;
  currency: string;
}

export default function DebtsPage() {
  const { user, currency } = useApp();
  const [strategy, setStrategy] = useState<"avalanche" | "snowball">("avalanche");
  const [extraMonthly, setExtraMonthly] = useState(5000);
  const [creating, setCreating] = useState(false);
  const [paidOffBanner, setPaidOffBanner] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [payingOffId, setPayingOffId] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [debtType, setDebtType] = useState<"credit_card" | "personal_loan" | "student_loan" | "bnpl" | "mortgage" | "other">("credit_card");
  const [balance, setBalance] = useState("");
  const [aprPct, setAprPct] = useState("18");
  const [minimumPayment, setMinimumPayment] = useState("2500");

  const { data, isLoading, error, mutate } = useSWR<{ debts: DebtItem[] }>(user ? "/api/debts" : null);
  const debts = useMemo(() => data?.debts ?? [], [data]);

  const plan = useMemo(
    () =>
      simulateDebtPayoff(
        debts.map((d) => ({
          name: d.name,
          balance: d.balance,
          aprPct: d.aprPct,
          minPayment: d.minimumPayment,
        })),
        extraMonthly,
        strategy
      ),
    [debts, extraMonthly, strategy]
  );

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    try {
      await apiFetch("/api/debts", {
        method: "POST",
        body: JSON.stringify({
          name,
          debtType,
          balance: Number(balance),
          currency,
          aprPct: Number(aprPct),
          minimumPayment: Number(minimumPayment),
        }),
      });
      toast.success("Debt account added");
      setName("");
      setBalance("");
      setOpen(false);
      mutate();
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(id: number) {
    if (deletingId !== null || payingOffId !== null) return;
    setDeletingId(id);
    const prev = data?.debts ?? [];
    await mutate({ debts: prev.filter((item) => item.id !== id) }, false);
    try {
      await apiFetch(`/api/debts?id=${id}`, { method: "DELETE" });
      mutate();
    } catch (err) {
      await mutate({ debts: prev }, false);
      toast.error(err instanceof Error ? err.message : "Could not delete debt account");
    } finally {
      setDeletingId(null);
    }
  }

  async function handlePayoffDebt(d: DebtItem, triggerEl?: HTMLElement | null) {
    if (payingOffId !== null || deletingId !== null) return;
    setPayingOffId(d.id);
    const prev = data?.debts ?? [];
    await mutate({ debts: prev.filter((item) => item.id !== d.id) }, false);
    try {
      await apiFetch(`/api/debts?id=${d.id}`, { method: "DELETE" });
      fireMilestoneConfetti(triggerEl);
      setPaidOffBanner(d.name);
      toast.success(`Paid off "${d.name}" — balance cleared`);
      mutate();
    } catch (err) {
      await mutate({ debts: prev }, false);
      toast.error(err instanceof Error ? err.message : "Payoff update failed — restored");
    } finally {
      setPayingOffId(null);
    }
  }

  const totalDebt = debts.reduce((s, d) => s + d.balance, 0);
  const priorityDebtId = useMemo(() => {
    const active = debts.filter((d) => d.balance > 0);
    if (active.length === 0) return null;
    const sorted = [...active].sort((a, b) =>
      strategy === "avalanche" ? b.aprPct - a.aprPct : a.balance - b.balance
    );
    return sorted[0]?.id ?? null;
  }, [debts, strategy]);

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Wealth & Planning"
          title="Debt Payoff Planner"
          subtitle="Compare Avalanche and Snowball payoff timelines across loans."
          actions={
            <>
              <SegmentedControl
                layoutId="debt-strategy"
                value={strategy}
                onChange={setStrategy}
                options={[
                  { value: "avalanche", label: "Avalanche" },
                  { value: "snowball", label: "Snowball" },
                ]}
              />
              <Button
                size="sm"
                sheen
                onClick={() => setOpen(true)}
                leftIcon={<MaterialIcon name="add" size={20} />}
              >
                Add Debt
              </Button>
            </>
          }
        />
      </PageSection>

      {!user ? (
        <GuestGuard actionLabel="Sign in to track loans and payoff timelines">
          <></>
        </GuestGuard>
      ) : null}

      <MotionRouteReveal principle="staggering">
        <PageSection stage="kpi" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <StatCard
            featured
            className="lg:col-span-6"
            label="Total Debt Balance"
            value={totalDebt}
            currency={currency}
            deltaTone="rose"
            icon={<MaterialIcon name="calculate" size={20} />}
          />
          <FollowThrough delayMs={70} className="lg:col-span-3">
            <StatCard
              label="Payoff Horizon"
              value={plan.months}
              suffix=" mos"
              delta={strategy}
              deltaTone="primary"
            />
          </FollowThrough>
          <FollowThrough delayMs={110} className="lg:col-span-3">
            <StatCard
              label="Estimated Interest"
              value={plan.totalInterest}
              currency={currency}
              deltaTone="amber"
            />
          </FollowThrough>
        </PageSection>
      </MotionRouteReveal>

      <RubberBand axis="x" maxStretch={18}>
        <Card>
          <CardHeader title="Extra Monthly Acceleration" subtitle="Simulate additional principal payments each month" />
          <div className="mt-3 flex items-center gap-4">
            <input
              type="range"
              min={0}
              max={50000}
              step={500}
              value={extraMonthly}
              onChange={(e) => setExtraMonthly(Number(e.target.value))}
              className="flex-1 accent-primary cursor-pointer"
            />
            <span className="font-semibold tabular-nums text-sm">
              <Money value={extraMonthly} currency={currency} />/mo
            </span>
          </div>
        </Card>
      </RubberBand>

      <PageSection stage="chart">
        <Card>
          <CardHeader
            title="Debt Payoff Horizon & Milestones"
            subtitle="Stacked balances per debt with Avalanche vs Snowball comparison and zero-debt markers"
            action={<Badge tone="primary">{strategy}</Badge>}
          />
          <div className="mt-4">
            <DebtPayoffTimelineDiagram
              debts={debts}
              extraMonthly={extraMonthly}
              strategy={strategy}
              currency={currency}
              loading={Boolean(user && isLoading && !data)}
              error={error instanceof Error ? error.message : undefined}
              onRetry={() => void mutate()}
            />
          </div>
        </Card>
      </PageSection>

      <PeakCompletionBanner
        show={Boolean(paidOffBanner)}
        title={`Paid off ${paidOffBanner ?? ""}`}
        subtitle="Account balance cleared cleanly from your debt ledger."
      />

      <SurfaceState
        loading={isLoading && !data}
        error={error}
        isEmpty={debts.length === 0}
        onRetry={() => void mutate()}
        skeleton={
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Skeleton className="h-36 w-full rounded-[var(--ea-radius-lg)]" />
            <Skeleton className="h-36 w-full rounded-[var(--ea-radius-lg)]" />
          </div>
        }
        emptyProps={{
          illustration: "debts",
          icon: <MaterialIcon name="calculate" size={20} />,
          title: "No active debt accounts",
          description: "Add credit cards or loans to model your debt-free date.",
          actionLabel: "Add Debt Account",
          onAction: () => setOpen(true),
        }}
      >
        <MotionList className="grid grid-cols-1 gap-5 md:grid-cols-12" stagger={MOTION.stagger.cards} layout="position">
          {debts.map((d, idx) => {
            const paidOff = Math.max(0, (d.initialBalance || d.balance) - d.balance);
            const totalStart = Math.max(1, d.initialBalance || d.balance);
            const isPriority = d.id === priorityDebtId;
            const span = idx === 0 && debts.length > 1 ? "md:col-span-7" : idx === 1 ? "md:col-span-5" : "md:col-span-6";
            return (
              <MotionListItem key={d.id} index={idx} stagger={MOTION.stagger.cards} layout="position" className={span}>
                <Card
                  tier={idx === 0 ? "hero" : "standard"}
                  className={cn(
                    "space-y-3 h-full",
                    isPriority && "border-primary/45 ring-1 ring-primary/15"
                  )}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-heading text-base font-semibold text-[var(--ea-ink)]">{d.name}</h3>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        {isPriority ? (
                          <Badge tone="primary">
                            #1 {strategy === "avalanche" ? "Highest APR" : "Smallest Balance"} Target
                          </Badge>
                        ) : null}
                        <Badge tone="amber">
                          {d.aprPct}% APR · {d.debtType.replace("_", " ")}
                        </Badge>
                      </div>
                    </div>
                    <IconButton
                      label="Delete"
                      loading={deletingId === d.id}
                      onClick={() => void handleDelete(d.id)}
                      className="h-8 w-8 text-[var(--ea-ink-muted)] hover:bg-accent-rose/10 hover:text-[var(--ea-rose-text)]"
                    >
                      <MaterialIcon name="delete" size={20} />
                    </IconButton>
                  </div>
                  <p className="font-heading text-2xl font-bold tabular-nums">
                    <AnimatedCounter value={d.balance} currency={d.currency} />
                  </p>
                  <ProgressBar
                    value={paidOff}
                    max={totalStart}
                    tone="emerald"
                    showLabel
                    staggerDelay={Math.min(idx, MOTION.stagger.maxRowStagger) * MOTION.stagger.cards}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--ea-divider)]">
                    <p className="text-xs text-[var(--ea-ink-muted)] tabular-nums">
                      Min payment: <Money value={d.minimumPayment} currency={d.currency} />/mo
                    </p>
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={payingOffId === d.id}
                      onClick={(e) => void handlePayoffDebt(d, e.currentTarget)}
                      leftIcon={<MaterialIcon name="check_circle" size={20} />}
                    >
                      Mark Paid Off
                    </Button>
                  </div>
                </Card>
              </MotionListItem>
            );
          })}
        </MotionList>
      </SurfaceState>

      <Modal open={open} onClose={() => setOpen(false)} title="Add Debt Account">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Name" required value={name} onChange={(e) => setName(e.target.value)} />
          <Select
            label="Type"
            value={debtType}
            onChange={(e) => setDebtType(e.target.value as typeof debtType)}
            options={[
              { value: "credit_card", label: "Credit Card" },
              { value: "personal_loan", label: "Personal Loan" },
              { value: "student_loan", label: "Student Loan" },
              { value: "bnpl", label: "BNPL" },
              { value: "mortgage", label: "Mortgage" },
              { value: "other", label: "Other" },
            ]}
          />
          <Input label="Balance" type="number" required value={balance} onChange={(e) => setBalance(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="APR (%)" type="number" step="0.1" value={aprPct} onChange={(e) => setAprPct(e.target.value)} />
            <Input label="Min Payment" type="number" value={minimumPayment} onChange={(e) => setMinimumPayment(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={creating}>Save Debt</Button>
          </div>
        </form>
      </Modal>
    </PageIntro>
  );
}
