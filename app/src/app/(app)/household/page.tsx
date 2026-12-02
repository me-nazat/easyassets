"use client";

import { useState, type FormEvent } from "react";
import useSWR from "swr";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { MOTION } from "@/lib/motion";
import { MotionRouteReveal, SolidSurface } from "@/components/motion";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { Money } from "@/components/ui/Money";
import { PageHeader } from "@/components/ui/PageHeader";
import { MotionListItem } from "@/components/ui/MotionList";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { Skeleton } from "@/components/ui/Skeleton";
import { SurfaceState } from "@/components/ui/SurfaceState";
import { toast } from "@/components/ui/Toast";

interface Household {
  id: number;
  name: string;
  inviteCode: string;
}
interface HouseholdExpense {
  id: number;
  householdId: number;
  description: string;
  amount: number;
  currency: string;
  category: string;
}

export default function HouseholdPage() {
  const { user, currency } = useApp();
  const [name, setName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [expDesc, setExpDesc] = useState("");
  const [expAmt, setExpAmt] = useState("");
  const [submitting, setSubmitting] = useState<"create" | "join" | "expense" | null>(null);

  const { data, isLoading, error, mutate } = useSWR<{ households: Household[]; expenses: HouseholdExpense[] }>(
    user ? "/api/households" : null
  );

  const households = data?.households ?? [];
  const expenses = data?.expenses ?? [];

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting("create");
    try {
      await apiFetch("/api/households", {
        method: "POST",
        body: JSON.stringify({ action: "create", name }),
      });
      setName("");
      toast.success("Household created");
      mutate();
    } finally {
      setSubmitting(null);
    }
  }

  async function handleJoin(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting("join");
    try {
      await apiFetch("/api/households", {
        method: "POST",
        body: JSON.stringify({ action: "join", inviteCode: joinCode }),
      });
      setJoinCode("");
      toast.success("Joined household");
      mutate();
    } finally {
      setSubmitting(null);
    }
  }

  async function handleAddExpense(e: FormEvent) {
    e.preventDefault();
    if (!households[0] || submitting) return;
    setSubmitting("expense");
    try {
      await apiFetch("/api/households", {
        method: "POST",
        body: JSON.stringify({
          action: "add_expense",
          householdId: households[0].id,
          description: expDesc,
          amount: Number(expAmt),
          currency,
        }),
      });
      setExpDesc("");
      setExpAmt("");
      toast.success("Shared expense logged");
      mutate();
    } finally {
      setSubmitting(null);
    }
  }

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Collaboration"
          title="Household Space"
          subtitle="Share budgets and split expenses with household invite codes."
        />
      </PageSection>

      {!user ? (
        <GuestGuard actionLabel="Sign in to create or join a shared household">
          <></>
        </GuestGuard>
      ) : null}

      <MotionRouteReveal principle="staggering">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <SolidSurface className="lg:col-span-7">
            <Card>
              <CardHeader title="Create Household" />
              <form onSubmit={handleCreate} className="mt-4 flex gap-2.5 items-start">
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rahman Family" required />
                <Button type="submit" className="h-12" loading={submitting === "create"} disabled={!user}>Create</Button>
              </form>
            </Card>
          </SolidSurface>
          <Card className="lg:col-span-5">
            <CardHeader title="Join with Invite Code" />
            <form onSubmit={handleJoin} className="mt-4 flex gap-2.5 items-start">
              <Input value={joinCode} onChange={(e) => setJoinCode(e.target.value)} placeholder="Enter invite code" required />
              <Button type="submit" className="h-12" variant="secondary" loading={submitting === "join"} disabled={!user}>Join</Button>
            </form>
          </Card>
        </div>
      </MotionRouteReveal>

      <SurfaceState
        loading={isLoading && !data}
        error={error}
        isEmpty={households.length === 0}
        onRetry={() => void mutate()}
        skeleton={<Skeleton className="h-44 w-full rounded-[var(--ea-radius-lg)]" />}
        emptyProps={{
          illustration: "household",
          icon: <MaterialIcon name="home" size={20} />,
          title: "No household spaces yet",
          description: "Create a shared space or enter an invite code above.",
        }}
      >
        {households.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-5 space-y-4">
              <CardHeader
                title={households[0].name}
                action={<Badge tone="primary">Code: {households[0].inviteCode}</Badge>}
              />
              <form onSubmit={handleAddExpense} className="space-y-3">
                <Input label="Shared Expense" value={expDesc} onChange={(e) => setExpDesc(e.target.value)} required />
                <Input label={`Amount (${currency})`} type="number" step="0.01" value={expAmt} onChange={(e) => setExpAmt(e.target.value)} required />
                <Button type="submit" loading={submitting === "expense"}>Log Shared Expense</Button>
              </form>
            </Card>

            <Card className="lg:col-span-7 space-y-3">
              <CardHeader title="Household Ledger" />
              <div className="divide-y divide-[var(--ea-divider)]">
                {expenses.map((ex, idx) => (
                  <MotionListItem key={ex.id} index={idx} stagger={MOTION.stagger.fast} layout="position">
                    <div className="flex justify-between py-2.5 text-sm">
                      <span>{ex.description}</span>
                      <span className="font-bold tabular-nums"><Money value={ex.amount} currency={ex.currency} /></span>
                    </div>
                  </MotionListItem>
                ))}
              </div>
            </Card>
          </div>
        ) : null}
      </SurfaceState>
    </PageIntro>
  );
}
