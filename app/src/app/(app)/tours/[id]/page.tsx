"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import useSWR from "swr";
import { motion } from "framer-motion";
import { apiFetch } from "@/lib/client-api";
import { toIsoDate } from "@/lib/dateUtils";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { CategoryAllocationDonut } from "@/components/charts/WealthCharts";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Money } from "@/components/ui/Money";
import { MotionListItem, MotionTabPanel } from "@/components/ui/MotionList";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { PeakCompletionBanner } from "@/components/ui/PeakSuccess";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Select } from "@/components/ui/Select";
import { RouteSkeleton } from "@/components/ui/Skeleton";
import { SurfaceErrorState } from "@/components/ui/SurfaceState";
import { Tabs } from "@/components/ui/Tabs";
import { toast } from "@/components/ui/Toast";

interface ItineraryItem {
  id: number;
  day: number;
  groupTitle: string;
  time: string;
  timeEnd: string | null;
  title: string;
  location: string;
  type: string;
  costDisplay: string;
}

interface TourDetailPayload {
  tour: { id: number; name: string; destination: string; currency: string; inviteCode: string; budget: number };
  participants: Array<{ id: number; name: string }>;
  spendings: Array<{ id: number; amount: number; category: string; description: string; date: string; paidByParticipantId: number }>;
  itinerary: ItineraryItem[];
  checklist: Array<{ id: number; name: string; category: string; assignedTo: string; completed: boolean }>;
  balances: Array<{ participantId: number; name: string; paid: number; netPaid: number }>;
  settlements: Array<{ from: string; to: string; amount: number }>;
}

function ActivityTypeIcon({ type }: { type: string }) {
  if (type === "flight") return <MaterialIcon name="flight" size={20} className="text-[var(--ea-primary-text)]" />;
  if (type === "hotel") return <MaterialIcon name="hotel" size={20} className="text-[var(--ea-emerald-text)]" />;
  if (type === "transport") return <MaterialIcon name="directions_car" size={20} className="text-[var(--ea-amber-text)]" />;
  if (type === "food") return <MaterialIcon name="restaurant" size={20} className="text-[var(--ea-rose-text)]" />;
  return <MaterialIcon name="event" size={20} className="text-[var(--ea-primary-text)]" />;
}

const TOUR_TABS = ["expenses", "itinerary", "checklist", "settlements"] as const;

