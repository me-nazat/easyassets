"use client";

import useSWR from "swr";
import confetti from "canvas-confetti";
import { TrophyIcon } from "@heroicons/react/24/outline";
import { useApp } from "@/contexts/AppContext";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";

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
  const { data } = useSWR<{
    tier: string;
    unlockedCount: number;
    totalCount: number;
    badges: BadgeRow[];
  }>(user ? "/api/achievements" : null);

  const unlockedCount = data?.unlockedCount ?? 0;
  const totalCount = data?.totalCount ?? 12;

  function celebrate() {
    confetti({ particleCount: 70, spread: 60, origin: { y: 0.7 } });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ea-ink)]">
            Milestones &amp; Streaks
          </h1>
          <p className="text-sm text-[var(--ea-ink-secondary)]">
            Build lasting financial habits across Bronze, Silver, Gold, and Platinum tiers.
          </p>
        </div>
        <Button size="sm" variant="secondary" onClick={celebrate}>
          Celebrate Progress
        </Button>
      </div>

      <Card className="space-y-3">
        <CardHeader
          title={`Current Tier: ${data?.tier ?? "Bronze"}`}
          subtitle={`${unlockedCount} of ${totalCount} milestones unlocked`}
          action={<Badge tone="emerald">{Math.round((unlockedCount / totalCount) * 100)}%</Badge>}
        />
        <ProgressBar value={unlockedCount} max={totalCount} tone="primary" />
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(data?.badges ?? []).map((b) => (
          <Card key={b.key} className={b.unlocked ? "border-accent-emerald/35" : "opacity-70"}>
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
  );
}
