"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import useSWR from "swr";
import { apiFetch } from "@/lib/client-api";
import { formatCurrency } from "@/lib/currency";
import { toIsoDate } from "@/lib/dateUtils";
import { TourExpenseDoughnutChartJs } from "@/components/charts/WealthCharts";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Select } from "@/components/ui/Select";
import { Tabs } from "@/components/ui/Tabs";
import { toast } from "@/components/ui/Toast";

interface TourDetailPayload {
  tour: { id: number; name: string; destination: string; currency: string; inviteCode: string; budget: number };
  participants: Array<{ id: number; name: string }>;
  spendings: Array<{ id: number; amount: number; category: string; description: string; date: string; paidByParticipantId: number }>;
  itinerary: Array<{ id: number; day: number; groupTitle: string; time: string; timeEnd: string | null; title: string; location: string; costDisplay: string }>;
  checklist: Array<{ id: number; name: string; category: string; assignedTo: string; completed: boolean }>;
  balances: Array<{ participantId: number; name: string; paid: number; netPaid: number }>;
  settlements: Array<{ from: string; to: string; amount: number }>;
}

export default function TourDetailPage() {
  const params = useParams<{ id: string }>();
  const tourId = params.id;
  const [tab, setTab] = useState<"expenses" | "itinerary" | "checklist" | "settlements">("expenses");

  const { data, mutate } = useSWR<TourDetailPayload>(`/api/tours/${tourId}`);

  // Real-time SSE Sync
  useEffect(() => {
    const es = new EventSource(`/api/tours/${tourId}/sync`);
    es.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data) as { type?: string };
        if (msg.type && msg.type !== "connected") {
          mutate();
        }
      } catch {
        // Ignore heartbeat
      }
    };
    return () => es.close();
  }, [tourId, mutate]);

  // Forms
  const [spAmount, setSpAmount] = useState("");
  const [spDesc, setSpDesc] = useState("");
  const [spCat, setSpCat] = useState("Food");
  const [spPayer, setSpPayer] = useState("");

  const [itTitle, setItTitle] = useState("");
  const [itGroup, setItGroup] = useState("Day 1");
  const [itTime, setItTime] = useState("09:00");
  const [itCostRange, setItCostRange] = useState("250-300");

  const [chkName, setChkName] = useState("");
  const [chkCat, setChkCat] = useState("Documents");

  if (!data) {
    return <Card className="p-8 text-sm text-[var(--ea-ink-muted)]">Loading trip workspace...</Card>;
  }

  const { tour, participants, spendings, itinerary, checklist, balances, settlements } = data;
  const totalSpent = spendings.reduce((s, sp) => s + sp.amount, 0);
  const packedCount = checklist.filter((c) => c.completed).length;

  const byCategory = Object.entries(
    spendings.reduce<Record<string, number>>((acc, s) => {
      acc[s.category] = (acc[s.category] ?? 0) + s.amount;
      return acc;
    }, {})
  ).map(([label, value]) => ({ label, value }));

  async function addSpending(e: FormEvent) {
    e.preventDefault();
    const payerId = Number(spPayer) || participants[0]?.id;
    if (!payerId) return;
    await apiFetch(`/api/tours/${tourId}`, {
      method: "POST",
      body: JSON.stringify({
        action: "add_spending",
        paidByParticipantId: payerId,
        amount: Number(spAmount),
        category: spCat,
        description: spDesc,
        date: toIsoDate(),
      }),
    });
    setSpAmount("");
    setSpDesc("");
    toast.success("Expense added");
    mutate();
  }

  async function addItinerary(e: FormEvent) {
    e.preventDefault();
    await apiFetch(`/api/tours/${tourId}`, {
      method: "POST",
      body: JSON.stringify({
        action: "add_itinerary",
        day: 1,
        groupTitle: itGroup,
        time: itTime,
        title: itTitle,
        costDisplay: itCostRange,
      }),
    });
    setItTitle("");
    toast.success("Itinerary step added");
    mutate();
  }

  async function addChecklistItem(e: FormEvent) {
    e.preventDefault();
    await apiFetch(`/api/tours/${tourId}`, {
      method: "POST",
      body: JSON.stringify({
        action: "add_checklist",
        name: chkName,
        category: chkCat,
        assignedTo: "Everyone",
      }),
    });
    setChkName("");
    mutate();
  }

  async function generateEssentials() {
    const essentials = [
      { name: "National ID / Passport", category: "Documents" },
      { name: "Power Bank & Cables", category: "Electronics" },
      { name: "First Aid & Medications", category: "Toiletries" },
      { name: "Weather-ready Jacket", category: "Clothing" },
    ];
    for (const item of essentials) {
      await apiFetch(`/api/tours/${tourId}`, {
        method: "POST",
        body: JSON.stringify({ action: "add_checklist", ...item, assignedTo: "Everyone" }),
      });
    }
    toast.success("Essentials generated");
    mutate();
  }

  async function toggleChecklist(itemId: number, completed: boolean) {
    await apiFetch(`/api/tours/${tourId}`, {
      method: "POST",
      body: JSON.stringify({ action: "toggle_checklist", itemId, completed }),
    });
    mutate();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[var(--ea-ink)]">
              {tour.name}
            </h1>
            <Badge tone="emerald">Live SSE Sync</Badge>
          </div>
          <p className="text-xs text-[var(--ea-ink-muted)] mt-1">
            {tour.destination} · Spent {formatCurrency(totalSpent, tour.currency)} /{" "}
            {formatCurrency(tour.budget, tour.currency)} · Invite:{" "}
            <span className="font-mono font-semibold">{tour.inviteCode}</span>
          </p>
        </div>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            navigator.clipboard.writeText(`${window.location.origin}/tours/join/${tour.inviteCode}`);
            toast.success("Invite link copied");
          }}
        >
          Copy Invite Link
        </Button>
      </div>

      <Tabs
        layoutId="tour-tabs"
        value={tab}
        onChange={setTab}
        items={[
          { id: "expenses", label: "Expenses", badge: spendings.length },
          { id: "itinerary", label: "Itinerary", badge: itinerary.length },
          { id: "checklist", label: "Checklist", badge: `${packedCount}/${checklist.length}` },
          { id: "settlements", label: "Settlements", badge: settlements.length },
        ]}
      />

      {tab === "expenses" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader title="Log Shared Cost" />
            <form onSubmit={addSpending} className="mt-4 space-y-3">
              <Select
                label="Paid By"
                value={spPayer || String(participants[0]?.id ?? "")}
                onChange={(e) => setSpPayer(e.target.value)}
                options={participants.map((p) => ({ value: String(p.id), label: p.name }))}
              />
              <Input label="Amount" type="number" step="0.01" required value={spAmount} onChange={(e) => setSpAmount(e.target.value)} />
              <Input label="Category" value={spCat} onChange={(e) => setSpCat(e.target.value)} />
              <Input label="Description" value={spDesc} onChange={(e) => setSpDesc(e.target.value)} />
              <Button type="submit" className="w-full">Add Trip Expense</Button>
            </form>
          </Card>
          <Card className="lg:col-span-7 space-y-4">
            <CardHeader title="Category Distribution" />
            {byCategory.length > 0 ? (
              <TourExpenseDoughnutChartJs items={byCategory} />
            ) : (
              <p className="text-xs text-[var(--ea-ink-muted)]">No trip expenses yet.</p>
            )}
            <div className="divide-y divide-[var(--ea-border)]">
              {spendings.map((s) => (
                <div key={s.id} className="flex justify-between py-2.5 text-sm">
                  <span>{s.description || s.category}</span>
                  <span className="font-bold tabular-nums">{formatCurrency(s.amount, tour.currency)}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === "itinerary" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-4">
            <CardHeader title="Add Activity" />
            <form onSubmit={addItinerary} className="mt-4 space-y-3">
              <Input label="Group / Segment" value={itGroup} onChange={(e) => setItGroup(e.target.value)} />
              <Input label="Time" value={itTime} onChange={(e) => setItTime(e.target.value)} />
              <Input label="Activity Title" required value={itTitle} onChange={(e) => setItTitle(e.target.value)} />
              <Input label="Est. Cost Range" value={itCostRange} onChange={(e) => setItCostRange(e.target.value)} />
              <Button type="submit" className="w-full">Add to Itinerary</Button>
            </form>
          </Card>
          <Card className="lg:col-span-8 space-y-3">
            <CardHeader title="Trip Timeline" />
            {itinerary.map((item) => (
              <div key={item.id} className="flex items-center justify-between rounded-xl border border-[var(--ea-border)] p-3 text-sm">
                <div>
                  <Badge tone="primary">{item.groupTitle}</Badge>
                  <p className="font-semibold text-[var(--ea-ink)] mt-1">{item.title}</p>
                  <p className="text-xs text-[var(--ea-ink-muted)]">{item.time}</p>
                </div>
                {item.costDisplay ? (
                  <Badge tone="emerald">Est. {item.costDisplay}</Badge>
                ) : null}
              </div>
            ))}
          </Card>
        </div>
      )}

      {tab === "checklist" && (
        <Card className="space-y-4">
          <CardHeader
            title="Group Packing Checklist"
            action={
              <Button size="sm" variant="secondary" onClick={generateEssentials}>
                Generate Essentials
              </Button>
            }
          />
          <ProgressBar value={packedCount} max={Math.max(1, checklist.length)} showLabel />
          <form onSubmit={addChecklistItem} className="flex flex-wrap gap-2">
            <Input value={chkName} onChange={(e) => setChkName(e.target.value)} placeholder="Item name..." required />
            <Input value={chkCat} onChange={(e) => setChkCat(e.target.value)} placeholder="Category" />
            <Button type="submit">Add Item</Button>
          </form>
          <div className="divide-y divide-[var(--ea-border)]">
            {checklist.map((item) => (
              <label key={item.id} className="flex items-center justify-between py-2.5 text-sm cursor-pointer">
                <span className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={item.completed}
                    onChange={(e) => toggleChecklist(item.id, e.target.checked)}
                    className="h-4 w-4 accent-primary"
                  />
                  <span className={item.completed ? "line-through text-[var(--ea-ink-muted)]" : ""}>
                    {item.name}
                  </span>
                </span>
                <Badge tone="neutral">{item.category}</Badge>
              </label>
            ))}
          </div>
        </Card>
      )}

      {tab === "settlements" && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Card className="space-y-3">
            <CardHeader title="Participant Balances" />
            {balances.map((b) => (
              <div key={b.participantId} className="flex justify-between py-2 text-sm border-b border-[var(--ea-border)]">
                <span>{b.name}</span>
                <span className={b.netPaid >= 0 ? "text-accent-emerald font-bold tabular-nums" : "text-accent-rose font-bold tabular-nums"}>
                  {formatCurrency(b.netPaid, tour.currency, { showSign: true })}
                </span>
              </div>
            ))}
          </Card>
          <Card className="space-y-3">
            <CardHeader title="Minimal Settlement Transfers" />
            {settlements.length === 0 ? (
              <p className="text-xs text-[var(--ea-ink-muted)]">All balances are settled.</p>
            ) : (
              settlements.map((s, i) => (
                <div key={i} className="flex items-center justify-between rounded-xl border border-[var(--ea-border)] p-3 text-sm">
                  <span>
                    <strong>{s.from}</strong> → <strong>{s.to}</strong>
                  </span>
                  <span className="font-bold tabular-nums text-primary">
                    {formatCurrency(s.amount, tour.currency)}
                  </span>
                </div>
              ))
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
