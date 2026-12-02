import Link from "next/link";
import { notFound } from "next/navigation";
import { findSnapshotByToken } from "@/repositories/planning.repo";
import { EasyAssetsLogo } from "@/components/brand/EasyAssetsLogo";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Money } from "@/components/ui/Money";
import { FollowThrough, MotionRouteReveal, SolidSurface } from "@/components/motion";

export const dynamic = "force-dynamic";

interface SnapshotPayload {
  monthKey: string;
  currency: string;
  maskNumbers: boolean;
  netWorth: number | null;
  netWorthGrowthPct: number;
  income: number | null;
  incomeDeltaPct: number;
  expense: number | null;
  savingsRate: number;
  healthScore: number;
  categoryBreakdown: Array<{ category: string; amount: number; share: number }>;
  generatedAt: string;
}

function isSnapshotExpired(expiresAt: string): boolean {
  return new Date(expiresAt).getTime() < Date.now();
}

export default async function PublicSnapshotPage({
  params,
}: {
  params: Promise<{ uuid: string }>;
}) {
  const { uuid } = await params;
  const row = await findSnapshotByToken(uuid);
  if (!row) notFound();

  const expired = isSnapshotExpired(row.expiresAt);
  if (expired) {
    return (
      <main className="min-h-dvh flex items-center justify-center bg-[var(--ea-bg)] p-6">
        <Card elevated className="max-w-md w-full text-center space-y-4 p-8">
          <EasyAssetsLogo showWordmark />
          <h1 className="font-heading text-xl font-semibold text-[var(--ea-ink)]">Snapshot Expired</h1>
          <p className="text-sm text-[var(--ea-ink-secondary)]">
            This read-only snapshot link expired after its 30-day window.
          </p>
          <Link href="/" className="inline-block text-xs font-semibold text-[var(--ea-primary-text)] hover:underline">
            Visit EasyAssets →
          </Link>
        </Card>
      </main>
    );
  }

  let snap: SnapshotPayload;
  try {
    snap = JSON.parse(row.payloadJson) as SnapshotPayload;
  } catch {
    notFound();
  }

  return (
    <main className="relative min-h-dvh flex items-center justify-center overflow-hidden bg-[var(--ea-bg)] p-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 ea-drafting-grid opacity-30"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-44 left-1/2 h-[440px] w-[760px] -translate-x-1/2 rounded-full opacity-50"
        style={{ background: "radial-gradient(closest-side, var(--ea-gold-glow), transparent 72%)" }}
      />
      <MotionRouteReveal principle="staggering" className="relative z-10 max-w-3xl w-full">
        <SolidSurface>
          <Card tier="hero" className="w-full space-y-6 p-8 ea-liquid-sheen">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--ea-divider)] pb-4">
              <EasyAssetsLogo showWordmark />
              <FollowThrough delayMs={70}>
                <div className="flex items-center gap-2">
                  <Badge tone="primary">{snap.monthKey}</Badge>
                  <Badge tone={snap.maskNumbers ? "amber" : "emerald"}>
                    {snap.maskNumbers ? "Relative Privacy View" : snap.currency}
                  </Badge>
                </div>
              </FollowThrough>
            </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
          <div className="sm:col-span-6 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
              Net Worth
            </p>
            <p className="font-heading text-2xl font-bold tabular-nums mt-1.5 text-[var(--ea-ink)]">
              {snap.maskNumbers || snap.netWorth === null
                ? `${snap.netWorthGrowthPct >= 0 ? "+" : ""}${snap.netWorthGrowthPct}% MoM`
                : <Money value={snap.netWorth} currency={snap.currency} compact />}
            </p>
          </div>
          <div className="sm:col-span-6 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
              Income
            </p>
            <p className="font-heading text-2xl font-bold tabular-nums mt-1.5 text-[var(--ea-ink)]">
              {snap.maskNumbers || snap.income === null
                ? `${snap.incomeDeltaPct >= 0 ? "+" : ""}${snap.incomeDeltaPct}% vs prev`
                : <Money value={snap.income} currency={snap.currency} compact />}
            </p>
          </div>
          <div className="sm:col-span-6 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
              Savings Rate
            </p>
            <p className="font-heading text-xl font-bold tabular-nums text-[var(--ea-emerald-text)] mt-1">
              {snap.savingsRate}%
            </p>
          </div>
          <div className="sm:col-span-6 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
              Health Score
            </p>
            <p className="font-heading text-xl font-bold tabular-nums mt-1 text-[var(--ea-ink)]">
              {snap.healthScore} / 100
            </p>
          </div>
        </div>

        {snap.categoryBreakdown?.length > 0 ? (
          <div className="space-y-2.5">
            <h2 className="font-heading text-sm font-semibold text-[var(--ea-ink)]">
              Category Share Breakdown
            </h2>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {snap.categoryBreakdown.map((c) => (
                <div
                  key={c.category}
                  className="flex items-center justify-between rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-3.5 py-2.5 text-xs"
                >
                  <span className="font-medium text-[var(--ea-ink)]">{c.category}</span>
                  <span className="font-semibold tabular-nums text-[var(--ea-ink-secondary)]">
                    {c.share}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        <div className="flex items-center justify-between pt-3 text-[11px] text-[var(--ea-ink-muted)] border-t border-[var(--ea-divider)]">
          <span>Read-only snapshot generated {snap.generatedAt.slice(0, 10)}</span>
          <Link href="/" className="font-semibold text-[var(--ea-primary-text)] hover:underline">
            EasyAssets Platform →
          </Link>
        </div>
          </Card>
        </SolidSurface>
      </MotionRouteReveal>
    </main>
  );
}
