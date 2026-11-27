"use client";

import useSWR from "swr";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { MaterialIcon } from "@/components/ui/Icon";
import { MotionList, MotionListItem } from "@/components/ui/MotionList";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { Skeleton } from "@/components/ui/Skeleton";
import { SurfaceErrorState } from "@/components/ui/SurfaceState";

interface NotifRow {
  id: number;
  type: "info" | "warning" | "success" | "error";
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export default function NotificationsPage() {
  const { user } = useApp();
  const { data, isLoading, error, mutate } = useSWR<{ notifications: NotifRow[]; unreadCount: number }>(
    user ? "/api/notifications" : null
  );

  const items = data?.notifications ?? [];

  async function markAll() {
    await apiFetch("/api/notifications", {
      method: "PATCH",
      body: JSON.stringify({ markAll: true }),
    });
    mutate();
  }

  async function markOne(id: number) {
    await apiFetch("/api/notifications", {
      method: "PATCH",
      body: JSON.stringify({ id }),
    });
    mutate();
  }

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
        eyebrow="System"
        title="Alerts & Notifications"
        subtitle="Budget thresholds, renewal reminders, and security alerts."
        actions={
          items.some((i) => !i.read) ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={markAll}
              leftIcon={<MaterialIcon name="check" size={20} />}
            >
              Mark all read
            </Button>
          ) : null
        }
      />
      </PageSection>

      {isLoading && !data ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full rounded-[var(--ea-radius-lg)]" />
          <Skeleton className="h-20 w-full rounded-[var(--ea-radius-lg)]" />
        </div>
      ) : error ? (
        <SurfaceErrorState
          message={error instanceof Error ? error.message : "Could not load notifications"}
          onRetry={() => void mutate()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          illustration="notifications"
          icon={<MaterialIcon name="notifications" size={20} />}
          title="All caught up"
          description="You have zero unread budget or renewal alerts."
        />
      ) : (
        <MotionList className="space-y-3" stagger={0.04} layout="position">
          {items.map((n, idx) => (
            <MotionListItem key={n.id} index={idx} stagger={0.04} layout="position">
              <Card className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-[var(--ea-ink)]">{n.title}</span>
                    <Badge tone={n.type === "error" ? "rose" : n.type === "warning" ? "amber" : "primary"}>
                      {n.type}
                    </Badge>
                    {!n.read ? <Badge tone="emerald">New</Badge> : null}
                  </div>
                  <p className="text-xs text-[var(--ea-ink-secondary)]">{n.message}</p>
                </div>
                {!n.read ? (
                  <Button size="sm" variant="ghost" onClick={() => markOne(n.id)}>
                    Mark read
                  </Button>
                ) : null}
              </Card>
            </MotionListItem>
          ))}
        </MotionList>
      )}
    </PageIntro>
  );
}
