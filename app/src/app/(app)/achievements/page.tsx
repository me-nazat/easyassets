"use client";

import type { MouseEvent } from "react";
import useSWR from "swr";
import { motion } from "framer-motion";
import { useApp } from "@/contexts/AppContext";
import type { HabitStreakSummary } from "@/app/api/achievements/route";
import { fireMilestoneConfetti, INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
import { MotionList, MotionListItem } from "@/components/ui/MotionList";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Skeleton } from "@/components/ui/Skeleton";
import { SurfaceState } from "@/components/ui/SurfaceState";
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
  const { enabled } = useMotionSafe();
  const { data, isLoading, error, mutate } = useSWR<{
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

  function celebrate(e: MouseEvent<HTMLButtonElement>) {
    fireMilestoneConfetti(e.currentTarget);
    toast.success(`Tier Status: ${data?.tier ?? "Bronze"} (${unlockedCount}/${totalCount} badges unlocked)`);
  }

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Milestones"
          title="Milestones & Habit Streaks"
          subtitle="Build 7-day logging streaks and unlock milestone tiers."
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
        <SurfaceState
          loading={isLoading && habits.length === 0}
          error={error}
          isEmpty={habits.length === 0}
          onRetry={() => void mutate()}
          skeleton={
            <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
              {Array.from({ length: 5 }).map((_, idx) => (
                <Skeleton key={idx} className={cn("h-32 w-full rounded-[var(--ea-radius-lg)]", idx < 2 ? "md:col-span-6" : "md:col-span-4")} />
              ))}
            </div>
          }
          emptyProps={{
            illustration: "achievements",
            title: "Start logging to activate 7-day habits",
            description: "Sign in and record transactions or budgets to unlock daily streaks and achievement tiers.",
          }}
        >
          <MotionList className="grid grid-cols-1 gap-5 md:grid-cols-12" stagger={MOTION.stagger.cards}>
            {habits.map((h, idx) => (
              <MotionListItem
                key={h.key}
                index={idx}
                className={idx < 2 ? "md:col-span-6" : "md:col-span-4"}
              >
                <Card className="space-y-3 h-full">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-heading text-sm font-semibold text-[var(--ea-ink)]">{h.title}</h3>
                      <p className="text-xs text-[var(--ea-ink-muted)] mt-0.5">{h.description}</p>
                    </div>
                    <Badge tone={h.pulsingFlame ? "amber" : "neutral"} className="shrink-0">
                      <MaterialIcon
                        name="local_fire_department"
                        size={20}
                        className={cn("!text-[16px] !w-4 !h-4", h.pulsingFlame && enabled && "animate-pulse text-[var(--ea-amber-text)]")}
                      />
                      {h.streak}d
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-2" aria-label={`${h.title} 7-day cadence`}>
                      {h.days.map((d, dIdx) => (
                        <div key={d.date} className="flex flex-col items-center gap-1">
                          <motion.span
                            title={`${d.date}: ${d.completed ? "Completed" : "Missed"}`}
                            initial={enabled ? { scale: 0.4, opacity: 0 } : false}
                            animate={{ scale: d.completed ? 1.06 : 1, opacity: 1 }}
                            transition={
                              enabled
                                ? { ...SPRINGS.bouncy, delay: Math.min(idx * 7 + dIdx, MOTION.stagger.maxRowStagger) * (MOTION.stagger.microBarStep * 2) }
                                : INSTANT_TRANSITION
                            }
                            className={cn(
                              "h-3 w-3 rounded-full block",
                              d.completed
                                ? "bg-accent-emerald"
                                : "bg-[var(--ea-surface-2)] border border-[var(--ea-border)]"
                            )}
                          />
                          <span className="text-[11px] text-[var(--ea-ink-muted)] tabular-nums">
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
              </MotionListItem>
            ))}
          </MotionList>
        </SurfaceState>
      </div>

      <div className="space-y-4">
        <h2 className="font-heading text-lg font-semibold text-[var(--ea-ink)]">
          Badge Vault ({unlockedCount} / {totalCount})
        </h2>
        <MotionList className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-12" stagger={MOTION.stagger.illustration}>
          {badges.map((b, idx) => (
            <MotionListItem key={b.key} index={idx} className={idx === 0 ? "sm:col-span-2 lg:col-span-6" : idx === 1 ? "lg:col-span-6" : "lg:col-span-4"}>
              <Card
                tier={idx === 0 ? "hero" : "standard"}
                className={cn("h-full", b.unlocked ? "border-accent-emerald/35" : "opacity-75")}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <motion.span
                      initial={enabled && b.unlocked ? { scale: 0.78, rotate: -8 } : false}
                      whileInView={{ scale: 1, rotate: 0 }}
                      viewport={{ once: true }}
                      transition={enabled ? SPRINGS.bouncy : INSTANT_TRANSITION}
                      className={
                        b.unlocked
                          ? "flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-accent-emerald/25 bg-accent-emerald/10 text-[var(--ea-emerald-text)] [&_svg]:h-4 [&_svg]:w-4"
                          : "flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] text-[var(--ea-ink-muted)] [&_svg]:h-4 [&_svg]:w-4"
                      }
                    >
                      <MaterialIcon name="emoji_events" size={16} />
                    </motion.span>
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
            </MotionListItem>
          ))}
        </MotionList>
      </div>
    </PageIntro>
  );
}
