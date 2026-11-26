"use client";

import useSWR from "swr";
import { ClockIcon } from "@heroicons/react/24/outline";
import { useApp } from "@/contexts/AppContext";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Table } from "@/components/ui/Table";

interface AuditRow {
  id: number;
  actor: string;
  action: string;
  entityType: string;
  entityId: string;
  beforeHash: string;
  afterHash: string;
  ipAddress: string;
  createdAt: string;
}

export default function HistoryAuditPage() {
  const { user } = useApp();
  const { data } = useSWR<{ logs: AuditRow[] }>(user ? "/api/audit" : null);
  const logs = data?.logs ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ea-ink)]">
          Activity &amp; Audit Ledger
        </h1>
        <p className="text-sm text-[var(--ea-ink-secondary)]">
          Immutable cryptographic log of every financial mutation and security action.
        </p>
      </div>

      {logs.length === 0 ? (
        <EmptyState
          icon={<ClockIcon className="h-6 w-6" />}
          title="No audit events yet"
          description="Financial mutations and security changes are recorded automatically."
        />
      ) : (
        <Table
          rows={logs}
          getRowKey={(r) => r.id}
          columns={[
            {
              key: "action",
              header: "Action",
              render: (r) => <Badge tone="primary">{r.action}</Badge>,
            },
            {
              key: "entity",
              header: "Entity",
              render: (r) => (
                <span className="text-xs font-medium">
                  {r.entityType} #{r.entityId}
                </span>
              ),
            },
            {
              key: "hash",
              header: "Integrity Hash",
              render: (r) => (
                <span className="font-mono text-[11px] text-[var(--ea-ink-muted)]">
                  {r.afterHash.slice(0, 12)}…
                </span>
              ),
            },
            {
              key: "ip",
              header: "IP",
              render: (r) => <span className="text-xs tabular-nums">{r.ipAddress}</span>,
            },
            {
              key: "ts",
              header: "Timestamp",
              align: "right",
              render: (r) => (
                <span className="text-xs text-[var(--ea-ink-muted)] tabular-nums">
                  {r.createdAt.slice(0, 19).replace("T", " ")}
                </span>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
