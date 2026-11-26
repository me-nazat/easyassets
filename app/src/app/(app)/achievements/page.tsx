"use client";

import useSWR from "swr";
import confetti from "canvas-confetti";
import { FireIcon, TrophyIcon } from "@heroicons/react/24/outline";
import { useApp } from "@/contexts/AppContext";
import type { HabitStreakSummary } from "@/app/api/achievements/route";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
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
    confetti({ particleCount: 70, spread: 60, origin: { y: 0.7 } });
    toast.success(`Tier Status: ${data?.tier ?? "Bronze"} (${unlockedCount}/${totalCount} badges unlocked)`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ea-ink)]">
            Milestones &amp; Habit Streaks
          </h1>
          <p className="text-sm text-[var(--ea-ink-secondary)]">
            5 tracked financial habits with 7-day cadence streaks and 15 badges across Bronze, Silver, Gold, and Platinum tiers.
          </p>
        </div>
        <Button size="sm" variant="secondary" onClick={celebrate}>
          Celebrate Progress
        </Button>
      </div>

      <Card className="space-y-3">
        <CardHeader
          title={`Current Level: ${data?.tier ?? "Bronze"}`}
          subtitle={`${unlockedCount} of ${totalCount} achievement badges unlocked`}
          action={<Badge tone="emerald">{Math.round((unlockedCount / Math.max(1, totalCount)) * 100)}%</Badge>}
        />
        <ProgressBar value={unlockedCount} max={Math.max(1, totalCount)} tone="primary" />
      </Card>

      {/* 5 Tracked Habits with 7-day Dot Grid & Pulsing Flame */}
      <div className="space-y-3">
        <h2 className="font-heading text-lg font-bold text-[var(--ea-ink)]">
          Tracked Wealth Habits (7-Day Rolling Cadence)
        </h2>
        {isLoading && habits.length === 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Skeleton key={idx} className="h-32 w-full rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {habits.map((h) => (
              <Card key={h.key} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-heading text-sm font-bold text-[var(--ea-ink)]">{h.title}</h3>
                    <p className="text-xs text-[var(--ea-ink-muted)] mt-0.5">{h.description}</p>
                  </div>
                  <Badge tone={h.pulsingFlame ? "amber" : "neutral"} className="shrink-0">
                    <FireIcon
                      className={`h-3.5 w-3.5 ${
                        h.pulsingFlame ? "animate-pulse text-accent-amber" : ""
                      }`}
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
                          className={`h-3 w-3 rounded-full transition-transform ${
                            d.completed
                              ? "bg-accent-emerald scale-105"
                              : "bg-[var(--ea-surface-2)] border border-[var(--ea-border)]"
                          }`}
                        />
                        <span className="text-[9px] text-[var(--ea-ink-muted)] tabular-nums">
                          {d.date.slice(8)}
                        </span>
                      </div>
                    ))}
                  </div>
                  {h.pulsingFlame ? (
                    <span className="text-[11px] font-semibold text-accent-amber">Hot Streak</span>
                  ) : null}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* 15 Achievement Badges */}
      <div className="space-y-3">
        <h2 className="font-heading text-lg font-bold text-[var(--ea-ink)]">
          Badge Vault ({unlockedCount} / {totalCount})
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
                        ? "flex h-10 w-10 items-center justify-center rounded-xl bg-accent-emerald/15 text-accent-emerald"
                        : "flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--ea-surface-2)] text-[var(--ea-ink-muted)]"
                    }
                  >
                    <TrophyIcon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-heading text-sm font-bold text-[var(--ea-ink)]">{b.title}</h3>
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
    </div>
  );
}
