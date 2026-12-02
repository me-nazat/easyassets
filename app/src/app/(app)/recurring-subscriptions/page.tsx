"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import useSWR from "swr";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { convertCurrencyAmount, SUPPORTED_CURRENCIES } from "@/lib/currency";
import { toIsoDate } from "@/lib/dateUtils";
import { MOTION } from "@/lib/motion";
import { FollowThrough, MotionRouteReveal, SolidSurface } from "@/components/motion";
import { Sparkline } from "@/components/charts/Sparkline";
import { GuestGuard } from "@/components/layout/GuestGuard";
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
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/ui/StatCard";
import { SurfaceState } from "@/components/ui/SurfaceState";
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
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-primary/10 font-heading text-[11px] font-bold text-[var(--ea-primary-text)] border border-primary/20">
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
  const [mountedNow, setMountedNow] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMountedNow(Date.now());
  }, []);

  const { data, isLoading, error, mutate } = useSWR<{
    items: RecurringItem[];
    analysis?: RecurringAnalysis;
  }>(user ? "/api/recurring" : null);
  const { data: txData } = useSWR<{
    transactions: Array<{
      id: number;
      type: "expense" | "earning" | "transfer";
      amountMajor: number;
      currency: string;
      category: string;
      description: string;
      date: string;
    }>;
  }>(user ? "/api/transactions" : null);

  const subHistoryMap = useMemo(() => {
    const map = new Map<number, { values: number[]; labels: string[] }>();
    const allTx = txData?.transactions ?? [];
    for (const item of data?.items ?? []) {
      const needle = item.name.trim().toLowerCase();
      const matching = allTx
        .filter((tx) => {
          if (tx.type !== item.type) return false;
          const desc = (tx.description || "").toLowerCase();
          return (needle && desc.includes(needle)) || tx.category === item.category;
        })
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-10);
      if (matching.length >= 2) {
        map.set(item.id, {
          values: matching.map((m) => convertCurrencyAmount(m.amountMajor, m.currency, item.currency, rates)),
          labels: matching.map((m) => m.date),
        });
      }
    }
    return map;
  }, [data?.items, txData?.transactions, rates]);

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
    if (creating) return;
    setCreating(true);
    try {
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
    } finally {
      setCreating(false);
    }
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
    if (deletingId !== null || !confirm(`Delete recurring item "${item.name}"?`)) return;
    setDeletingId(item.id);
    const prev = data;
    if (prev) {
      await mutate(
        {
          ...prev,
          items: prev.items.filter((i) => i.id !== item.id),
        },
        false
      );
    }
    try {
      await apiFetch(`/api/recurring?id=${item.id}`, { method: "DELETE" });
      toast.success("Removed recurring item");
      mutate();
    } catch (err) {
      if (prev) await mutate(prev, false);
      toast.error(err instanceof Error ? err.message : "Could not remove recurring item");
    } finally {
      setDeletingId(null);
    }
  }

  const analysis = data?.analysis;

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Commitments"
          title="Subscriptions & Recurring"
          subtitle="Monitor renewals, spot unused plans, and cut overlapping subscriptions."
          actions={
            <Button size="sm" onClick={() => setOpen(true)} leftIcon={<MaterialIcon name="add" size={20} />}>
              Track Subscription
            </Button>
          }
        />
      </PageSection>

      {!user ? (
        <GuestGuard actionLabel="Sign in to track subscriptions and recurring bills">
          <></>
        </GuestGuard>
      ) : null}

      {/* Asymmetric Summary Bento */}
      <MotionRouteReveal principle="staggering">
        <PageSection stage="kpi" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <SolidSurface className="lg:col-span-6">
            <StatCard
              featured
              deltaTone="primary"
              sparklineTone="primary"
              icon={<MaterialIcon name="autorenew" size={20} />}
              label="Total Monthly Cost"
              value={Math.round(monthlyBurn)}
              currency={currency}
              hint="Active recurring expenses"
            />
          </SolidSurface>
          <FollowThrough delayMs={70} className="lg:col-span-3">
            <StatCard
              deltaTone="amber"
              sparklineTone="amber"
              icon={<MaterialIcon name="calendar_month" size={20} />}
              label="Total Yearly Cost"
              value={Math.round(monthlyBurn * 12)}
              currency={currency}
              hint="Annualized commitment"
            />
          </FollowThrough>
        <div className="lg:col-span-3">
          <Card className="h-full flex flex-col justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
              Active vs Paused
            </span>
            <div className="flex items-baseline gap-3 mt-2">
              <span className="font-heading text-2xl font-bold text-[var(--ea-emerald-text)] tabular-nums">
                <AnimatedCounter value={activeItems.length} decimals={0} /> Active
              </span>
              <span className="text-sm font-semibold text-[var(--ea-ink-muted)] tabular-nums">
                / <AnimatedCounter value={pausedItems.length} decimals={0} /> Paused
              </span>
            </div>
            <p className="text-xs text-[var(--ea-ink-secondary)] mt-2">
              7-day renewal alerts sent automatically
            </p>
          </Card>
        </div>
      </PageSection>
      </MotionRouteReveal>

      {/* Subscription Efficiency Audit */}
      {analysis && (analysis.unusedCount > 0 || analysis.overlappingClusters.length > 0) ? (
        <Card variant="elevated" className="border-accent-amber/30 bg-accent-amber/5 space-y-4">
          <CardHeader
            eyebrow="Efficiency Audit"
            title="Subscription Optimization Audit"
            subtitle="Detects unused plans (60-day scan) and overlapping service categories"
            action={
              <Badge dot tone="amber">
                Est. Save <Money value={analysis.estimatedMonthlySavings} currency={currency} />/mo
              </Badge>
            }
          />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
            {analysis.unusedCount > 0 ? (
              <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-3.5 flex items-start gap-2.5">
                <MaterialIcon name="error" size={20} className="text-[var(--ea-amber-text)] shrink-0 mt-0.5" />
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
                className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-3.5 flex items-start gap-2.5"
              >
                <MaterialIcon name="auto_awesome" size={20} className="text-[var(--ea-primary-text)] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[var(--ea-ink)]">
                    Overlapping {cluster.category} Plans
                  </p>
                  <p className="text-[var(--ea-ink-secondary)] mt-0.5">
                    {cluster.names.join(" + ")} — consolidating saves ~
                    <Money value={cluster.savingsEstimate} currency={currency} />/mo.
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

      <SurfaceState
        loading={isLoading && !data}
        error={error}
        isEmpty={filteredItems.length === 0}
        onRetry={() => void mutate()}
        skeleton={
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Skeleton className="h-32 w-full rounded-[var(--ea-radius-lg)]" />
            <Skeleton className="h-32 w-full rounded-[var(--ea-radius-lg)]" />
          </div>
        }
        emptyProps={{
          illustration: "subscriptions",
          icon: <MaterialIcon name="autorenew" size={24} />,
          title: "No matching subscriptions",
          description: "Track streaming, cloud software, gym memberships, or monthly bills.",
          actionLabel: "Add Subscription",
          onAction: () => setOpen(true),
        }}
      >
        <MotionList className="grid grid-cols-1 gap-5 md:grid-cols-12" stagger={MOTION.stagger.cards} layout="position">
          {filteredItems.map((item, idx) => {
            const subSeries = subHistoryMap.get(item.id);
            const daysUntil =
              mountedNow === null
                ? null
                : Math.ceil(
                  (new Date(`${item.nextDate}T00:00:00Z`).getTime() - mountedNow) / 86_400_000
                );
            const span =
              idx === 0 && filteredItems.length > 1
                ? "md:col-span-7"
                : idx === 1
                  ? "md:col-span-5"
                  : "md:col-span-6";
            return (
              <MotionListItem key={item.id} index={idx} stagger={MOTION.stagger.cards} layout="position" className={span}>
                <Card tier={idx === 0 ? "hero" : "standard"} className="space-y-3 h-full">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <ServiceGlyph name={item.name} />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate font-heading text-base font-semibold text-[var(--ea-ink)]">
                            {item.name}
                          </h3>
                          {daysUntil !== null ? (
                            <Badge tone={daysUntil <= 3 ? "rose" : "neutral"}>
                              {daysUntil <= 0 ? "Due now" : `In ${daysUntil}d`}
                            </Badge>
                          ) : null}
                          {item.potentiallyUnused ? (
                            <Badge tone="amber">60d Idle</Badge>
                          ) : null}
                        </div>
                        <p className="text-xs text-[var(--ea-ink-muted)] mt-0.5">
                          {item.category} · {item.frequency} · Next {item.nextDate}
                        </p>
                      </div>
                    </div>
                    <IconButton
                      label="Delete"
                      loading={deletingId === item.id}
                      onClick={() => void handleDelete(item)}
                      className="h-8 w-8 text-[var(--ea-ink-muted)] hover:bg-accent-rose/10 hover:text-[var(--ea-rose-text)]"
                    >
                      <MaterialIcon name="delete" size={20} />
                    </IconButton>
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--ea-divider)]">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-heading text-xl font-bold tabular-nums text-[var(--ea-ink)]">
                        <Money value={item.amount} currency={item.currency} />
                      </span>
                      {subSeries ? (
                        <Sparkline
                          values={subSeries.values}
                          labels={subSeries.labels}
                          tone="amber"
                          deltaTint
                          tooltip
                          width={76}
                          height={22}
                          currency={item.currency}
                        />
                      ) : null}
                    </div>
                    <Toggle
                      checked={item.active}
                      onChange={() => void handleToggle(item)}
                      label={item.active ? "Active" : "Paused"}
                    />
                  </div>
                </Card>
              </MotionListItem>
            );
          })}
        </MotionList>
      </SurfaceState>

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
            <Button type="submit" loading={creating}>Save</Button>
          </div>
        </form>
      </Modal>
    </PageIntro>
  );
}
