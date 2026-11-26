"use client";

import { useState } from "react";
import useSWR from "swr";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { GuestGuard } from "@/components/layout/GuestGuard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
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
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Ingestion"
          title="Bank Statement Import"
          subtitle="Parse CSV statements with automatic duplicate detection and review queue."
        />
      </PageSection>

      {!user ? (
        <GuestGuard actionLabel="Sign in to import CSV statements">
          <></>
        </GuestGuard>
      ) : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7 space-y-4">
          <CardHeader title="CSV Column Mapper (date,description,amount,type,category)" />
          <Input label="Bank / Source Name" value={bankName} onChange={(e) => setBankName(e.target.value)} />
          <textarea
            rows={6}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-3.5 font-mono text-xs text-[var(--ea-ink)] focus:outline-none focus:border-primary focus:shadow-[var(--ea-focus-ring)]"
          />
          <Button
            onClick={handleCommit}
            sheen
            loading={importing}
            disabled={!user}
            leftIcon={<MaterialIcon name="upload_file" size={20} />}
          >
            Import &amp; Reconcile Rows
          </Button>
        </Card>

        <div className="lg:col-span-5 space-y-5">
          <Card className="space-y-3">
            <CardHeader title="Import History" subtitle="Recent committed CSV batches" />
            {(data?.batches ?? []).length === 0 ? (
              <p className="text-xs text-[var(--ea-ink-muted)] py-4">No CSV batches committed yet.</p>
            ) : (
              <div className="divide-y divide-[var(--ea-divider)]">
                {(data?.batches ?? []).map((b) => (
                  <div key={b.id} className="flex items-center justify-between py-2.5 text-xs">
                    <span>{b.bankName} · {b.fileName}</span>
                    <Badge tone="emerald">{b.totalRows} rows</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {(data?.queue ?? []).length > 0 ? (
            <Card className="space-y-3">
              <CardHeader title="Duplicate Review Queue" />
              {(data?.queue ?? []).map((q) => (
                <div key={q.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-control)] border border-[var(--ea-border)] p-3 text-xs">
                  <span className="font-mono break-all">{q.rowJson}</span>
                  <div className="flex gap-2">
                    <Button size="sm" variant="secondary" onClick={() => resolveQueue(q.id, "kept_both")}>Keep Both</Button>
                    <Button size="sm" variant="ghost" onClick={() => resolveQueue(q.id, "discarded")}>Discard</Button>
                  </div>
                </div>
              ))}
            </Card>
          ) : null}
        </div>
      </div>
    </PageIntro>
  );
}
