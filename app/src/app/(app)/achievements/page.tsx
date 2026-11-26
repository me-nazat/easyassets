"use client";

import useSWR from "swr";
import { useApp } from "@/contexts/AppContext";
import type { HabitStreakSummary } from "@/app/api/achievements/route";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Skeleton } from "@/components/ui/Skeleton";
import { toast } from "@/components/ui/Toast";

interface BadgeRow {
  key: string;
  title: string;
  description: string;
  tier: "Bronze" | "Silver" | "Gold" | "Platinum";
  unlocked: boolean;
  unlockedAt: string | null;
}

export default function AchievementsPage() {
  const { user } = useApp();
  const { data, isLoading } = useSWR<{
    tier: "Bronze" | "Silver" | "Gold" | "Platinum";
    unlockedCount: number;
    totalCount: number;
    badges: BadgeRow[];
    habits: HabitStreakSummary[];
  }>(user ? "/api/achievements" : null);

  const unlockedCount = data?.unlockedCount ?? 0;
  const totalCount = data?.totalCount ?? 15;
  const badges = data?.badges ?? [];
  const habits = data?.habits ?? [];

  function celebrate() {
    toast.success(`Tier Status: ${data?.tier ?? "Bronze"} (${unlockedCount}/${totalCount} badges unlocked)`);
  }

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
        eyebrow="Milestones"
        title="Milestones & Habit Streaks"
        subtitle="5 tracked financial habits with 7-day cadence streaks and 15 badges across Bronze, Silver, Gold, and Platinum tiers."
        actions={
          <Button size="sm" variant="secondary" onClick={celebrate}>
            Celebrate Progress
          </Button>
        }
      />
      </PageSection>

      <PageSection stage="kpi">
        <Card elevated className="space-y-4">
          <CardHeader
            title={`Current Level: ${data?.tier ?? "Bronze"}`}
            subtitle={`${unlockedCount} of ${totalCount} achievement badges unlocked`}
            action={<Badge tone="emerald">{Math.round((unlockedCount / Math.max(1, totalCount)) * 100)}%</Badge>}
          />
          <ProgressBar value={unlockedCount} max={Math.max(1, totalCount)} tone="primary" />
        </Card>
      </PageSection>

      <div className="space-y-4">
        <h2 className="font-heading text-lg font-semibold text-[var(--ea-ink)]">
          Tracked Wealth Habits (7-Day Rolling Cadence)
        </h2>
        {isLoading && habits.length === 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Skeleton key={idx} className={cn("h-32 w-full rounded-[var(--ea-radius-lg)]", idx < 2 ? "md:col-span-6" : "md:col-span-4")} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
            {habits.map((h, idx) => (
              <Card key={h.key} className={cn("space-y-3", idx < 2 ? "md:col-span-6" : "md:col-span-4")}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-heading text-sm font-semibold text-[var(--ea-ink)]">{h.title}</h3>
                    <p className="text-xs text-[var(--ea-ink-muted)] mt-0.5">{h.description}</p>
                  </div>
                  <Badge tone={h.pulsingFlame ? "amber" : "neutral"} className="shrink-0">
                    <MaterialIcon
                      name="local_fire_department"
                      size={20}
                      className={cn("!text-[16px] !w-4 !h-4", h.pulsingFlame && "animate-pulse text-[var(--ea-amber-text)]")}
                    />
                    {h.streak}d
                  </Badge>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-2" aria-label={`${h.title} 7-day cadence`}>
                    {h.days.map((d) => (
                      <div key={d.date} className="flex flex-col items-center gap-1">
                        <span
                          title={`${d.date}: ${d.completed ? "Completed" : "Missed"}`}
                          className={cn(
                            "h-3 w-3 rounded-full transition-transform",
                            d.completed
                              ? "bg-accent-emerald scale-105"
                              : "bg-[var(--ea-surface-2)] border border-[var(--ea-border)]"
                          )}
                        />
                        <span className="text-[9px] text-[var(--ea-ink-muted)] tabular-nums">
                          {d.date.slice(8)}
                        </span>
                      </div>
                    ))}
                  </div>
                  {h.pulsingFlame ? (
                    <span className="text-[11px] font-semibold text-[var(--ea-amber-text)]">Hot Streak</span>
                  ) : null}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-4">
        <h2 className="font-heading text-lg font-semibold text-[var(--ea-ink)]">
          Badge Vault ({unlockedCount} / {totalCount})
        </h2>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {badges.map((b) => (
            <Card
              key={b.key}
              className={b.unlocked ? "border-accent-emerald/35" : "opacity-75"}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className={
                      b.unlocked
                        ? "flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] border border-accent-emerald/25 bg-accent-emerald/10 text-[var(--ea-emerald-text)]"
                        : "flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] text-[var(--ea-ink-muted)]"
                    }
                  >
                    <MaterialIcon name="emoji_events" size={20} />
                  </span>
                  <div>
                    <h3 className="font-heading text-sm font-semibold text-[var(--ea-ink)]">{b.title}</h3>
                    <Badge tone={b.unlocked ? "emerald" : "neutral"} className="mt-1">
                      {b.tier}
                    </Badge>
                  </div>
                </div>
              </div>
              <p className="text-xs text-[var(--ea-ink-secondary)] mt-3">{b.description}</p>
            </Card>
          ))}
        </div>
      </div>
    </PageIntro>
  );
}
