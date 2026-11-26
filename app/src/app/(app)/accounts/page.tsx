"use client";

import { useMemo, useState, type FormEvent } from "react";
import useSWR from "swr";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { convertCurrencyAmount, formatCurrency, SUPPORTED_CURRENCIES } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { Select } from "@/components/ui/Select";
import { StatCard } from "@/components/ui/StatCard";
import { toast } from "@/components/ui/Toast";

interface AccountRow {
  id: number;
  name: string;
  type: string;
  currency: string;
  currentBalance: number;
}

function AccountTypeIcon({ type }: { type: string }) {
  const iconName =
    type === "bank"
      ? "account_balance"
      : type === "card"
      ? "credit_card"
      : type === "mobile_wallet"
      ? "smartphone"
      : type === "investment"
      ? "work"
      : "payments";
  return <MaterialIcon name={iconName} size={20} className="text-[var(--ea-primary-text)]" />;
}

export default function AccountsPage() {
  const { user, currency, rates } = useApp();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [type, setType] = useState<
    "cash" | "bank" | "card" | "mobile_wallet" | "investment" | "other"
  >("bank");
  const [accCurrency, setAccCurrency] = useState(currency);
  const [openingBalance, setOpeningBalance] = useState("0");

  const [reconcileTarget, setReconcileTarget] = useState<AccountRow | null>(null);
  const [reconcileName, setReconcileName] = useState("");
  const [reconcileBalance, setReconcileBalance] = useState("");
  const [reconciling, setReconciling] = useState(false);

  const { data, mutate } = useSWR<{ accounts: AccountRow[] }>(user ? "/api/accounts" : null);

  const accounts = useMemo(() => {
    const raw = data?.accounts ?? [];
    const q = search.trim().toLowerCase();
    return q
      ? raw.filter(
          (a) => a.name.toLowerCase().includes(q) || a.type.toLowerCase().includes(q)
        )
      : raw;
  }, [data, search]);

  const totalBaseBalance = useMemo(
    () =>
      (data?.accounts ?? []).reduce(
        (sum, acc) =>
          sum + convertCurrencyAmount(acc.currentBalance, acc.currency, currency, rates),
        0
      ),
    [data, currency, rates]
  );

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    await apiFetch("/api/accounts", {
      method: "POST",
      body: JSON.stringify({
        name,
        type,
        currency: accCurrency,
        openingBalance: Number(openingBalance) || 0,
      }),
    });
    toast.success("Account added");
    setName("");
    setOpeningBalance("0");
    setOpen(false);
    mutate();
  }

  function openReconcile(acc: AccountRow) {
    setReconcileTarget(acc);
    setReconcileName(acc.name);
    setReconcileBalance(String(acc.currentBalance));
  }

  async function handleReconcile(e: FormEvent) {
    e.preventDefault();
    if (!reconcileTarget) return;
    const nextBal = Number(reconcileBalance);
    if (!Number.isFinite(nextBal)) {
      toast.error("Enter a valid reconciled balance");
      return;
    }
    setReconciling(true);
    try {
      await apiFetch(`/api/accounts/${reconcileTarget.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: reconcileName.trim() || reconcileTarget.name,
          currentBalance: nextBal,
        }),
      });
      toast.success(`Reconciled "${reconcileName}"`);
      setReconcileTarget(null);
      mutate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Reconciliation failed");
    } finally {
      setReconciling(false);
    }
  }

  async function handleDelete(acc: AccountRow) {
    if (!confirm(`Delete account "${acc.name}"? Linked transactions remain in history.`)) return;
    const prev = data?.accounts ?? [];
    await mutate({ accounts: prev.filter((a) => a.id !== acc.id) }, false);
    await apiFetch(`/api/accounts/${acc.id}`, { method: "DELETE" });
    toast.success("Account deleted");
    mutate();
  }

  const deltaPreview =
    reconcileTarget && Number.isFinite(Number(reconcileBalance))
      ? Number(reconcileBalance) - reconcileTarget.currentBalance
      : 0;

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Wealth & Accounts"
          title="Accounts & Wallets"
          subtitle="Manage bank accounts, cards, cash reserves, and bKash/Nagad wallets with statement reconciliation."
          actions={
            <>
              <div className="w-48">
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  leftAdornment={<MaterialIcon name="search" size={20} />}
                  placeholder="Search accounts..."
                />
              </div>
              <Button
                size="sm"
                sheen
                onClick={() => setOpen(true)}
                leftIcon={<MaterialIcon name="add" size={20} />}
              >
                New Account
              </Button>
            </>
          }
        />
      </PageSection>

      {!user ? (
        <GuestGuard actionLabel="Sign in to manage and reconcile bank accounts and wallets">
          <></>
        </GuestGuard>
      ) : null}

      {/* Asymmetric 8 / 4 Summary Bento */}
      <PageSection stage="kpi" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <StatCard
          featured
          className="lg:col-span-8"
          label={`Total Consolidated Cash (${currency})`}
          value={Math.round(totalBaseBalance * 100) / 100}
          currency={currency}
          delta={`${(data?.accounts ?? []).length} connected`}
          deltaTone="primary"
          hint="Auto-converted across foreign & local accounts"
          icon={<MaterialIcon name="account_balance_wallet" size={20} />}
        />
        <StatCard
          className="lg:col-span-4"
          label="Active Accounts"
          value={(data?.accounts ?? []).length}
          hint="Audit-logged balance adjustments"
          delta="Reconcilable"
          deltaTone="emerald"
          icon={<MaterialIcon name="balance" size={20} />}
        />
      </PageSection>

      {accounts.length === 0 ? (
        <EmptyState
          illustration="vault"
          icon={<MaterialIcon name="account_balance_wallet" size={20} />}
          title="No accounts added"
          description="Create your first bank, cash, or mobile wallet account."
          actionLabel="Add Account"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
          {accounts.map((acc, idx) => {
            const inBase = convertCurrencyAmount(acc.currentBalance, acc.currency, currency, rates);
            const span = idx === 0 && accounts.length % 2 === 1 ? "md:col-span-12" : idx === 0 ? "md:col-span-7" : idx === 1 ? "md:col-span-5" : "md:col-span-6";
            return (
              <Card key={acc.id} elevated={idx === 0} className={cn("space-y-4 flex flex-col justify-between", span)}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] border border-primary/20 bg-primary/10">
                      <AccountTypeIcon type={acc.type} />
                    </span>
                    <div>
                      <h3 className="font-heading text-base font-semibold text-[var(--ea-ink)]">
                        {acc.name}
                      </h3>
                      <Badge tone="primary" className="mt-0.5">
                        {acc.type.replace("_", " ")}
                      </Badge>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDelete(acc)}
                    aria-label="Delete account"
                    className="flex h-8 w-8 items-center justify-center rounded-[var(--ea-radius-sm)] text-[var(--ea-ink-muted)] hover:bg-accent-rose/10 hover:text-[var(--ea-rose-text)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer"
                  >
                    <MaterialIcon name="delete" size={20} />
                  </button>
                </div>

                <div>
                  <p className="font-heading text-2xl font-bold tabular-nums text-[var(--ea-ink)]">
                    {formatCurrency(acc.currentBalance, acc.currency)}
                  </p>
                  {acc.currency !== currency ? (
                    <p className="text-xs text-[var(--ea-ink-muted)] tabular-nums mt-0.5">
                      ≈ {formatCurrency(inBase, currency)}
                    </p>
                  ) : null}
                </div>

                <div className="pt-3 border-t border-[var(--ea-divider)] flex justify-end">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => openReconcile(acc)}
                    leftIcon={<MaterialIcon name="balance" size={20} />}
                  >
                    Reconcile
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Create Account">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            label="Account Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. BRAC Bank Salary"
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Type"
              value={type}
              onChange={(e) => setType(e.target.value as typeof type)}
              options={[
                { value: "bank", label: "Bank" },
                { value: "cash", label: "Cash" },
                { value: "mobile_wallet", label: "Mobile Wallet" },
                { value: "card", label: "Credit/Debit Card" },
                { value: "investment", label: "Investment" },
                { value: "other", label: "Other" },
              ]}
            />
            <Select
              label="Currency"
              value={accCurrency}
              onChange={(e) => setAccCurrency(e.target.value)}
              options={SUPPORTED_CURRENCIES.map((c) => ({ value: c, label: c }))}
            />
          </div>
          <Input
            label="Opening Balance"
            type="number"
            step="0.01"
            value={openingBalance}
            onChange={(e) => setOpeningBalance(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Account</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(reconcileTarget)}
        onClose={() => setReconcileTarget(null)}
        title={`Reconcile ${reconcileTarget?.name ?? "Account"}`}
        description="Match your ledger balance against your actual bank statement."
      >
        <form onSubmit={handleReconcile} className="space-y-4">
          <Input
            label="Account Name"
            required
            value={reconcileName}
            onChange={(e) => setReconcileName(e.target.value)}
          />
          <Input
            label={`Statement Balance (${reconcileTarget?.currency ?? currency})`}
            type="number"
            step="0.01"
            required
            value={reconcileBalance}
            onChange={(e) => setReconcileBalance(e.target.value)}
          />
          {reconcileTarget ? (
            <div className="rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/50 p-3 text-xs flex justify-between">
              <span className="text-[var(--ea-ink-secondary)]">Adjustment Delta</span>
              <span
                className={
                  deltaPreview >= 0
                    ? "font-bold text-[var(--ea-emerald-text)] tabular-nums"
                    : "font-bold text-[var(--ea-rose-text)] tabular-nums"
                }
              >
                {formatCurrency(deltaPreview, reconcileTarget.currency, { showSign: true })}
              </span>
            </div>
          ) : null}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setReconcileTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={reconciling}>
              Apply Reconciliation
            </Button>
          </div>
        </form>
      </Modal>
    </PageIntro>
  );
}
