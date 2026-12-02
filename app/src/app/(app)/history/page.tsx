"use client";

import useSWR from "swr";
import { useApp } from "@/contexts/AppContext";
import { Badge } from "@/components/ui/Badge";
import { FollowThrough, MotionRouteReveal } from "@/components/motion";
import { EmptyState } from "@/components/ui/EmptyState";
import { MaterialIcon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { SurfaceErrorState } from "@/components/ui/SurfaceState";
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
  const { data, isLoading, error, mutate } = useSWR<{ logs: AuditRow[] }>(user ? "/api/audit" : null);
  const logs = data?.logs ?? [];

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Security & Audit"
          title="Activity & Audit Ledger"
          subtitle="Inspect the chronological audit trail of ledger and security actions."
        />
      </PageSection>

      {isLoading && !data ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <SurfaceErrorState
          message={error instanceof Error ? error.message : "Could not load audit trail"}
          onRetry={() => void mutate()}
        />
      ) : logs.length === 0 ? (
        <EmptyState
          illustration="vault"
          icon={<MaterialIcon name="history" size={20} />}
          title="No audit events yet"
          description="Financial mutations and security changes are recorded automatically."
        />
      ) : (
        <MotionRouteReveal principle="slow-in-slow-out">
          <FollowThrough delayMs={70}>
            <PageSection stage="table">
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
            </PageSection>
          </FollowThrough>
        </MotionRouteReveal>
      )}
    </PageIntro>
  );
}