export default function TourDetailPage() {
  const params = useParams<{ id: string }>();
  const { enabled } = useMotionSafe();
  const tourId = params.id;
  const [tab, setTab] = useState<(typeof TOUR_TABS)[number]>("expenses");
  const [tabDir, setTabDir] = useState<1 | -1>(1);
  const [submittingAction, setSubmittingAction] = useState<
    "spending" | "itinerary" | "edit" | "checklist" | "essentials" | null
  >(null);

  const { data, isLoading, error, mutate } = useSWR<TourDetailPayload>(`/api/tours/${tourId}`);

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
  const [itType, setItType] = useState("activity");
  const [itTime, setItTime] = useState("09:00");
  const [itTimeEnd, setItTimeEnd] = useState("");
  const [itCostRange, setItCostRange] = useState("250 – 300");

  // Itinerary inline editing & 5-per-group expand state
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [editItem, setEditItem] = useState<ItineraryItem | null>(null);

  const [chkName, setChkName] = useState("");
  const [chkCat, setChkCat] = useState("Documents");

  if (error) {
    return (
      <SurfaceErrorState
        message={error instanceof Error ? error.message : "Could not load trip workspace"}
        onRetry={() => void mutate()}
      />
    );
  }

  if (isLoading || !data) {
    return <RouteSkeleton preset="kpis-table" />;
  }

  const { tour, participants, spendings, itinerary, checklist, balances, settlements } = data;
  const totalSpent = spendings.reduce((s, sp) => s + sp.amount, 0);
  const packedCount = checklist.filter((c) => c.completed).length;

  const existingGroups = Array.from(new Set(itinerary.map((i) => i.groupTitle)));
  const groupedItinerary = existingGroups.map((g) => ({
    groupTitle: g,
    items: itinerary.filter((i) => i.groupTitle === g),
  }));

  const byCategory = Object.entries(
    spendings.reduce<Record<string, number>>((acc, s) => {
      acc[s.category] = (acc[s.category] ?? 0) + s.amount;
      return acc;
    }, {})
  ).map(([category, amount]) => ({
    category,
    amount,
    share: totalSpent > 0 ? Math.round((amount / totalSpent) * 1000) / 10 : 0,
  }));

  async function addSpending(e: FormEvent) {
    e.preventDefault();
    const payerId = Number(spPayer) || participants[0]?.id;
    if (!payerId || submittingAction) return;
    setSubmittingAction("spending");
    try {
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
    } finally {
      setSubmittingAction(null);
    }
  }

  async function addItinerary(e: FormEvent) {
    e.preventDefault();
    if (submittingAction) return;
    setSubmittingAction("itinerary");
    try {
      await apiFetch(`/api/tours/${tourId}`, {
        method: "POST",
        body: JSON.stringify({
          action: "add_itinerary",
          day: 1,
          groupTitle: itGroup,
          type: itType,
          time: itTime,
          timeEnd: itTimeEnd.trim() || null,
          title: itTitle,
          costDisplay: itCostRange,
        }),
      });
      setItTitle("");
      toast.success("Itinerary step added");
      mutate();
    } finally {
      setSubmittingAction(null);
    }
  }

  async function saveEditedItinerary(e: FormEvent) {
    e.preventDefault();
    if (!editItem || submittingAction) return;
    setSubmittingAction("edit");
    try {
      await apiFetch(`/api/tours/${tourId}`, {
        method: "POST",
        body: JSON.stringify({
          action: "update_itinerary",
          itemId: editItem.id,
          groupTitle: editItem.groupTitle,
          type: editItem.type,
          time: editItem.time,
          timeEnd: editItem.timeEnd || null,
          title: editItem.title,
          costDisplay: editItem.costDisplay,
        }),
      });
      setEditItem(null);
      toast.success("Itinerary step updated");
      mutate();
    } finally {
      setSubmittingAction(null);
    }
  }

  async function addChecklistItem(e: FormEvent) {
    e.preventDefault();
    if (submittingAction) return;
    setSubmittingAction("checklist");
    try {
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
    } finally {
      setSubmittingAction(null);
    }
  }

  async function generateEssentials() {
    if (submittingAction) return;
    setSubmittingAction("essentials");
    try {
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
    } finally {
      setSubmittingAction(null);
    }
  }

  async function toggleChecklist(itemId: number, completed: boolean) {
    await apiFetch(`/api/tours/${tourId}`, {
      method: "POST",
      body: JSON.stringify({ action: "toggle_checklist", itemId, completed }),
    });
    mutate();
  }

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Group Trip"
          title={tour.name}
          badge={<Badge dot tone="emerald">Live SSE Sync</Badge>}
          subtitle={
            <span>
              {tour.destination} · Spent <Money value={totalSpent} currency={tour.currency} /> /{" "}
              <Money value={tour.budget} currency={tour.currency} /> · Invite:{" "}
              <span className="font-mono font-semibold text-[var(--ea-ink)]">{tour.inviteCode}</span>
            </span>
          }
          actions={
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<MaterialIcon name="content_copy" size={20} />}
              onClick={() => {
                navigator.clipboard.writeText(`${window.location.origin}/tours/join/${tour.inviteCode}`);
                toast.success("Invite link copied");
              }}
            >
              Copy Invite Link
            </Button>
          }
        />
      </PageSection>

      <Tabs
        layoutId="tour-tabs"
        value={tab}
        onChange={(next) => {
          setTabDir(TOUR_TABS.indexOf(next) >= TOUR_TABS.indexOf(tab) ? 1 : -1);
          setTab(next);
        }}
        items={[
          { id: "expenses", label: "Expenses", badge: spendings.length },
          { id: "itinerary", label: "Itinerary", badge: itinerary.length },
          { id: "checklist", label: "Checklist", badge: `${packedCount}/${checklist.length}` },
          { id: "settlements", label: "Settlements", badge: settlements.length },
        ]}
      />

      <MotionTabPanel panelKey={tab} direction={tabDir}>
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
              <Button type="submit" className="w-full" loading={submittingAction === "spending"}>
                Add Trip Expense
              </Button>
            </form>
          </Card>
          <Card className="lg:col-span-7 space-y-4">
            <CardHeader title="Category Distribution" />
            <CategoryAllocationDonut data={byCategory} currency={tour.currency} />
            <div className="divide-y divide-[var(--ea-border)]">
              {spendings.map((s, idx) => (
                <MotionListItem key={s.id} index={idx} stagger={MOTION.stagger.divergingBar} layout="position">
                  <div className="flex justify-between py-2.5 text-sm">
                    <span>{s.description || s.category}</span>
                    <span className="font-bold tabular-nums"><Money value={s.amount} currency={tour.currency} /></span>
                  </div>
                </MotionListItem>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === "itinerary" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-4 h-fit">
            <CardHeader title="Add Activity" />
            <form onSubmit={addItinerary} className="mt-4 space-y-3">
              <div>
                <Input
                  label="Group / Segment"
                  list="ea-tour-groups"
                  value={itGroup}
                  onChange={(e) => setItGroup(e.target.value)}
                />
                <datalist id="ea-tour-groups">
                  {existingGroups.map((g) => (
                    <option key={g} value={g} />
                  ))}
                </datalist>
              </div>
              <Select
                label="Activity Type"
                value={itType}
                onChange={(e) => setItType(e.target.value)}
                options={[
                  { value: "flight", label: "Flight" },
                  { value: "hotel", label: "Hotel / Stay" },
                  { value: "food", label: "Food & Dining" },
                  { value: "transport", label: "Transport" },
                  { value: "activity", label: "Activity" },
                ]}
              />
              <div className="grid grid-cols-2 gap-2">
                <Input label="Start Time" value={itTime} onChange={(e) => setItTime(e.target.value)} />
                <Input label="End Time (Opt)" placeholder="12:00" value={itTimeEnd} onChange={(e) => setItTimeEnd(e.target.value)} />
              </div>
              <Input label="Activity Title" required value={itTitle} onChange={(e) => setItTitle(e.target.value)} />
              <Input label="Est. Cost Range" value={itCostRange} onChange={(e) => setItCostRange(e.target.value)} />
              <Button type="submit" className="w-full" loading={submittingAction === "itinerary"}>
                Add to Itinerary
              </Button>
            </form>
          </Card>

          <div className="lg:col-span-8 space-y-4">
            {groupedItinerary.length === 0 ? (
              <Card className="p-6 text-xs text-[var(--ea-ink-muted)]">No itinerary segments added yet.</Card>
            ) : (
              groupedItinerary.map((grp) => {
                const expanded = expandedGroups[grp.groupTitle] ?? false;
                const visible = expanded ? grp.items : grp.items.slice(0, 5);
                return (
                  <Card key={grp.groupTitle} className="space-y-3">
                    <CardHeader
                      title={grp.groupTitle}
                      subtitle={`${grp.items.length} scheduled stop(s)`}
                      action={<Badge tone="primary">{grp.groupTitle}</Badge>}
                    />
                    <div className="relative pl-4 space-y-2.5">
                      <motion.span
                        aria-hidden="true"
                        initial={enabled ? { scaleY: 0 } : false}
                        whileInView={{ scaleY: 1 }}
                        viewport={{ once: true }}
                        transition={enabled ? SPRINGS.smooth : INSTANT_TRANSITION}
                        style={{ transformOrigin: "top center" }}
                        className="absolute left-1 top-2 bottom-2 w-0.5 rounded-full bg-primary/35"
                      />
                      {visible.map((item, idx) =>
                        editItem?.id === item.id ? (
                            <form key={item.id} onSubmit={saveEditedItinerary} className="rounded-[var(--ea-radius-md)] border border-primary/40 bg-[var(--ea-surface-2)]/60 p-3 space-y-2">
                            <div className="grid grid-cols-2 gap-2">
                              <Input value={editItem.title} onChange={(e) => setEditItem({ ...editItem, title: e.target.value })} required />
                              <Input value={editItem.groupTitle} onChange={(e) => setEditItem({ ...editItem, groupTitle: e.target.value })} required />
                            </div>
                            <div className="grid grid-cols-3 gap-2">
                              <Input value={editItem.time} onChange={(e) => setEditItem({ ...editItem, time: e.target.value })} />
                              <Input placeholder="End time" value={editItem.timeEnd ?? ""} onChange={(e) => setEditItem({ ...editItem, timeEnd: e.target.value || null })} />
                              <Input value={editItem.costDisplay} onChange={(e) => setEditItem({ ...editItem, costDisplay: e.target.value })} />
                            </div>
                            <div className="flex justify-end gap-2">
                              <Button type="button" size="sm" variant="ghost" onClick={() => setEditItem(null)}>Cancel</Button>
                              <Button type="submit" size="sm" loading={submittingAction === "edit"}>Save</Button>
                            </div>
                          </form>
                        ) : (
                          <MotionListItem key={item.id} index={idx} stagger={MOTION.stagger.divergingBar} variant="slideLeft">
                            <div className="flex items-center justify-between rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] p-3 text-sm">
                              <div className="flex items-center gap-3">
                                <span className="flex h-8 w-8 items-center justify-center rounded-[var(--ea-radius-sm)] bg-[var(--ea-surface-2)] text-[var(--ea-ink-secondary)]">
                                  <ActivityTypeIcon type={item.type} />
                                </span>
                                <div>
                                  <p className="font-semibold text-[var(--ea-ink)]">{item.title}</p>
                                  <p className="text-xs text-[var(--ea-ink-muted)]">
                                    {item.timeEnd ? `${item.time} – ${item.timeEnd}` : item.time}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                {item.costDisplay ? (
                                  <Badge tone="emerald">Est. {item.costDisplay}</Badge>
                                ) : null}
                              <IconButton
                                label={`Edit ${item.title}`}
                                onClick={() => setEditItem(item)}
                                className="h-8 w-8 text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)]"
                              >
                                <MaterialIcon name="edit" size={20} />
                              </IconButton>
                            </div>
                          </div>
                          </MotionListItem>
                        )
                      )}
                    </div>
                    {grp.items.length > 5 ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setExpandedGroups((prev) => ({ ...prev, [grp.groupTitle]: !expanded }))
                        }
                      >
                        {expanded ? "Show Less" : `Expand More (${grp.items.length - 5} more)`}
                      </Button>
                    ) : null}
                  </Card>
                );
              })
            )}
          </div>
        </div>
      )}

      {tab === "checklist" && (
        <Card className="space-y-4">
          <CardHeader
            title="Group Packing Checklist"
            action={
              <Button
                size="sm"
                variant="secondary"
                loading={submittingAction === "essentials"}
                onClick={generateEssentials}
              >
                Generate Essentials
              </Button>
            }
          />
          <ProgressBar value={packedCount} max={Math.max(1, checklist.length)} showLabel />
          <PeakCompletionBanner
            show={checklist.length > 0 && packedCount === checklist.length}
            title="All trip essentials packed"
            subtitle={`${packedCount}/${checklist.length} checklist items complete.`}
          />
          <form onSubmit={addChecklistItem} className="flex flex-wrap gap-2">
            <Input value={chkName} onChange={(e) => setChkName(e.target.value)} placeholder="Item name..." required />
            <Input value={chkCat} onChange={(e) => setChkCat(e.target.value)} placeholder="Category" />
            <Button type="submit" loading={submittingAction === "checklist"}>Add Item</Button>
          </form>
          <div className="divide-y divide-[var(--ea-border)]">
            {checklist.map((item, idx) => (
              <MotionListItem key={item.id} index={idx} stagger={MOTION.stagger.barStep} layout="position">
                <motion.label
                  animate={{ opacity: item.completed ? 0.72 : 1 }}
                  transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                  className="flex items-center justify-between py-2.5 text-sm cursor-pointer"
                >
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
                </motion.label>
              </MotionListItem>
            ))}
          </div>
        </Card>
      )}

      {tab === "settlements" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card tier="sunken" className="lg:col-span-5 space-y-3">
            <CardHeader title="Participant Balances" />
            {balances.map((b, idx) => (
              <MotionListItem key={b.participantId} index={idx} stagger={MOTION.stagger.divergingBar}>
                <div className="flex justify-between py-2 text-sm border-b border-[var(--ea-border)]">
                  <span>{b.name}</span>
                  <span className={b.netPaid >= 0 ? "text-accent-emerald font-bold tabular-nums" : "text-accent-rose font-bold tabular-nums"}>
                    <Money value={b.netPaid} currency={tour.currency} showSign />
                  </span>
                </div>
              </MotionListItem>
            ))}
          </Card>
          <Card className="lg:col-span-7 space-y-3">
            <CardHeader title="Minimal Settlement Transfers" />
            {settlements.length === 0 ? (
              <p className="text-xs text-[var(--ea-ink-muted)]">All balances are settled.</p>
            ) : (
              settlements.map((s, i) => (
                <MotionListItem key={`${s.from}-${s.to}-${i}`} index={i} stagger={MOTION.stagger.divergingBar} variant="scaleIn">
                  <div className="flex items-center justify-between rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] p-3 text-sm">
                    <span>
                      <strong>{s.from}</strong> → <strong>{s.to}</strong>
                    </span>
                    <span className="font-bold tabular-nums text-primary">
                      <Money value={s.amount} currency={tour.currency} />
                    </span>
                  </div>
                </MotionListItem>
              ))
            )}
          </Card>
        </div>
      )}
      </MotionTabPanel>
    </PageIntro>
  );
}
