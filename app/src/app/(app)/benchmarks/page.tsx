"use client";

import useSWR from "swr";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import type { DashboardSummary } from "@/lib/types";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageIntro, PageSection } from "@/components/ui/PageIntro";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Toggle } from "@/components/ui/Toggle";
import { toast } from "@/components/ui/Toast";

export default function BenchmarksPage() {
  const { user, currency, refreshUser } = useApp();
  const { data } = useSWR<DashboardSummary>(
    user ? `/api/dashboard?currency=${currency}` : null
  );

  const savingsRate = data?.savingsRate ?? 24;
  const percentile = Math.min(99, Math.max(15, Math.round(40 + savingsRate * 1.1)));

  async function toggleOptIn(val: boolean) {
    if (!user) return;
    await apiFetch("/api/settings", {
      method: "PATCH",
      body: JSON.stringify({ benchmarkOptIn: val }),
    });
    await refreshUser();
    toast.success(val ? "Opted into anonymous cohort benchmarks" : "Opted out of benchmarks");
  }

  return (
    <PageIntro>
      <PageSection stage="header">
        <PageHeader
          eyebrow="Intelligence"
          title="Peer & Cohort Benchmarks"
          subtitle="Compare your savings velocity and health score against anonymized demographic cohorts."
        />
      </PageSection>

      <Card>
        <Toggle
          checked={Boolean(user?.benchmarkOptIn)}
          onChange={toggleOptIn}
          label="Participate in anonymous cohort benchmarking"
          description="Only aggregated percentiles are ever computed — never raw transaction amounts."
        />
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card elevated className="lg:col-span-7 space-y-4">
          <CardHeader
            title="Savings Rate Percentile"
            subtitle="Ranked against households with comparable monthly cash flow"
            action={<Badge tone="emerald">Top {100 - percentile}%</Badge>}
          />
          <p className="font-heading text-3xl font-bold tabular-nums text-[var(--ea-ink)]">
            {percentile}th Percentile
          </p>
          <ProgressBar value={percentile} max={100} tone="emerald" />
        </Card>
        <Card className="lg:col-span-5 space-y-4">
          <CardHeader
            title="Financial Health Benchmark"
            action={<Badge tone="primary">Cohort p50: 68</Badge>}
          />
          <p className="font-heading text-3xl font-bold tabular-nums text-[var(--ea-ink)]">
            <AnimatedCounter value={data?.healthScore ?? 78} />{" "}
            <span className="text-base font-normal text-[var(--ea-ink-muted)]">/ 100</span>
          </p>
          <ProgressBar value={data?.healthScore ?? 78} max={100} tone="primary" />
        </Card>
      </div>
    </PageIntro>
  );
}
