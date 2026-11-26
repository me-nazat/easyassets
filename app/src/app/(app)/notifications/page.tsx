"use client";

import useSWR from "swr";
import { BellIcon, CheckIcon } from "@heroicons/react/24/outline";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";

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
  const { data, mutate } = useSWR<{ notifications: NotifRow[]; unreadCount: number }>(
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ea-ink)]">
            Alerts &amp; Notifications
          </h1>
          <p className="text-sm text-[var(--ea-ink-secondary)]">
            Budget thresholds, renewal reminders, and security alerts.
          </p>
        </div>
        {items.some((i) => !i.read) ? (
          <Button size="sm" variant="secondary" onClick={markAll} leftIcon={<CheckIcon className="h-4 w-4" />}>
            Mark all read
          </Button>
        ) : null}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<BellIcon className="h-6 w-6" />}
          title="All caught up"
          description="You have zero unread budget or renewal alerts."
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <Card key={n.id} className="flex items-center justify-between gap-4">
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
          ))}
        </div>
      )}
    </div>
  );
}
