"use client";

import { useMemo, useState, type FormEvent } from "react";
import useSWR from "swr";
import {
  ClockIcon,
  ExclamationCircleIcon,
  PlusIcon,
  SparklesIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { convertCurrencyAmount, formatCurrency, SUPPORTED_CURRENCIES } from "@/lib/currency";
import { toIsoDate } from "@/lib/dateUtils";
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
import { Toggle } from "@/components/ui/Toggle";
import { toast } from "@/components/ui/Toast";

interface RecurringItem {
  id: number;
  name: string;
  kind: "recurring" | "subscription";
  type: "expense" | "earning";
  amount: number;
  currency: string;
  category: string;
  frequency: "weekly" | "monthly" | "yearly";
  nextDate: string;
  active: boolean;
  potentiallyUnused?: boolean;
}

interface RecurringAnalysis {
  unusedCount: number;
  unusedNames: string[];
  overlappingClusters: Array<{ category: string; names: string[]; savingsEstimate: number }>;
  estimatedMonthlySavings: number;
}

function ServiceGlyph({ name }: { name: string }) {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-accent-emerald/20 font-heading text-xs font-extrabold text-primary border border-primary/20">
      {letters || "EA"}
    </span>
  );
}

export default function RecurringSubscriptionsPage() {
  const { user, currency, rates } = useApp();
  const [open, setOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "paused">("all");
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Entertainment");
  const [amount, setAmount] = useState("");
  const [itemCurrency, setItemCurrency] = useState(currency);
  const [frequency, setFrequency] = useState<"weekly" | "monthly" | "yearly">("monthly");
  const [nextDate, setNextDate] = useState(toIsoDate());

  const { data, mutate } = useSWR<{
    items: RecurringItem[];
    analysis?: RecurringAnalysis;
  }>(user ? "/api/recurring" : null);

  const allItems = useMemo(() => data?.items ?? [], [data]);
  const activeItems = useMemo(() => allItems.filter((i) => i.active), [allItems]);
  const pausedItems = useMemo(() => allItems.filter((i) => !i.active), [allItems]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allItems.filter((item) => {
      if (statusFilter === "active" && !item.active) return false;
      if (statusFilter === "paused" && item.active) return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [allItems, statusFilter, search]);

  const monthlyBurn = activeItems
    .filter((i) => i.type === "expense")
    .reduce((sum, i) => {
      const converted = convertCurrencyAmount(i.amount, i.currency, currency, rates);
      const mult = i.frequency === "weekly" ? 4.33 : i.frequency === "yearly" ? 1 / 12 : 1;
      return sum + converted * mult;
    }, 0);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    await apiFetch("/api/recurring", {
      method: "POST",
      body: JSON.stringify({
        name,
        kind: "subscription",
        type: "expense",
        amount: Number(amount),
        currency: itemCurrency,
        category,
        frequency,
        nextDate,
      }),
    });
    toast.success("Subscription scheduled");
    setName("");
    setAmount("");
    setOpen(false);
    mutate();
  }

  async function handleToggle(item: RecurringItem) {
    const prev = data?.items ?? [];
    await mutate(
      {
        ...data,
        items: prev.map((i) => (i.id === item.id ? { ...i, active: !item.active } : i)),
      },
      false
    );
    await apiFetch("/api/recurring", {
      method: "PATCH",
      body: JSON.stringify({ id: item.id, active: !item.active }),
    });
    toast.success(`${item.name} ${!item.active ? "resumed" : "paused"}`);
    mutate();
  }

  async function handleDelete(item: RecurringItem) {
    if (!confirm(`Delete recurring item "${item.name}"?`)) return;
    await apiFetch(`/api/recurring?id=${item.id}`, { method: "DELETE" });
    toast.success("Removed recurring item");
    mutate();
  }

  const analysis = data?.analysis;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ea-ink)]">
            Subscriptions &amp; Recurring
          </h1>
          <p className="text-sm text-[var(--ea-ink-secondary)]">
            Track upcoming renewals, unused plans, overlapping services, and annualized burn.
          </p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)} leftIcon={<PlusIcon className="h-4 w-4" />}>
          Track Subscription
        </Button>
      </div>

      {!user ? (
        <GuestGuard actionLabel="Sign in to track subscriptions and recurring bills">
          <></>
        </GuestGuard>
      ) : null}

      {/* Summary Bar */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Monthly Cost"
          value={Math.round(monthlyBurn)}
          currency={currency}
          hint="Active recurring expenses"
        />
        <StatCard
          label="Total Yearly Cost"
          value={Math.round(monthlyBurn * 12)}
          currency={currency}
          hint="Annualized commitment"
        />
        <Card className="p-5 flex flex-col justify-between">
          <span className="text-xs font-semibold tracking-wide text-[var(--ea-ink-muted)]">
            Active vs Paused
          </span>
          <div className="flex items-baseline gap-3 mt-1">
            <span className="font-heading text-2xl font-bold text-accent-emerald tabular-nums">
              {activeItems.length} Active
            </span>
            <span className="text-sm font-semibold text-[var(--ea-ink-muted)] tabular-nums">
              / {pausedItems.length} Paused
            </span>
          </div>
          <p className="text-xs text-[var(--ea-ink-secondary)] mt-1">
            7-day renewal alerts sent automatically
          </p>
        </Card>
      </div>

      {/* AI Subscription Efficiency Analysis */}
      {analysis && (analysis.unusedCount > 0 || analysis.overlappingClusters.length > 0) ? (
        <Card className="border-amber-500/30 bg-accent-amber/5 space-y-3">
          <CardHeader
            title="AI Subscription Optimization Audit"
            subtitle="Detects unused plans (60-day scan) and overlapping service categories"
            action={
              <Badge tone="amber">
                Est. Save {formatCurrency(analysis.estimatedMonthlySavings, currency)}/mo
              </Badge>
            }
          />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
            {analysis.unusedCount > 0 ? (
              <div className="rounded-xl border border-[var(--ea-border)] bg-[var(--ea-surface)] p-3 flex items-start gap-2.5">
                <ExclamationCircleIcon className="h-4 w-4 text-accent-amber shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[var(--ea-ink)]">
                    {analysis.unusedCount} potentially unused in last 60 days
                  </p>
                  <p className="text-[var(--ea-ink-secondary)] mt-0.5">
                    No matching transaction activity detected for:{" "}
                    {analysis.unusedNames.join(", ")}.
                  </p>
                </div>
              </div>
            ) : null}

            {analysis.overlappingClusters.map((cluster) => (
              <div
                key={cluster.category}
                className="rounded-xl border border-[var(--ea-border)] bg-[var(--ea-surface)] p-3 flex items-start gap-2.5"
              >
                <SparklesIcon className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[var(--ea-ink)]">
                    Overlapping {cluster.category} Plans
                  </p>
                  <p className="text-[var(--ea-ink-secondary)] mt-0.5">
                    {cluster.names.join(" + ")} — consolidating saves ~
                    {formatCurrency(cluster.savingsEstimate, currency)}/mo.
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          layoutId="rec-filter"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: "all", label: `All (${allItems.length})` },
            { value: "active", label: `Active (${activeItems.length})` },
            { value: "paused", label: `Paused (${pausedItems.length})` },
          ]}
        />
        <div className="w-full sm:w-64">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search subscriptions..."
          />
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <EmptyState
          icon={<ClockIcon className="h-6 w-6" />}
          title="No matching subscriptions"
          description="Track streaming, cloud software, gym memberships, or monthly bills."
          actionLabel="Add Subscription"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredItems.map((item) => {
            const daysUntil = Math.ceil(
              // eslint-disable-next-line react-hooks/purity
              (new Date(`${item.nextDate}T00:00:00Z`).getTime() - Date.now()) / 86_400_000
            );
            return (
              <Card key={item.id} className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <ServiceGlyph name={item.name} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate font-heading text-base font-bold text-[var(--ea-ink)]">
                          {item.name}
                        </h3>
                        <Badge tone={daysUntil <= 3 ? "rose" : "neutral"}>
                          {daysUntil <= 0 ? "Due now" : `In ${daysUntil}d`}
                        </Badge>
                        {item.potentiallyUnused ? (
                          <Badge tone="amber">60d Idle</Badge>
                        ) : null}
                      </div>
                      <p className="text-xs text-[var(--ea-ink-muted)] mt-0.5">
                        {item.category} · {item.frequency} · Next {item.nextDate}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDelete(item)}
                    aria-label="Delete"
                    className="rounded-lg p-1.5 text-[var(--ea-ink-muted)] hover:bg-accent-rose/10 hover:text-accent-rose cursor-pointer"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[var(--ea-border)]">
                  <span className="font-heading text-xl font-bold tabular-nums">
                    {formatCurrency(item.amount, item.currency)}
                  </span>
                  <Toggle
                    checked={item.active}
                    onChange={() => void handleToggle(item)}
                    label={item.active ? "Active" : "Paused"}
                  />
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Track Recurring Item">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            label="Service / Bill Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Spotify / Internet"
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Amount"
              type="number"
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <Select
              label="Currency"
              value={itemCurrency}
              onChange={(e) => setItemCurrency(e.target.value)}
              options={SUPPORTED_CURRENCIES.map((c) => ({ value: c, label: c }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={["Entertainment", "Utilities", "Housing", "Education", "Health", "Other"].map(
                (c) => ({ value: c, label: c })
              )}
            />
            <Select
              label="Cycle"
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as typeof frequency)}
              options={[
                { value: "weekly", label: "Weekly" },
                { value: "monthly", label: "Monthly" },
                { value: "yearly", label: "Yearly" },
              ]}
            />
          </div>
          <Input
            label="Next Renewal Date"
            type="date"
            required
            value={nextDate}
            onChange={(e) => setNextDate(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
