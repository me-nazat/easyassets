"use client";

import { useMemo, useState, type FormEvent } from "react";
import useSWR from "swr";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { convertCurrencyAmount, SUPPORTED_CURRENCIES } from "@/lib/currency";
import { toIsoDate } from "@/lib/dateUtils";
import { deltaSemantics } from "@/lib/finance-math";
import { buildGuestPreviewSummary } from "@/lib/guest-preview";
import { MOTION } from "@/lib/motion";
import type { DashboardSummary } from "@/lib/types";
import { NetWorthForecastChart } from "@/components/charts/WealthCharts";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { AppIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Money } from "@/components/ui/Money";
import { MotionList, MotionListItem } from "@/components/ui/MotionList";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/ui/StatCard";
import { SurfaceState } from "@/components/ui/SurfaceState";
import { toast } from "@/components/ui/Toast";
import { MotionRouteReveal, PeakEnd, usePeakEnd, usePerceivedLatency } from "@/components/motion";

interface NetWorthEntry {
  id: number;
  label: string;
  kind: "asset" | "liability" | "snapshot";
  amount: number;
  currency: string;
  note: string;
  recordedDate: string;
}

export default function NetWorthPage() {
  const { user, currency, rates } = useApp();
  const peak = usePeakEnd();
  const latency = usePerceivedLatency();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [label, setLabel] = useState("");
  const [kind, setKind] = useState<"asset" | "liability">("asset");
  const [amount, setAmount] = useState("");
  const [itemCurrency, setItemCurrency] = useState(currency);
  const [note, setNote] = useState("");
  const [recordedDate, setRecordedDate] = useState(toIsoDate());
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const { data, isLoading, error, mutate } = useSWR<{ items: NetWorthEntry[] }>(user ? "/api/networth" : null);
  const { data: dash, mutate: mutateDash } = useSWR<DashboardSummary>(
    user ? `/api/dashboard?currency=${currency}` : null
  );

  const items = useMemo(() => {
    const raw = (data?.items ?? []).filter((i) => i.kind !== "snapshot");
    const q = search.trim().toLowerCase();
    return q ? raw.filter((i) => i.label.toLowerCase().includes(q)) : raw;
  }, [data, search]);

  const toBase = (amt: number, cur: string) => convertCurrencyAmount(amt, cur, currency, rates);

  const assets = (data?.items ?? [])
    .filter((i) => i.kind === "asset")
    .reduce((s, i) => s + toBase(i.amount, i.currency), 0);
  const liabilities = (data?.items ?? [])
    .filter((i) => i.kind === "liability")
    .reduce((s, i) => s + toBase(i.amount, i.currency), 0);

  const timeline =
    dash?.netWorthTimeline ?? buildGuestPreviewSummary(currency).netWorthTimeline;
  const momDeltaPct = dash?.deltas.netWorthPct ?? 0;

  function openCreate() {
    setEditingId(null);
    setLabel("");
    setKind("asset");
    setAmount("");
    setItemCurrency(currency);
    setNote("");
    setRecordedDate(toIsoDate());
    setOpen(true);
  }

  function openEdit(item: NetWorthEntry) {
    setEditingId(item.id);
    setLabel(item.label);
    setKind(item.kind === "liability" ? "liability" : "asset");
    setAmount(String(item.amount));
    setItemCurrency(item.currency);
    setNote(item.note);
    setRecordedDate(item.recordedDate);
    setOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!user || saving) return;
    setSaving(true);
    const prev = data?.items ?? [];
    const numAmt = Number(amount);
    try {
      await latency.run(
        async () => {
          if (editingId) {
            await apiFetch("/api/networth", {
              method: "PATCH",
              body: JSON.stringify({
                id: editingId,
                label,
                kind,
                amount: numAmt,
                currency: itemCurrency,
                note,
                recordedDate,
              }),
            });
            toast.success("Net worth entry updated");
          } else {
            await apiFetch("/api/networth", {
              method: "POST",
              body: JSON.stringify({
                label,
                kind,
                amount: numAmt,
                currency: itemCurrency,
                note,
                recordedDate,
              }),
            });
            toast.success("Net worth ledger updated");
          }
        },
        () => {
          const optimistic: NetWorthEntry[] = editingId
            ? prev.map((it) =>
                it.id === editingId
                  ? { ...it, label, kind, amount: numAmt, currency: itemCurrency, note, recordedDate }
                  : it
              )
            : [
                {
                  id: -Date.now(),
                  label,
                  kind,
                  amount: numAmt,
                  currency: itemCurrency,
                  note,
                  recordedDate,
                },
                ...prev,
              ];
          void mutate({ items: optimistic }, false);
        }
      );
      peak.climax(900);
      setOpen(false);
      await Promise.all([mutate(), mutateDash()]);
    } catch (err) {
      await mutate({ items: prev }, false);
      toast.error(err instanceof Error ? err.message : "Could not save net worth entry");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: NetWorthEntry) {
    if (deletingId !== null || !confirm(`Remove "${item.label}" from Net Worth ledger?`)) return;
    setDeletingId(item.id);
    try {
      const prev = data?.items ?? [];
      await mutate({ items: prev.filter((i) => i.id !== item.id) }, false);
      await apiFetch(`/api/networth?id=${item.id}`, { method: "DELETE" });
      toast.success("Entry removed");
      await Promise.all([mutate(), mutateDash()]);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <PageIntro>
      <MotionRouteReveal principle="slow-in-slow-out" frequencyActionId="route:networth" className="space-y-6">
      <div data-ttfb={latency.dataTtfb} className="space-y-4">
      <PeakEnd
        phase={peak.phase}
        title="Net worth updated"
        subtitle="Your balance sheet totals have been recalculated."
        frequencyActionId="action:networth-save"
      />
      <PageSection stage="header">
        <PageHeader
          eyebrow="Wealth & Balance Sheet"
          title="Net Worth & Balance Sheet"
          subtitle="Track assets, liabilities, and net worth trajectory across six months."
          actions={
            <>
              <div className="w-48">
                <Input
                  compact
                  value={search}
                  clearable
                  onClear={() => setSearch("")}
                  leftAdornment={<AppIcon name="search" size={20} />}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter assets..."
                />
              </div>
              <Button
                size="sm"
                sheen
                onClick={openCreate}
                leftIcon={<AppIcon name="add" size={20} />}
              >
                Add Asset / Liability
              </Button>
            </>
          }
        />
      </PageSection>

      {!user ? (
        <GuestGuard actionLabel="Sign in to track assets, liabilities, and encrypted net-worth snapshots">
          <></>
        </GuestGuard>
      ) : null}

      {/* Asymmetric 5 / 7 Net Worth Bento */}
      {(() => {
        const nwSem = deltaSemantics("networth", momDeltaPct, "previous month");
        return (
          <PageSection stage="kpi" className="grid grid-cols-1 gap-[var(--space-4)] lg:grid-cols-12">
            <StatCard
              tier="hero"
              className="lg:col-span-5"
              label="Total Net Worth"
              value={Math.round((dash?.netWorth ?? assets - liabilities) * 100) / 100}
              currency={currency}
              delta={`${nwSem.formattedPct} MoM`}
              deltaTone={nwSem.tone}
              deltaArrow={nwSem.arrow}
              deltaTitle={nwSem.title}
              iconTone="primary"
              hint="Liquid accounts + assets − liabilities"
              icon={<AppIcon name="account_balance" size={20} />}
              sparkline={dash?.sparklines.netWorth}
              sparklineLabels={dash?.monthlyTrends.map((m) => m.month)}
              sparklineTone="primary"
            />
            <div className="lg:col-span-7 grid grid-cols-1 gap-[var(--space-4)] sm:grid-cols-2">
              <StatCard
                label="Total Assets"
                value={Math.round(assets * 100) / 100}
                currency={currency}
                delta="Valuations"
                deltaTone="neutral"
                iconTone="emerald"
                icon={<AppIcon name="trending_up" size={20} />}
                sparklineTone="emerald"
              />
              <StatCard
                label="Total Liabilities"
                value={Math.round(liabilities * 100) / 100}
                currency={currency}
                delta="Obligations"
                deltaTone="neutral"
                iconTone="rose"
                icon={<AppIcon name="credit_card" size={20} />}
                sparklineTone="rose"
              />
            </div>
          </PageSection>
        );
      })()}

      <PageSection stage="chart">
        <Card>
          <CardHeader
            title="Historical Net Worth & 6-Month AI Forecast"
            subtitle="Solid curve tracks valuations paired with a ±8% confidence runway envelope"
            action={<Badge tone="emerald">{currency}</Badge>}
          />
          <div className="mt-4">
            <NetWorthForecastChart data={timeline} currency={currency} />
          </div>
        </Card>
      </PageSection>

      <SurfaceState
        loading={isLoading && !data}
        error={error}
        isEmpty={items.length === 0}
        onRetry={() => void mutate()}
        skeleton={
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Skeleton className="h-24 w-full rounded-[var(--ea-radius-lg)]" />
            <Skeleton className="h-24 w-full rounded-[var(--ea-radius-lg)]" />
          </div>
        }
        emptyProps={{
          illustration: "networth",
          icon: <AppIcon name="account_balance" size={20} />,
          title: "No assets or liabilities logged",
          description: "Record property, savings bonds, loans, or equity positions.",
          actionLabel: "Add First Item",
          onAction: openCreate,
        }}
      >
        <MotionList className="grid grid-cols-1 gap-5 md:grid-cols-12" stagger={MOTION.stagger.cards} layout="position">
          {items.map((item, idx) => {
            const span = idx === 0 && items.length > 1 ? "md:col-span-7" : idx === 1 ? "md:col-span-5" : "md:col-span-6";
            return (
              <MotionListItem key={item.id} index={idx} stagger={MOTION.stagger.cards} layout="position" className={span}>
                <Card tier={idx === 0 ? "hero" : "sunken"} className="flex items-center justify-between gap-4 h-full">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[var(--ea-ink)]">{item.label}</span>
                    <Badge tone={item.kind === "liability" ? "rose" : "emerald"}>{item.kind}</Badge>
                  </div>
                  <p className="text-xs text-[var(--ea-ink-muted)] mt-1 tabular-nums">
                    {item.recordedDate} {item.note ? `· ${item.note}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-heading text-base font-bold tabular-nums mr-1">
                    <Money value={item.amount} currency={item.currency} />
                  </span>
                  <IconButton
                    label="Edit entry"
                    onClick={() => openEdit(item)}
                    className="h-8 w-8 text-[var(--ea-ink-muted)] hover:text-[var(--ea-primary-text)]"
                  >
                    <AppIcon name="edit" size={20} />
                  </IconButton>
                  <IconButton
                    label="Delete"
                    loading={deletingId === item.id}
                    onClick={() => void handleDelete(item)}
                    className="h-8 w-8 text-[var(--ea-ink-muted)] hover:bg-accent-rose/10 hover:text-[var(--ea-rose-text)]"
                  >
                    <AppIcon name="delete" size={20} />
                  </IconButton>
                </div>
              </Card>
            </MotionListItem>
            );
          })}
        </MotionList>
      </SurfaceState>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editingId ? "Edit Net Worth Entry" : "Add Net Worth Entry"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Label"
            required
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Dhaka Apartment / Auto Loan"
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Classification"
              value={kind}
              onChange={(e) => setKind(e.target.value as "asset" | "liability")}
              options={[
                { value: "asset", label: "Asset (+)" },
                { value: "liability", label: "Liability (-)" },
              ]}
            />
            <Select
              label="Currency"
              value={itemCurrency}
              onChange={(e) => setItemCurrency(e.target.value)}
              options={SUPPORTED_CURRENCIES.map((c) => ({ value: c, label: c }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Valuation"
              type="number"
              min="0"
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <Input
              label="Valuation Date"
              type="date"
              required
              value={recordedDate}
              onChange={(e) => setRecordedDate(e.target.value)}
            />
          </div>
          <Input label="Note" value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>{editingId ? "Save Changes" : "Save Entry"}</Button>
          </div>
        </form>
      </Modal>
      </div>
      </MotionRouteReveal>
    </PageIntro>
  );
}
