"use client";

import { useState } from "react";
import useSWR from "swr";
import { DocumentTextIcon } from "@heroicons/react/24/outline";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { toast } from "@/components/ui/Toast";

export default function BankImportPage() {
  const { user, currency } = useApp();
  const [bankName, setBankName] = useState("City Bank Statement");
  const [csvText, setCsvText] = useState(
    "2026-11-20,Shwapno Superstore,2450,expense,Food\n2026-11-21,Salary Credit,120000,earning,Salary"
  );
  const [importing, setImporting] = useState(false);

  const { data, mutate } = useSWR<{
    batches: Array<{ id: number; bankName: string; fileName: string; totalRows: number; createdAt: string }>;
    queue: Array<{ id: number; rowJson: string; resolution: string }>;
  }>(user ? "/api/bank-import" : null);

  async function handleCommit() {
    if (!user) return;
    setImporting(true);
    try {
      const lines = csvText
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      const rows = lines
        .map((line) => {
          const [date, description, amountStr, typeStr, category] = line.split(",").map((s) => s.trim());
          return {
            date: /^\d{4}-\d{2}-\d{2}$/.test(date || "") ? date : new Date().toISOString().slice(0, 10),
            description: description || "Imported Entry",
            amount: Math.abs(Number(amountStr) || 0),
            type: (typeStr === "earning" ? "earning" : "expense") as "expense" | "earning",
            category: category || "Other",
          };
        })
        .filter((r) => r.amount > 0);

      const res = await apiFetch<{ importedCount: number; queuedCount: number }>("/api/bank-import", {
        method: "POST",
        body: JSON.stringify({
          bankName,
          fileName: "pasted-statement.csv",
          currency,
          rows,
        }),
      });
      toast.success(`Imported ${res.importedCount} rows (${res.queuedCount} flagged for duplicate review)`);
      mutate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Import failed");
    } finally {
      setImporting(false);
    }
  }

  async function resolveQueue(id: number, resolution: "kept_both" | "merged" | "discarded") {
    await apiFetch("/api/bank-import", {
      method: "PATCH",
      body: JSON.stringify({ id, resolution }),
    });
    mutate();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ea-ink)]">
          Bank Statement Import
        </h1>
        <p className="text-sm text-[var(--ea-ink-secondary)]">
          Parse CSV statements with automatic duplicate detection and review queue.
        </p>
      </div>

      {!user ? (
        <GuestGuard actionLabel="Sign in to import CSV statements">
          <></>
        </GuestGuard>
      ) : null}

      <Card className="space-y-4">
        <CardHeader title="CSV Column Mapper (date,description,amount,type,category)" />
        <Input label="Bank / Source Name" value={bankName} onChange={(e) => setBankName(e.target.value)} />
        <textarea
          rows={5}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          className="w-full rounded-xl border border-[var(--ea-border)] bg-[var(--ea-surface)] p-3 font-mono text-xs text-[var(--ea-ink)]"
        />
        <Button onClick={handleCommit} loading={importing} disabled={!user} leftIcon={<DocumentTextIcon className="h-4 w-4" />}>
          Import &amp; Reconcile Rows
        </Button>
      </Card>

      {(data?.queue ?? []).length > 0 ? (
        <Card className="space-y-3">
          <CardHeader title="Duplicate Review Queue" />
          {(data?.queue ?? []).map((q) => (
            <div key={q.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--ea-border)] p-3 text-xs">
              <span className="font-mono">{q.rowJson}</span>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => resolveQueue(q.id, "kept_both")}>Keep Both</Button>
                <Button size="sm" variant="ghost" onClick={() => resolveQueue(q.id, "discarded")}>Discard</Button>
              </div>
            </div>
          ))}
        </Card>
      ) : null}

      {(data?.batches ?? []).length > 0 ? (
        <Card className="space-y-2">
          <CardHeader title="Import History" />
          {(data?.batches ?? []).map((b) => (
            <div key={b.id} className="flex items-center justify-between py-2 text-xs border-b border-[var(--ea-border)]">
              <span>{b.bankName} · {b.fileName}</span>
              <Badge tone="emerald">{b.totalRows} rows</Badge>
            </div>
          ))}
        </Card>
      ) : null}
    </div>
  );
}
