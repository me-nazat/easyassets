"use client";

import { useState, type FormEvent } from "react";
import useSWR from "swr";
import { ArrowDownTrayIcon, PlusIcon, ReceiptPercentIcon } from "@heroicons/react/24/outline";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { formatCurrency } from "@/lib/currency";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { StatCard } from "@/components/ui/StatCard";
import { toast } from "@/components/ui/Toast";

interface TaxItem {
  id: number;
  taxYear: number;
  deductionCategory: string;
  amount: number;
  currency: string;
  status: "pending" | "verified" | "dismissed";
}

export default function TaxCenterPage() {
  const { user, currency } = useApp();
  const [open, setOpen] = useState(false);
  const [deductionCategory, setDeductionCategory] = useState("DPS / Savings Rebate");
  const [amount, setAmount] = useState("");

  const { data, mutate } = useSWR<{ deductions: TaxItem[] }>(
    user ? "/api/tax" : null
  );
  const deductions = data?.deductions ?? [];
  const totalVerified = deductions
    .filter((d) => d.status === "verified")
    .reduce((s, d) => s + d.amount, 0);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    await apiFetch("/api/tax", {
      method: "POST",
      body: JSON.stringify({
        taxYear: new Date().getFullYear(),
        deductionCategory,
        amount: Number(amount),
        currency,
      }),
    });
    toast.success("Tax deduction logged");
    setAmount("");
    setOpen(false);
    mutate();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ea-ink)]">
            Tax Center &amp; Rebate Queue
          </h1>
          <p className="text-sm text-[var(--ea-ink-secondary)]">
            Track deductible investments, charitable rebates, and export tax-ready schedules.
          </p>
        </div>
        <div className="flex gap-2">
          <a href="/api/export?format=pdf">
            <Button size="sm" variant="secondary" leftIcon={<ArrowDownTrayIcon className="h-4 w-4" />}>
              Export Schedule
            </Button>
          </a>
          <Button size="sm" onClick={() => setOpen(true)} leftIcon={<PlusIcon className="h-4 w-4" />}>
            Log Deduction
          </Button>
        </div>
      </div>

      {!user ? (
        <GuestGuard actionLabel="Sign in to track tax deductions and rebates">
          <></>
        </GuestGuard>
      ) : null}

      <StatCard label="Verified Deductible Total" value={totalVerified} currency={currency} />

      {deductions.length === 0 ? (
        <EmptyState
          icon={<ReceiptPercentIcon className="h-6 w-6" />}
          title="No tax deductions logged"
          description="Record eligible rebates, DPS contributions, or business expenses."
          actionLabel="Add Deduction"
          onAction={() => setOpen(true)}
        />
      ) : (
        <Card className="divide-y divide-[var(--ea-border)]">
          <CardHeader title="Deductions Ledger" className="pb-3" />
          {deductions.map((d) => (
            <div key={d.id} className="flex items-center justify-between py-3 text-sm">
              <div>
                <p className="font-semibold text-[var(--ea-ink)]">{d.deductionCategory}</p>
                <p className="text-xs text-[var(--ea-ink-muted)]">Tax Year {d.taxYear}</p>
              </div>
              <div className="flex items-center gap-3">
                <Badge tone={d.status === "verified" ? "emerald" : "amber"}>{d.status}</Badge>
                <span className="font-bold tabular-nums">{formatCurrency(d.amount, d.currency)}</span>
              </div>
            </div>
          ))}
        </Card>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Log Tax Deduction">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Category" required value={deductionCategory} onChange={(e) => setDeductionCategory(e.target.value)} />
          <Input label="Amount" type="number" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
