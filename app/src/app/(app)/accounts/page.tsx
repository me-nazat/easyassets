"use client";

import { useMemo, useState, type FormEvent } from "react";
import useSWR from "swr";
import {
  BanknotesIcon,
  BriefcaseIcon,
  BuildingLibraryIcon,
  CreditCardIcon,
  DevicePhoneMobileIcon,
  PlusIcon,
  ScaleIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { convertCurrencyAmount, formatCurrency, SUPPORTED_CURRENCIES } from "@/lib/currency";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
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
  const cls = "h-5 w-5 text-primary";
  if (type === "bank") return <BuildingLibraryIcon className={cls} />;
  if (type === "card") return <CreditCardIcon className={cls} />;
  if (type === "mobile_wallet") return <DevicePhoneMobileIcon className={cls} />;
  if (type === "investment") return <BriefcaseIcon className={cls} />;
  return <BanknotesIcon className={cls} />;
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

  // Reconciliation modal state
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ea-ink)]">
            Accounts &amp; Wallets
          </h1>
          <p className="text-sm text-[var(--ea-ink-secondary)]">
            Manage bank accounts, cards, cash reserves, and bKash/Nagad wallets with balance reconciliation.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="w-48">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search accounts..."
            />
          </div>
          <Button size="sm" onClick={() => setOpen(true)} leftIcon={<PlusIcon className="h-4 w-4" />}>
            New Account
          </Button>
        </div>
      </div>

      {!user ? (
        <GuestGuard actionLabel="Sign in to manage and reconcile bank accounts and wallets">
          <></>
        </GuestGuard>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          label={`Total Consolidated Cash (${currency})`}
          value={Math.round(totalBaseBalance * 100) / 100}
          currency={currency}
          hint="Auto-converted across foreign & local accounts"
          icon={<BanknotesIcon className="h-4 w-4" />}
        />
        <StatCard
          label="Active Accounts"
          value={(data?.accounts ?? []).length}
          hint="Audit-logged balance adjustments"
          icon={<ScaleIcon className="h-4 w-4" />}
        />
      </div>

      {accounts.length === 0 ? (
        <EmptyState
          icon={<BanknotesIcon className="h-6 w-6" />}
          title="No accounts added"
          description="Create your first bank, cash, or mobile wallet account."
          actionLabel="Add Account"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {accounts.map((acc) => {
            const inBase = convertCurrencyAmount(acc.currentBalance, acc.currency, currency, rates);
            return (
              <Card key={acc.id} className="space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                      <AccountTypeIcon type={acc.type} />
                    </span>
                    <div>
                      <h3 className="font-heading text-base font-bold text-[var(--ea-ink)]">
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
                    className="text-[var(--ea-ink-muted)] hover:text-accent-rose cursor-pointer"
                  >
                    <TrashIcon className="h-4 w-4" />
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

                <div className="pt-2 border-t border-[var(--ea-border)] flex justify-end">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => openReconcile(acc)}
                    leftIcon={<ScaleIcon className="h-3.5 w-3.5" />}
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
            <div className="rounded-xl border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/50 p-3 text-xs flex justify-between">
              <span className="text-[var(--ea-ink-secondary)]">Adjustment Delta</span>
              <span
                className={
                  deltaPreview >= 0
                    ? "font-bold text-accent-emerald tabular-nums"
                    : "font-bold text-accent-rose tabular-nums"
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
    </div>
  );
}
