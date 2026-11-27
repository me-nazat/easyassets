"use client";

import { useMemo, useState, type FormEvent } from "react";
import useSWR from "swr";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { simulateDebtPayoff } from "@/lib/finance-math";
import { fireMilestoneConfetti } from "@/lib/motion";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { DebtPayoffTimelineDiagram } from "@/components/charts/diagrams";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Money } from "@/components/ui/Money";
import { MotionList, MotionListItem } from "@/components/ui/MotionList";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/ui/StatCard";
import { SurfaceErrorState } from "@/components/ui/SurfaceState";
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
  }

  async function handleDelete(id: number) {
    await apiFetch(`/api/debts?id=${id}`, { method: "DELETE" });
    mutate();
  }

  async function handlePayoffDebt(d: DebtItem, triggerEl?: HTMLElement | null) {
    await apiFetch(`/api/debts?id=${d.id}`, { method: "DELETE" });
    fireMilestoneConfetti(triggerEl);
    toast.success(`Paid off "${d.name}" — balance cleared`);
    mutate();
  }

  const totalDebt = debts.reduce((s, d) => s + d.balance, 0);

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
        eyebrow="Wealth & Planning"
        title="Debt Payoff Planner"
        subtitle="Compare Avalanche (highest APR) vs Snowball (smallest balance) payoff schedules."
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
        <StatCard
          className="lg:col-span-3"
          label="Payoff Horizon"
          value={plan.months}
          suffix=" mos"
          delta={strategy}
          deltaTone="primary"
        />
        <StatCard
          className="lg:col-span-3"
          label="Estimated Interest"
          value={plan.totalInterest}
          currency={currency}
          deltaTone="amber"
        />
      </PageSection>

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

      {isLoading && !data ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Skeleton className="h-36 w-full rounded-[var(--ea-radius-lg)]" />
          <Skeleton className="h-36 w-full rounded-[var(--ea-radius-lg)]" />
        </div>
      ) : error ? (
        <SurfaceErrorState
          message={error instanceof Error ? error.message : "Could not load debt accounts"}
          onRetry={() => void mutate()}
        />
      ) : debts.length === 0 ? (
        <EmptyState
          illustration="debts"
          icon={<MaterialIcon name="calculate" size={20} />}
          title="No active debt accounts"
          description="Add credit cards or loans to model your debt-free date."
          actionLabel="Add Debt Account"
          onAction={() => setOpen(true)}
        />
      ) : (
        <MotionList className="grid grid-cols-1 gap-5 md:grid-cols-2" stagger={0.05} layout="position">
          {debts.map((d, idx) => {
            const paidOff = Math.max(0, (d.initialBalance || d.balance) - d.balance);
            const totalStart = Math.max(1, d.initialBalance || d.balance);
            return (
              <MotionListItem key={d.id} index={idx} stagger={0.05} layout="position">
                <Card className="space-y-3 h-full">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-heading text-base font-semibold text-[var(--ea-ink)]">{d.name}</h3>
                      <Badge tone="amber" className="mt-1">
                        {d.aprPct}% APR · {d.debtType.replace("_", " ")}
                      </Badge>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(d.id)}
                      aria-label="Delete"
                      className="flex h-8 w-8 items-center justify-center rounded-[var(--ea-radius-sm)] text-[var(--ea-ink-muted)] hover:bg-accent-rose/10 hover:text-[var(--ea-rose-text)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer"
                    >
                      <MaterialIcon name="delete" size={20} />
                    </button>
                  </div>
                  <p className="font-heading text-2xl font-bold tabular-nums">
                    <AnimatedCounter value={d.balance} currency={d.currency} />
                  </p>
                  <ProgressBar
                    value={paidOff}
                    max={totalStart}
                    tone="emerald"
                    showLabel
                    staggerDelay={Math.min(idx, 12) * 0.05}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--ea-divider)]">
                    <p className="text-xs text-[var(--ea-ink-muted)] tabular-nums">
                      Min payment: <Money value={d.minimumPayment} currency={d.currency} />/mo
                    </p>
                    <Button
                      size="sm"
                      variant="secondary"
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
      )}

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
            <Button type="submit">Save Debt</Button>
          </div>
        </form>
      </Modal>
    </PageIntro>
  );
}
