"use client";

import { useMemo, useState, type FormEvent } from "react";
import useSWR from "swr";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { convertCurrencyAmount, formatCurrency, SUPPORTED_CURRENCIES } from "@/lib/currency";
import { toIsoDate } from "@/lib/dateUtils";
import { buildGuestPreviewSummary } from "@/lib/guest-preview";
import type { DashboardSummary } from "@/lib/types";
import { NetWorthForecastChart } from "@/components/charts/WealthCharts";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { Select } from "@/components/ui/Select";
import { StatCard } from "@/components/ui/StatCard";
import { toast } from "@/components/ui/Toast";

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
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [label, setLabel] = useState("");
  const [kind, setKind] = useState<"asset" | "liability">("asset");
  const [amount, setAmount] = useState("");
  const [itemCurrency, setItemCurrency] = useState(currency);
  const [note, setNote] = useState("");
  const [recordedDate, setRecordedDate] = useState(toIsoDate());

  const { data, mutate } = useSWR<{ items: NetWorthEntry[] }>(user ? "/api/networth" : null);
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
    if (!user) return;
    if (editingId) {
      await apiFetch("/api/networth", {
        method: "PATCH",
        body: JSON.stringify({
          id: editingId,
          label,
          kind,
          amount: Number(amount),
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
          amount: Number(amount),
          currency: itemCurrency,
          note,
          recordedDate,
        }),
      });
      toast.success("Net worth ledger updated");
    }
    setOpen(false);
    await Promise.all([mutate(), mutateDash()]);
  }

  async function handleDelete(item: NetWorthEntry) {
    if (!confirm(`Remove "${item.label}" from Net Worth ledger?`)) return;
    const prev = data?.items ?? [];
    await mutate({ items: prev.filter((i) => i.id !== item.id) }, false);
    await apiFetch(`/api/networth?id=${item.id}`, { method: "DELETE" });
    toast.success("Entry removed");
    await Promise.all([mutate(), mutateDash()]);
  }

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Wealth & Balance Sheet"
          title="Net Worth & Balance Sheet"
          subtitle="Real-time Assets − Liabilities computation paired with 6-month projected trajectory."
          actions={
            <>
              <div className="w-48">
                <Input
                  value={search}
                  leftAdornment={<MaterialIcon name="search" size={20} />}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter assets..."
                />
              </div>
              <Button
                size="sm"
                sheen
                onClick={openCreate}
                leftIcon={<MaterialIcon name="add" size={20} />}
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
      <PageSection stage="kpi" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <StatCard
          featured
          className="lg:col-span-5"
          label="Total Net Worth"
          value={Math.round((dash?.netWorth ?? assets - liabilities) * 100) / 100}
          currency={currency}
          delta={`${momDeltaPct >= 0 ? "+" : ""}${momDeltaPct}% MoM`}
          deltaTone={momDeltaPct >= 0 ? "emerald" : "rose"}
          hint="Liquid accounts + assets − liabilities"
          icon={<MaterialIcon name="account_balance" size={20} />}
          sparkline={dash?.sparklines.netWorth}
          sparklineTone="primary"
        />
        <div className="lg:col-span-7 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <StatCard
            label="Total Assets"
            value={Math.round(assets * 100) / 100}
            currency={currency}
            delta="Valuations"
            deltaTone="emerald"
            sparklineTone="emerald"
          />
          <StatCard
            label="Total Liabilities"
            value={Math.round(liabilities * 100) / 100}
            currency={currency}
            delta="Obligations"
            deltaTone="rose"
            sparklineTone="rose"
          />
        </div>
      </PageSection>

      <PageSection stage="chart">
        <Card>
          <CardHeader
            title="Historical Net Worth & 6-Month AI Forecast"
            subtitle="Solid curve tracks actual valuations; dashed green overlay projects 6 months forward"
            action={<Badge tone="emerald">{currency}</Badge>}
          />
          <div className="mt-4">
            <NetWorthForecastChart data={timeline} currency={currency} />
          </div>
        </Card>
      </PageSection>

      {items.length === 0 ? (
        <EmptyState
          illustration="chart"
          icon={<MaterialIcon name="account_balance" size={20} />}
          title="No assets or liabilities logged"
          description="Record property, savings bonds, loans, or equity positions."
          actionLabel="Add First Item"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {items.map((item) => (
            <Card key={item.id} className="flex items-center justify-between gap-4">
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
                  {formatCurrency(item.amount, item.currency)}
                </span>
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  aria-label="Edit entry"
                  className="flex h-8 w-8 items-center justify-center rounded-[var(--ea-radius-sm)] text-[var(--ea-ink-muted)] hover:bg-[var(--ea-surface-hover)] hover:text-[var(--ea-primary-text)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer"
                >
                  <MaterialIcon name="edit" size={20} />
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(item)}
                  aria-label="Delete"
                  className="flex h-8 w-8 items-center justify-center rounded-[var(--ea-radius-sm)] text-[var(--ea-ink-muted)] hover:bg-accent-rose/10 hover:text-[var(--ea-rose-text)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer"
                >
                  <MaterialIcon name="delete" size={20} />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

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
            <Button type="submit">{editingId ? "Save Changes" : "Save Entry"}</Button>
          </div>
        </form>
      </Modal>
    </PageIntro>
  );
}
