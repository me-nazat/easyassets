"use client";

import { useState, type FormEvent } from "react";
import useSWR from "swr";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { computePercentDelta, deltaSemantics } from "@/lib/finance-math";
import { MOTION } from "@/lib/motion";
import { FollowThrough, MotionRouteReveal, SolidSurface } from "@/components/motion";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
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

interface HoldingItem {
  id: number;
  assetType: string;
  ticker: string;
  name: string;
  quantity: number;
  avgCost: number;
  currentPrice: number;
  currency: string;
}

export default function InvestmentsPage() {
  const { user, currency } = useApp();
  const [open, setOpen] = useState(false);
  const [assetType, setAssetType] = useState<"stock" | "etf" | "crypto" | "bond" | "mutual_fund" | "other">("etf");
  const [ticker, setTicker] = useState("");
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [avgCost, setAvgCost] = useState("");
  const [currentPrice, setCurrentPrice] = useState("");
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const { data, isLoading, error, mutate } = useSWR<{ holdings: HoldingItem[] }>(
    user ? "/api/investments" : null
  );

  const holdings = data?.holdings ?? [];
  const totalValue = holdings.reduce((s, h) => s + h.quantity * h.currentPrice, 0);
  const totalCost = holdings.reduce((s, h) => s + h.quantity * h.avgCost, 0);
  const gain = totalValue - totalCost;

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    try {
      await apiFetch("/api/investments", {
        method: "POST",
        body: JSON.stringify({
          assetType,
          ticker,
          name,
          quantity: Number(quantity),
          avgCost: Number(avgCost),
          currentPrice: Number(currentPrice || avgCost),
          currency,
        }),
      });
      toast.success("Holding added");
      setTicker("");
      setName("");
      setQuantity("");
      setAvgCost("");
      setCurrentPrice("");
      setOpen(false);
      mutate();
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(id: number) {
    if (deletingId !== null) return;
    setDeletingId(id);
    const prev = data?.holdings ?? [];
    await mutate({ holdings: prev.filter((h) => h.id !== id) }, false);
    try {
      await apiFetch(`/api/investments?id=${id}`, { method: "DELETE" });
      mutate();
    } catch {
      await mutate({ holdings: prev }, false);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Wealth & Planning"
          title="Investment Portfolio"
          subtitle="Track equities, ETFs, Sukuk, mutual funds, and unrealized returns."
          actions={
            <Button
              size="sm"
              sheen
              onClick={() => setOpen(true)}
              leftIcon={<MaterialIcon name="add" size={20} />}
            >
              Add Holding
            </Button>
          }
        />
      </PageSection>

      {!user ? (
        <GuestGuard actionLabel="Sign in to track investment holdings and cost basis">
          <></>
        </GuestGuard>
      ) : null}

      <MotionRouteReveal principle="staggering">
        <PageSection stage="kpi" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <SolidSurface className="lg:col-span-6">
            <StatCard
              featured
              label="Portfolio Value"
              value={totalValue}
              currency={currency}
              delta={`${holdings.length} holdings`}
              deltaTone="primary"
              icon={<MaterialIcon name="work" size={20} />}
            />
          </SolidSurface>
          <FollowThrough delayMs={70} className="lg:col-span-3">
            <StatCard label="Cost Basis" value={totalCost} currency={currency} deltaTone="neutral" />
          </FollowThrough>
          {(() => {
            const gainPct = computePercentDelta(totalValue, totalCost);
            const sem = deltaSemantics("networth", gainPct, "cost basis");
            return (
              <FollowThrough delayMs={105} className="lg:col-span-3">
                <StatCard
                  label="Unrealized Gain/Loss"
                  value={gain}
                  currency={currency}
                  delta={totalCost > 0 ? sem.formattedPct : "0%"}
                  deltaTone={totalCost > 0 ? sem.tone : "neutral"}
                  deltaArrow={sem.arrow}
                  deltaTitle={sem.title}
                />
              </FollowThrough>
            );
          })()}
        </PageSection>
      </MotionRouteReveal>

      <SurfaceState
        loading={isLoading && !data}
        error={error}
        isEmpty={holdings.length === 0}
        onRetry={() => void mutate()}
        skeleton={
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Skeleton className="h-32 w-full rounded-[var(--ea-radius-lg)]" />
            <Skeleton className="h-32 w-full rounded-[var(--ea-radius-lg)]" />
          </div>
        }
        emptyProps={{
          illustration: "investments",
          icon: <MaterialIcon name="work" size={20} />,
          title: "No holdings added",
          description: "Record stock, ETF, bond, or crypto positions to monitor returns.",
          actionLabel: "Add First Holding",
          onAction: () => setOpen(true),
        }}
      >
        <MotionList className="grid grid-cols-1 gap-5 md:grid-cols-12" stagger={MOTION.stagger.cards} layout="position">
          {holdings.map((h, idx) => {
            const val = h.quantity * h.currentPrice;
            const pnl = val - h.quantity * h.avgCost;
            const span = idx === 0 && holdings.length > 1 ? "md:col-span-7" : idx === 1 ? "md:col-span-5" : "md:col-span-6";
            return (
              <MotionListItem key={h.id} index={idx} stagger={MOTION.stagger.cards} layout="position" className={span}>
                <Card tier={idx === 0 ? "hero" : "standard"} className="space-y-2.5 h-full">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-heading text-base font-semibold text-[var(--ea-ink)]">
                          {h.ticker}
                        </span>
                        <Badge tone="primary">{h.assetType}</Badge>
                      </div>
                      <p className="text-xs text-[var(--ea-ink-secondary)]">{h.name}</p>
                    </div>
                    <IconButton
                      label="Delete holding"
                      loading={deletingId === h.id}
                      onClick={() => void handleDelete(h.id)}
                      className="h-8 w-8 text-[var(--ea-ink-muted)] hover:bg-accent-rose/10 hover:text-[var(--ea-rose-text)]"
                    >
                      <MaterialIcon name="delete" size={20} />
                    </IconButton>
                  </div>
                  <div className="flex items-baseline justify-between pt-2">
                    <span className="font-heading text-xl font-bold tabular-nums">
                      <Money value={val} currency={h.currency} />
                    </span>
                    <Badge tone={pnl >= 0 ? "emerald" : "rose"}>
                      <Money value={pnl} currency={h.currency} showSign />
                    </Badge>
                  </div>
                  <p className="text-xs text-[var(--ea-ink-muted)] tabular-nums">
                    {h.quantity} units @ avg <Money value={h.avgCost} currency={h.currency} />
                  </p>
                </Card>
              </MotionListItem>
            );
          })}
        </MotionList>
      </SurfaceState>

      <Modal open={open} onClose={() => setOpen(false)} title="Add Investment Position">
        <form onSubmit={handleCreate} className="space-y-4">
          <Select
            label="Asset Type"
            value={assetType}
            onChange={(e) => setAssetType(e.target.value as typeof assetType)}
            options={[
              { value: "stock", label: "Stock" },
              { value: "etf", label: "ETF" },
              { value: "mutual_fund", label: "Mutual Fund" },
              { value: "bond", label: "Bond / Treasury" },
              { value: "crypto", label: "Crypto" },
              { value: "other", label: "Other" },
            ]}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Ticker" required value={ticker} onChange={(e) => setTicker(e.target.value)} placeholder="VOO" />
            <Input label="Name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Vanguard S&P 500" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input label="Qty" type="number" step="0.001" required value={quantity} onChange={(e) => setQuantity(e.target.value)} />
            <Input label="Avg Cost" type="number" step="0.01" required value={avgCost} onChange={(e) => setAvgCost(e.target.value)} />
            <Input label="Current" type="number" step="0.01" value={currentPrice} onChange={(e) => setCurrentPrice(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={creating}>Add Holding</Button>
          </div>
        </form>
      </Modal>
    </PageIntro>
  );
}
