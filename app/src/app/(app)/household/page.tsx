"use client";

import { useState, type FormEvent } from "react";
import useSWR from "swr";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { formatCurrency } from "@/lib/currency";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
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

  const { data, mutate } = useSWR<{ households: Household[]; expenses: HouseholdExpense[] }>(
    user ? "/api/households" : null
  );

  const households = data?.households ?? [];
  const expenses = data?.expenses ?? [];

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    await apiFetch("/api/households", {
      method: "POST",
      body: JSON.stringify({ action: "create", name }),
    });
    setName("");
    toast.success("Household created");
    mutate();
  }

  async function handleJoin(e: FormEvent) {
    e.preventDefault();
    await apiFetch("/api/households", {
      method: "POST",
      body: JSON.stringify({ action: "join", inviteCode: joinCode }),
    });
    setJoinCode("");
    toast.success("Joined household");
    mutate();
  }

  async function handleAddExpense(e: FormEvent) {
    e.preventDefault();
    if (!households[0]) return;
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
  }

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Collaboration"
          title="Household Space"
          subtitle="Collaborate on shared family or roommate budgets with invite codes."
        />
      </PageSection>

      {!user ? (
        <GuestGuard actionLabel="Sign in to create or join a shared household">
          <></>
        </GuestGuard>
      ) : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader title="Create Household" />
          <form onSubmit={handleCreate} className="mt-4 flex gap-2.5 items-start">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rahman Family" required />
            <Button type="submit" className="h-12" disabled={!user}>Create</Button>
          </form>
        </Card>
        <Card className="lg:col-span-5">
          <CardHeader title="Join with Invite Code" />
          <form onSubmit={handleJoin} className="mt-4 flex gap-2.5 items-start">
            <Input value={joinCode} onChange={(e) => setJoinCode(e.target.value)} placeholder="Enter invite code" required />
            <Button type="submit" className="h-12" variant="secondary" disabled={!user}>Join</Button>
          </form>
        </Card>
      </div>

      {households.length === 0 ? (
        <EmptyState
          icon={<MaterialIcon name="home" size={20} />}
          title="No household spaces yet"
          description="Create a shared space or enter an invite code above."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-5 space-y-4">
            <CardHeader
              title={households[0].name}
              action={<Badge tone="primary">Code: {households[0].inviteCode}</Badge>}
            />
            <form onSubmit={handleAddExpense} className="space-y-3">
              <Input label="Shared Expense" value={expDesc} onChange={(e) => setExpDesc(e.target.value)} required />
              <Input label={`Amount (${currency})`} type="number" step="0.01" value={expAmt} onChange={(e) => setExpAmt(e.target.value)} required />
              <Button type="submit">Log Shared Expense</Button>
            </form>
          </Card>

          <Card className="lg:col-span-7 space-y-3">
            <CardHeader title="Household Ledger" />
            <div className="divide-y divide-[var(--ea-divider)]">
              {expenses.map((ex) => (
                <div key={ex.id} className="flex justify-between py-2.5 text-sm">
                  <span>{ex.description}</span>
                  <span className="font-bold tabular-nums">{formatCurrency(ex.amount, ex.currency)}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </PageIntro>
  );
}
