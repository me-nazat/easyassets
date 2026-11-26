"use client";

import { useMemo, useState, type FormEvent } from "react";
import useSWR from "swr";
import { CalculatorIcon, PlusIcon, TrashIcon } from "@heroicons/react/24/outline";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { formatCurrency } from "@/lib/currency";
import { simulateDebtPayoff } from "@/lib/finance-math";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Select } from "@/components/ui/Select";
import { StatCard } from "@/components/ui/StatCard";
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

  const { data, mutate } = useSWR<{ debts: DebtItem[] }>(user ? "/api/debts" : null);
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

  const totalDebt = debts.reduce((s, d) => s + d.balance, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ea-ink)]">
            Debt Payoff Planner
          </h1>
          <p className="text-sm text-[var(--ea-ink-secondary)]">
            Compare Avalanche (highest APR) vs Snowball (smallest balance) payoff schedules.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <SegmentedControl
            layoutId="debt-strategy"
            value={strategy}
            onChange={setStrategy}
            options={[
              { value: "avalanche", label: "Avalanche" },
              { value: "snowball", label: "Snowball" },
            ]}
          />
          <Button size="sm" onClick={() => setOpen(true)} leftIcon={<PlusIcon className="h-4 w-4" />}>
            Add Debt
          </Button>
        </div>
      </div>

      {!user ? (
        <GuestGuard actionLabel="Sign in to track loans and payoff timelines">
          <></>
        </GuestGuard>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Balance" value={totalDebt} currency={currency} deltaTone="rose" />
        <StatCard label="Payoff Horizon" value={plan.months} suffix=" mos" />
        <StatCard label="Estimated Interest" value={plan.totalInterest} currency={currency} deltaTone="amber" />
      </div>

      <Card>
        <CardHeader title="Extra Monthly Acceleration" />
        <div className="mt-3 flex items-center gap-4">
          <input
            type="range"
            min={0}
            max={50000}
            step={500}
            value={extraMonthly}
            onChange={(e) => setExtraMonthly(Number(e.target.value))}
            className="flex-1 accent-primary"
          />
          <span className="font-semibold tabular-nums text-sm">
            {formatCurrency(extraMonthly, currency)}/mo
          </span>
        </div>
      </Card>

      {debts.length === 0 ? (
        <EmptyState
          icon={<CalculatorIcon className="h-6 w-6" />}
          title="No active debt accounts"
          description="Add credit cards or loans to model your debt-free date."
          actionLabel="Add Debt Account"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {debts.map((d) => (
            <Card key={d.id} className="space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-heading text-base font-bold text-[var(--ea-ink)]">{d.name}</h3>
                  <Badge tone="amber" className="mt-1">
                    {d.aprPct}% APR · {d.debtType.replace("_", " ")}
                  </Badge>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(d.id)}
                  aria-label="Delete"
                  className="text-accent-rose cursor-pointer"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </div>
              <p className="font-heading text-2xl font-bold tabular-nums">
                {formatCurrency(d.balance, d.currency)}
              </p>
              <p className="text-xs text-[var(--ea-ink-muted)] tabular-nums">
                Min payment: {formatCurrency(d.minimumPayment, d.currency)}/mo
              </p>
            </Card>
          ))}
        </div>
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
    </div>
  );
}
