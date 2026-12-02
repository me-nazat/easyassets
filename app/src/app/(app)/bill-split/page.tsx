"use client";

import { useMemo, useState, type FormEvent } from "react";
import useSWR from "swr";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { formatCurrency } from "@/lib/currency";
import { toIsoDate } from "@/lib/dateUtils";
import { motion } from "framer-motion";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Money } from "@/components/ui/Money";
import { MicroBurst } from "@/components/ui/motion-primitives";
import { MotionListItem } from "@/components/ui/MotionList";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { PeakCheckSeal } from "@/components/ui/PeakSuccess";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Skeleton } from "@/components/ui/Skeleton";
import { SurfaceState } from "@/components/ui/SurfaceState";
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
  const { enabled } = useMotionSafe();
  const { user, currency } = useApp();
  const [title, setTitle] = useState("");
  const [total, setTotal] = useState("2400");
  const [settledBurst, setSettledBurst] = useState<{ id: number; seq: number }>({ id: 0, seq: 0 });
  const [splitMode, setSplitMode] = useState<"equal" | "percentage" | "exact">("equal");
  const [namesRaw, setNamesRaw] = useState("You, Rafiq, Tanvir");
  const [customValues, setCustomValues] = useState<Record<string, string>>({});
  const [savingSplit, setSavingSplit] = useState(false);
  const [loggingShare, setLoggingShare] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const { data, isLoading, error, mutate } = useSWR<{ splits: SplitItem[] }>(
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
    if (!user || savingSplit) return;
    setSavingSplit(true);
    try {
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
    } finally {
      setSavingSplit(false);
    }
  }

  async function handleAddMyShare() {
    if (!user || !computedShares[0] || loggingShare) return;
    setLoggingShare(true);
    try {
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
    } finally {
      setLoggingShare(false);
    }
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
    if (togglingId !== null) return;
    setTogglingId(item.id);
    const nextSettled = !item.settled;
    if (nextSettled) {
      setSettledBurst((prev) => ({ id: item.id, seq: prev.seq + 1 }));
    }
    const prev = data?.splits ?? [];
    await mutate(
      {
        splits: prev.map((sp) => (sp.id === item.id ? { ...sp, settled: nextSettled } : sp)),
      },
      false
    );
    try {
      await apiFetch("/api/bill-splits", {
        method: "PATCH",
        body: JSON.stringify({ id: item.id, settled: nextSettled }),
      });
      mutate();
    } catch (err) {
      await mutate({ splits: prev }, false);
      toast.error(err instanceof Error ? err.message : "Could not update settlement status");
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDelete(id: number) {
    if (deletingId !== null) return;
    setDeletingId(id);
    const prev = data?.splits ?? [];
    await mutate({ splits: prev.filter((sp) => sp.id !== id) }, false);
    try {
      await apiFetch(`/api/bill-splits?id=${id}`, { method: "DELETE" });
      mutate();
    } catch (err) {
      await mutate({ splits: prev }, false);
      toast.error(err instanceof Error ? err.message : "Could not delete bill split");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Collaboration"
          title="Quick Bill Splitter"
          subtitle="Divide shared costs equally, by percentage, or by exact amount."
        />
      </PageSection>

      {!user ? (
        <GuestGuard actionLabel="Sign in to save bill splits and log shares">
          <></>
        </GuestGuard>
      ) : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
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
            <div className="space-y-1">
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
              <div className="grid grid-cols-2 gap-3">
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
              <Button type="submit" loading={savingSplit} disabled={!user} leftIcon={<MaterialIcon name="add" size={20} />}>
                Save Split
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={handleCopySummary}
                leftIcon={<MaterialIcon name="content_copy" size={20} />}
              >
                Copy Summary
              </Button>
              <Button type="button" variant="outline" loading={loggingShare} disabled={!user} onClick={handleAddMyShare}>
                Add as Transaction
              </Button>
            </div>
          </form>
        </Card>

        <Card elevated className="lg:col-span-5 space-y-4">
          <CardHeader title="Live Share Breakdown" subtitle="Proportional shares update live as you edit" />
          <div className="divide-y divide-[var(--ea-divider)]">
            {computedShares.map((s, idx) => {
              const totalShareSum = computedShares.reduce((acc, item) => acc + item.shareAmount, 0);
              const shareRatio = totalShareSum > 0 ? Math.min(1, Math.max(0, s.shareAmount / totalShareSum)) : 0;
              return (
                <div key={s.name} className="py-3 space-y-1.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[var(--ea-ink)]">{s.name}</span>
                    <span className="font-heading text-base font-bold tabular-nums text-[var(--ea-primary-text)]">
                      <Money value={s.shareAmount} currency={currency} />
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-[var(--radius-pill)] bg-[var(--ea-surface-2)]">
                    <motion.div
                      initial={enabled ? { scaleX: 0 } : false}
                      animate={{ scaleX: shareRatio }}
                      transition={enabled ? { ...SPRINGS.smooth, delay: idx * MOTION.stagger.fast } : INSTANT_TRANSITION}
                      style={{ transformOrigin: "left center" }}
                      className="h-full w-full rounded-[var(--radius-pill)] bg-primary"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <SurfaceState
        loading={isLoading && !data}
        error={error}
        isEmpty={(data?.splits ?? []).length === 0}
        onRetry={() => void mutate()}
        skeleton={<Skeleton className="h-36 w-full rounded-[var(--ea-radius-lg)]" />}
        emptyProps={{
          illustration: "ledger",
          title: "No saved splits yet",
          description: "Save a split above to track settled shares or log your portion to your ledger.",
        }}
      >
        <Card>
          <CardHeader title="Saved Splits History" />
          <div className="mt-4 divide-y divide-[var(--ea-divider)]">
            {(data?.splits ?? []).map((sp, idx) => (
              <MotionListItem key={sp.id} index={idx} stagger={MOTION.stagger.fast} layout="position">
                <div className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[var(--ea-ink)]">{sp.title}</span>
                      <Badge tone={sp.settled ? "emerald" : "amber"} className="relative">
                        {sp.settled ? (
                          <span className="inline-flex items-center gap-1">
                            <PeakCheckSeal size={13} show />
                            Settled
                          </span>
                        ) : (
                          "Unsettled"
                        )}
                      </Badge>
                    </div>
                    <p className="text-xs text-[var(--ea-ink-muted)]">
                      {sp.participants.length} participants · {sp.splitMode}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold tabular-nums mr-2">
                      <Money value={sp.total} currency={sp.currency} />
                    </span>
                    <div className="relative inline-flex">
                      <MicroBurst
                        triggerKey={settledBurst.id === sp.id ? settledBurst.seq : 0}
                        tone="emerald"
                        radius={18}
                      />
                      <Button
                        size="sm"
                        variant="secondary"
                        loading={togglingId === sp.id}
                        onClick={() => void toggleSettled(sp)}
                      >
                        {sp.settled ? "Reopen" : "Mark Settled"}
                      </Button>
                    </div>
                    <IconButton
                      label="Delete"
                      loading={deletingId === sp.id}
                      onClick={() => void handleDelete(sp.id)}
                      className="h-8 w-8 text-[var(--ea-ink-muted)] hover:bg-accent-rose/10 hover:text-[var(--ea-rose-text)]"
                    >
                      <MaterialIcon name="delete" size={20} />
                    </IconButton>
                  </div>
                </div>
              </MotionListItem>
            ))}
          </div>
        </Card>
      </SurfaceState>
    </PageIntro>
  );
}
