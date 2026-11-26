"use client";

import { useMemo, useState, type FormEvent } from "react";
import useSWR from "swr";
import {
  BuildingLibraryIcon,
  PencilSquareIcon,
  PlusIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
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
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ea-ink)]">
            Net Worth &amp; Balance Sheet
          </h1>
          <p className="text-sm text-[var(--ea-ink-secondary)]">
            Real-time Assets − Liabilities computation paired with 6-month projected trajectory.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="w-48">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter assets..."
            />
          </div>
          <Button size="sm" onClick={openCreate} leftIcon={<PlusIcon className="h-4 w-4" />}>
            Add Asset / Liability
          </Button>
        </div>
      </div>

      {!user ? (
        <GuestGuard actionLabel="Sign in to track assets, liabilities, and encrypted net-worth snapshots">
          <></>
        </GuestGuard>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Assets"
          value={Math.round(assets * 100) / 100}
          currency={currency}
          deltaTone="emerald"
        />
        <StatCard
          label="Total Liabilities"
          value={Math.round(liabilities * 100) / 100}
          currency={currency}
          deltaTone="rose"
        />
        <StatCard
          label="Total Net Worth"
          value={Math.round((dash?.netWorth ?? assets - liabilities) * 100) / 100}
          currency={currency}
          hint="Liquid accounts + assets − liabilities"
        />
        <StatCard
          label="Month-over-Month Delta"
          value={momDeltaPct}
          suffix="%"
          delta={momDeltaPct >= 0 ? "Growing" : "Contracting"}
          deltaTone={momDeltaPct >= 0 ? "emerald" : "rose"}
          hint="Compared to prior snapshot"
        />
      </div>

      {/* Historical Net Worth + 6M AI Forecast Overlay */}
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

      {items.length === 0 ? (
        <EmptyState
          icon={<BuildingLibraryIcon className="h-6 w-6" />}
          title="No assets or liabilities logged"
          description="Record property, savings bonds, loans, or equity positions."
          actionLabel="Add First Item"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {items.map((item) => (
            <Card key={item.id} className="flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[var(--ea-ink)]">{item.label}</span>
                  <Badge tone={item.kind === "liability" ? "rose" : "emerald"}>{item.kind}</Badge>
                </div>
                <p className="text-xs text-[var(--ea-ink-muted)] mt-1">
                  {item.recordedDate} {item.note ? `· ${item.note}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-heading text-base font-bold tabular-nums mr-1">
                  {formatCurrency(item.amount, item.currency)}
                </span>
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  aria-label="Edit entry"
                  className="rounded-lg p-1.5 text-[var(--ea-ink-muted)] hover:bg-[var(--ea-surface-hover)] hover:text-primary cursor-pointer"
                >
                  <PencilSquareIcon className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(item)}
                  aria-label="Delete"
                  className="rounded-lg p-1.5 text-[var(--ea-ink-muted)] hover:bg-accent-rose/10 hover:text-accent-rose cursor-pointer"
                >
                  <TrashIcon className="h-4 w-4" />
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
    </div>
  );
}
