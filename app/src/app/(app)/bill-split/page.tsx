"use client";

import { useMemo, useState, type FormEvent } from "react";
import useSWR from "swr";
import { ClipboardDocumentIcon, PlusIcon, TrashIcon } from "@heroicons/react/24/outline";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { formatCurrency } from "@/lib/currency";
import { toIsoDate } from "@/lib/dateUtils";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { toast } from "@/components/ui/Toast";

interface SplitItem {
  id: number;
  title: string;
  total: number;
  currency: string;
  splitMode: "equal" | "percentage" | "exact";
  participants: Array<{ name: string; shareAmount: number }>;
  settled: boolean;
}

export default function BillSplitPage() {
  const { user, currency } = useApp();
  const [title, setTitle] = useState("");
  const [total, setTotal] = useState("2400");
  const [splitMode, setSplitMode] = useState<"equal" | "percentage" | "exact">("equal");
  const [namesRaw, setNamesRaw] = useState("You, Rafiq, Tanvir");
  const [customValues, setCustomValues] = useState<Record<string, string>>({});

  const { data, mutate } = useSWR<{ splits: SplitItem[] }>(
    user ? "/api/bill-splits" : null
  );

  const names = useMemo(
    () =>
      namesRaw
        .split(",")
        .map((n) => n.trim())
        .filter(Boolean)
        .slice(0, 10),
    [namesRaw]
  );

  const computedShares = useMemo(() => {
    const totalNum = Math.max(0, Number(total) || 0);
    if (names.length === 0) return [];
    if (splitMode === "equal") {
      const share = Math.round((totalNum / names.length) * 100) / 100;
      return names.map((name) => ({ name, shareAmount: share }));
    }
    if (splitMode === "percentage") {
      return names.map((name) => {
        const pct = Number(customValues[name] ?? (100 / names.length).toFixed(1)) || 0;
        return { name, shareAmount: Math.round(((totalNum * pct) / 100) * 100) / 100 };
      });
    }
    return names.map((name) => ({
      name,
      shareAmount: Number(customValues[name] ?? 0) || 0,
    }));
  }, [names, total, splitMode, customValues]);

  async function handleSaveSplit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    await apiFetch("/api/bill-splits", {
      method: "POST",
      body: JSON.stringify({
        title: title || "Shared Bill",
        total: Number(total) || 0,
        currency,
        splitMode,
        participants: computedShares,
      }),
    });
    toast.success("Bill split saved");
    setTitle("");
    mutate();
  }

  async function handleAddMyShare() {
    if (!user || !computedShares[0]) return;
    await apiFetch("/api/transactions", {
      method: "POST",
      body: JSON.stringify({
        type: "expense",
        amount: computedShares[0].shareAmount,
        currency,
        category: "Food",
        description: title || "Bill Split Share",
        date: toIsoDate(),
      }),
    });
    toast.success("Your share logged as an expense");
  }

  function handleCopySummary() {
    const lines = [
      `EasyAssets Split: ${title || "Shared Bill"} (${formatCurrency(Number(total) || 0, currency)})`,
      ...computedShares.map((s) => `- ${s.name}: ${formatCurrency(s.shareAmount, currency)}`),
    ];
    navigator.clipboard.writeText(lines.join("\n"));
    toast.success("Summary copied to clipboard");
  }

  async function toggleSettled(item: SplitItem) {
    await apiFetch("/api/bill-splits", {
      method: "PATCH",
      body: JSON.stringify({ id: item.id, settled: !item.settled }),
    });
    mutate();
  }

  async function handleDelete(id: number) {
    await apiFetch(`/api/bill-splits?id=${id}`, { method: "DELETE" });
    mutate();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ea-ink)]">
          Quick Bill Splitter
        </h1>
        <p className="text-sm text-[var(--ea-ink-secondary)]">
          Split bills equally, by percentage, or by exact amount — copy to chat or log your share in one tap.
        </p>
      </div>

      {!user ? (
        <GuestGuard actionLabel="Sign in to save bill splits and log shares">
          <></>
        </GuestGuard>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <form onSubmit={handleSaveSplit} className="space-y-4">
            <Input
              label="Bill Description"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Dinner at Dhanmondi"
            />
            <Input
              label={`Total Amount (${currency})`}
              type="number"
              min="1"
              step="0.01"
              value={total}
              onChange={(e) => setTotal(e.target.value)}
            />
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[var(--ea-ink-secondary)]">
                Split Mode
              </span>
              <SegmentedControl
                layoutId="split-mode"
                value={splitMode}
                onChange={setSplitMode}
                options={[
                  { value: "equal", label: "Equal" },
                  { value: "percentage", label: "Percentage" },
                  { value: "exact", label: "Exact" },
                ]}
              />
            </div>
            <Input
              label="Participants (comma-separated, up to 10)"
              value={namesRaw}
              onChange={(e) => setNamesRaw(e.target.value)}
            />
            {splitMode !== "equal" && (
              <div className="grid grid-cols-2 gap-2">
                {names.map((name) => (
                  <Input
                    key={name}
                    label={`${name} (${splitMode === "percentage" ? "%" : currency})`}
                    type="number"
                    value={customValues[name] ?? ""}
                    onChange={(e) =>
                      setCustomValues((prev) => ({ ...prev, [name]: e.target.value }))
                    }
                  />
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-2">
              <Button type="submit" disabled={!user} leftIcon={<PlusIcon className="h-4 w-4" />}>
                Save Split
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={handleCopySummary}
                leftIcon={<ClipboardDocumentIcon className="h-4 w-4" />}
              >
                Copy Summary
              </Button>
              <Button type="button" variant="outline" disabled={!user} onClick={handleAddMyShare}>
                Add as Transaction
              </Button>
            </div>
          </form>
        </Card>

        <Card className="lg:col-span-6 space-y-4">
          <CardHeader title="Live Share Breakdown" subtitle="Updates instantly as you edit" />
          <div className="divide-y divide-[var(--ea-border)]">
            {computedShares.map((s) => (
              <div key={s.name} className="flex items-center justify-between py-3 text-sm">
                <span className="font-medium text-[var(--ea-ink)]">{s.name}</span>
                <span className="font-heading text-base font-bold tabular-nums text-primary">
                  {formatCurrency(s.shareAmount, currency)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {(data?.splits ?? []).length > 0 ? (
        <Card>
          <CardHeader title="Saved Splits History" />
          <div className="mt-4 divide-y divide-[var(--ea-border)]">
            {(data?.splits ?? []).map((sp) => (
              <div key={sp.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[var(--ea-ink)]">{sp.title}</span>
                    <Badge tone={sp.settled ? "emerald" : "amber"}>
                      {sp.settled ? "Settled" : "Unsettled"}
                    </Badge>
                  </div>
                  <p className="text-xs text-[var(--ea-ink-muted)]">
                    {sp.participants.length} participants · {sp.splitMode}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold tabular-nums mr-2">
                    {formatCurrency(sp.total, sp.currency)}
                  </span>
                  <Button size="sm" variant="secondary" onClick={() => toggleSettled(sp)}>
                    {sp.settled ? "Reopen" : "Mark Settled"}
                  </Button>
                  <button
                    type="button"
                    onClick={() => handleDelete(sp.id)}
                    aria-label="Delete"
                    className="text-accent-rose cursor-pointer"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  );
}
