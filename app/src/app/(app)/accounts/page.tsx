"use client";

import { useMemo, useState, type FormEvent } from "react";
import useSWR from "swr";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { convertCurrencyAmount, SUPPORTED_CURRENCIES } from "@/lib/currency";
import { MOTION } from "@/lib/motion";
import { MotionRouteReveal, SolidSurface } from "@/components/motion";
import { Sparkline } from "@/components/charts/Sparkline";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AppIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Money } from "@/components/ui/Money";
import { MotionList, MotionListItem } from "@/components/ui/MotionList";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { Select } from "@/components/ui/Select";
import { StatCard } from "@/components/ui/StatCard";
import { SurfaceState } from "@/components/ui/SurfaceState";
import { toast } from "@/components/ui/Toast";

interface AccountRow {
  id: number;
  name: string;
  type: string;
  currency: string;
  currentBalance: number;
}

const ACCOUNT_TYPE_TONE: Record<string, { chip: string; icon: string }> = {
  bank: {
    chip: "border-primary/25 bg-primary/10",
    icon: "text-[var(--ea-primary-text)]",
  },
  cash: {
    chip: "border-accent-emerald/25 bg-accent-emerald/10",
    icon: "text-[var(--ea-emerald-text)]",
  },
  mobile_wallet: {
    chip: "border-accent-emerald/25 bg-accent-emerald/10",
    icon: "text-[var(--ea-emerald-text)]",
  },
  investment: {
    chip: "border-accent-amber/25 bg-accent-amber/10",
    icon: "text-[var(--ea-amber-text)]",
  },
  card: {
    chip: "border-accent-rose/25 bg-accent-rose/10",
    icon: "text-[var(--ea-rose-text)]",
  },
};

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
  const tone = ACCOUNT_TYPE_TONE[type] ?? {
    chip: "border-primary/20 bg-primary/10",
    icon: "text-[var(--ea-primary-text)]",
  };
  return (
    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-control)] border ${tone.chip}`}>
      <AppIcon name={iconName} size={16} className={tone.icon} />
    </span>
  );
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
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [reconciling, setReconciling] = useState(false);

  const { data, isLoading, error, mutate } = useSWR<{ accounts: AccountRow[] }>(user ? "/api/accounts" : null);
  const { data: txData } = useSWR<{
    transactions: Array<{
      id: number;
      accountId: number | null;
      type: "expense" | "earning" | "transfer";
      amountMajor: number;
      currency: string;
      date: string;
    }>;
  }>(user ? "/api/transactions" : null);

  const accounts = useMemo(() => {
    const raw = data?.accounts ?? [];
    const q = search.trim().toLowerCase();
    return q
      ? raw.filter(
        (a) => a.name.toLowerCase().includes(q) || a.type.toLowerCase().includes(q)
      )
      : raw;
  }, [data, search]);

  const accountSparklines = useMemo(() => {
    const map = new Map<number, { values: number[]; labels: string[] }>();
    const allTx = txData?.transactions ?? [];
    for (const acc of data?.accounts ?? []) {
      const linked = allTx
        .filter((tx) => tx.accountId === acc.id && tx.type !== "transfer")
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 12);
      if (linked.length === 0) continue;
      let cursor = acc.currentBalance;
      const pts: number[] = [cursor];
      const lbls: string[] = ["Current"];
      for (const tx of linked) {
        const amt = convertCurrencyAmount(tx.amountMajor, tx.currency, acc.currency, rates);
        cursor = cursor - (tx.type === "earning" ? amt : -amt);
        pts.push(Math.round(cursor * 100) / 100);
        lbls.push(tx.date);
      }
      pts.reverse();
      lbls.reverse();
      map.set(acc.id, { values: pts, labels: lbls });
    }
    return map;
  }, [data?.accounts, txData?.transactions, rates]);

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
    if (creating) return;
    setCreating(true);
    try {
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
    } finally {
      setCreating(false);
    }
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
    if (deletingId !== null || !confirm(`Delete account "${acc.name}"? Linked transactions remain in history.`)) return;
    setDeletingId(acc.id);
    try {
      const prev = data?.accounts ?? [];
      await mutate({ accounts: prev.filter((a) => a.id !== acc.id) }, false);
      await apiFetch(`/api/accounts/${acc.id}`, { method: "DELETE" });
      toast.success("Account deleted");
      mutate();
    } finally {
      setDeletingId(null);
    }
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
          subtitle="Reconcile bank accounts, cards, cash reserves, and mobile wallets."
          actions={
            <>
              <div className="w-48">
                <Input
                  compact
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  leftAdornment={<AppIcon name="search" size={20} />}
                  placeholder="Search accounts..."
                />
              </div>
              <Button
                size="sm"
                sheen
                onClick={() => setOpen(true)}
                leftIcon={<AppIcon name="add" size={20} />}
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
      <MotionRouteReveal principle="staggering">
        <PageSection stage="kpi" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <SolidSurface className="lg:col-span-8">
            <StatCard
              featured
              label={`Total Consolidated Cash (${currency})`}
              value={Math.round(totalBaseBalance * 100) / 100}
              currency={currency}
              delta={`${(data?.accounts ?? []).length} connected`}
              deltaTone="primary"
              hint="Auto-converted across foreign & local accounts"
              icon={<AppIcon name="account_balance_wallet" size={20} />}
            />
          </SolidSurface>
          <StatCard
            className="lg:col-span-4"
            label="Active Accounts"
            value={(data?.accounts ?? []).length}
            hint="Audit-logged balance adjustments"
            delta="Reconcilable"
            deltaTone="emerald"
            icon={<AppIcon name="balance" size={20} />}
          />
        </PageSection>
      </MotionRouteReveal>

      <SurfaceState
        loading={isLoading && !data}
        error={error}
        isEmpty={accounts.length === 0}
        onRetry={() => void mutate()}
        skeletonPreset="kpis-cards"
        emptyProps={{
          illustration: "accounts",
          icon: <AppIcon name="account_balance_wallet" size={20} />,
          title: "No accounts added",
          description: "Create your first bank, cash, or mobile wallet account.",
          actionLabel: "Add Account",
          onAction: () => setOpen(true),
        }}
      >
        <MotionList className="grid grid-cols-1 gap-5 md:grid-cols-12" stagger={MOTION.stagger.cards} layout="position">
          {accounts.map((acc, idx) => {
            const inBase = convertCurrencyAmount(acc.currentBalance, acc.currency, currency, rates);
            const accSeries = accountSparklines.get(acc.id);
            const span = idx === 0 && accounts.length % 2 === 1 ? "md:col-span-12" : idx === 0 ? "md:col-span-7" : idx === 1 ? "md:col-span-5" : "md:col-span-6";
            return (
              <MotionListItem key={acc.id} index={idx} stagger={MOTION.stagger.cards} layout="position" className={span}>
                <Card tier={idx === 0 ? "hero" : "standard"} className="space-y-4 flex flex-col justify-between h-full">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <AccountTypeIcon type={acc.type} />
                      <div>
                        <h3 className="font-heading text-base font-semibold text-[var(--ea-ink)]">
                          {acc.name}
                        </h3>
                        <Badge tone="primary" className="mt-0.5">
                          {acc.type.replace("_", " ")}
                        </Badge>
                      </div>
                    </div>
                    <IconButton
                      label="Delete account"
                      loading={deletingId === acc.id}
                      onClick={() => void handleDelete(acc)}
                      className="h-8 w-8 text-[var(--ea-ink-muted)] hover:bg-accent-rose/10 hover:text-[var(--ea-rose-text)]"
                    >
                      <AppIcon name="delete" size={20} />
                    </IconButton>
                  </div>

                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="font-heading text-2xl font-bold tabular-nums text-[var(--ea-ink)]">
                        <Money value={acc.currentBalance} currency={acc.currency} />
                      </p>
                      {acc.currency !== currency ? (
                        <p className="text-xs text-[var(--ea-ink-muted)] tabular-nums mt-0.5">
                          ≈ <Money value={inBase} currency={currency} />
                        </p>
                      ) : null}
                    </div>
                    {accSeries ? (
                      <Sparkline
                        values={accSeries.values}
                        labels={accSeries.labels}
                        tone="delta"
                        deltaTint
                        showReferenceLine
                        tooltip
                        width={92}
                        height={26}
                        currency={acc.currency}
                      />
                    ) : null}
                  </div>

                  <div className="pt-3 border-t border-[var(--ea-divider)] flex justify-end">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => openReconcile(acc)}
                      leftIcon={<AppIcon name="balance" size={20} />}
                    >
                      Reconcile
                    </Button>
                  </div>
                </Card>
              </MotionListItem>
            );
          })}
        </MotionList>
      </SurfaceState>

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
            <Button type="submit" loading={creating}>Create Account</Button>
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
                <Money value={deltaPreview} currency={reconcileTarget.currency} showSign />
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
