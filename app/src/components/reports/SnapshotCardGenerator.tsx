"use client";

import { useEffect, useRef, useState } from "react";
import useSWR from "swr";
import { useApp } from "@/contexts/AppContext";
import { apiFetch } from "@/lib/client-api";
import { formatCurrency } from "@/lib/currency";
import { toIsoDate, toMonthKey } from "@/lib/dateUtils";
import { prepareCategoryDonutSeries } from "@/lib/chart-format";
import { CHART_SERIES_VARS, hashCategorySlot, readCssToken } from "@/lib/design-tokens";
import { buildGuestPreviewSummary } from "@/lib/guest-preview";
import type { DashboardSummary } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";
import { Toggle } from "@/components/ui/Toggle";
import { toast } from "@/components/ui/Toast";

type StatOption = "netWorth" | "income" | "expense" | "savingsRate" | "healthScore";

const STAT_CHOICES: Array<{ key: StatOption; label: string }> = [
  { key: "netWorth", label: "Net Worth" },
  { key: "income", label: "Monthly Earnings" },
  { key: "expense", label: "Monthly Expenses" },
  { key: "savingsRate", label: "Savings Rate" },
  { key: "healthScore", label: "Health Score" },
];

export function SnapshotCardGenerator() {
  const { user, currency, t } = useApp();
  const monthKey = toMonthKey();
  const [maskNumbers, setMaskNumbers] = useState(false);
  const [selectedStats, setSelectedStats] = useState<StatOption[]>([
    "netWorth",
    "savingsRate",
    "healthScore",
    "income",
  ]);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const { data } = useSWR<DashboardSummary>(
    user ? `/api/dashboard?currency=${currency}&month=${monthKey}` : null
  );
  const summary = data ?? buildGuestPreviewSummary(currency, monthKey);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 1600;
    const H = 900;
    ctx.clearRect(0, 0, W, H);

    const tkBgDark = readCssToken("--color-bg-dark");
    const tkSurfaceDark = readCssToken("--color-surface-dark");
    const tkSurfaceDark2 = readCssToken("--color-surface-dark-2");
    const tkEdge = readCssToken("--ea-snapshot-edge");
    const tkPrimary = readCssToken("--ea-gold") || readCssToken("--color-primary");
    const tkEmerald = readCssToken("--color-accent-emerald");
    const tkAmber = readCssToken("--color-accent-amber");
    const tkRose = readCssToken("--color-accent-rose");
    const tkTextMain = readCssToken("--color-text-main");
    const tkTextSec = readCssToken("--color-text-secondary");
    const tkTextMuted = readCssToken("--color-text-muted");
    const palette = CHART_SERIES_VARS.map((v) => readCssToken(v.slice(4, -1)));

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, tkBgDark);
    bg.addColorStop(0.55, tkSurfaceDark);
    bg.addColorStop(1, tkEdge);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(1320, 180, 40, 1320, 180, 420);
    glow.addColorStop(0, "rgba(194, 155, 75, 0.24)");
    glow.addColorStop(1, "rgba(194, 155, 75, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Geometric EA monogram
    ctx.fillStyle = tkSurfaceDark2;
    ctx.strokeStyle = tkPrimary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(72, 68, 64, 64, 15);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = tkTextMain;
    ctx.font = 'bold 26px "Geist", "Noto Sans Bengali", sans-serif';
    ctx.fillText("EA", 86, 110);

    ctx.fillStyle = tkTextMain;
    ctx.font = 'bold 38px "Geist", "Noto Sans Bengali", sans-serif';
    ctx.fillText("EasyAssets Snapshot", 156, 104);
    ctx.fillStyle = tkTextSec;
    ctx.font = '22px "Geist", "Noto Sans Bengali", sans-serif';
    ctx.fillText(
      `Period: ${monthKey}  ·  ${maskNumbers ? "Privacy Mode (Relative Metrics)" : `Base Currency: ${summary.currency}`}`,
      156,
      138
    );

    const resolveStat = (key: StatOption): { title: string; value: string; accent: string } => {
      if (key === "netWorth") {
        return {
          title: "NET WORTH",
          value: maskNumbers
            ? `${summary.deltas.netWorthPct >= 0 ? "↑" : "↓"} ${Math.abs(summary.deltas.netWorthPct)}% MoM`
            : formatCurrency(summary.netWorth, summary.currency, { compact: true }),
          accent: tkPrimary,
        };
      }
      if (key === "income") {
        return {
          title: "EARNINGS",
          value: maskNumbers
            ? `${summary.deltas.incomePct >= 0 ? "+" : ""}${summary.deltas.incomePct}% vs prev`
            : formatCurrency(summary.monthlyIncome, summary.currency, { compact: true }),
          accent: tkEmerald,
        };
      }
      if (key === "expense") {
        return {
          title: "EXPENSES",
          value: maskNumbers
            ? `${summary.deltas.expensePct >= 0 ? "+" : ""}${summary.deltas.expensePct}% vs prev`
            : formatCurrency(summary.monthlyExpense, summary.currency, { compact: true }),
          accent: tkRose,
        };
      }
      if (key === "savingsRate") {
        return {
          title: "SAVINGS RATE",
          value: `${summary.savingsRate}%`,
          accent: tkEmerald,
        };
      }
      return {
        title: "HEALTH SCORE",
        value: `${summary.healthScore} / 100`,
        accent: tkAmber,
      };
    };

    const cards = selectedStats.slice(0, 4);
    const cardW = 336;
    const gap = 24;
    cards.forEach((key, idx) => {
      const x = 72 + idx * (cardW + gap);
      const y = 200;
      const st = resolveStat(key);
      ctx.fillStyle = tkSurfaceDark2;
      ctx.strokeStyle = "rgba(232, 211, 160, 0.12)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x, y, cardW, 152, 20);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = tkTextMuted;
      ctx.font = 'bold 16px "Geist", "Noto Sans Bengali", sans-serif';
      ctx.fillText(st.title, x + 26, y + 46);

      ctx.fillStyle = tkTextMain;
      ctx.font = 'bold 38px "Geist", "Noto Sans Bengali", sans-serif';
      ctx.fillText(st.value, x + 26, y + 106);

      ctx.fillStyle = st.accent;
      ctx.fillRect(x + 26, y + 128, 56, 4);
    });

    ctx.fillStyle = tkSurfaceDark2;
    ctx.strokeStyle = "rgba(232, 211, 160, 0.12)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(72, 396, 860, 390, 20);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = tkTextMain;
    ctx.font = 'bold 24px "Geist", "Noto Sans Bengali", sans-serif';
    ctx.fillText("Net Worth Trajectory", 104, 444);

    const spark = summary.sparklines.netWorth;
    if (spark.length >= 2) {
      const minV = Math.min(...spark);
      const maxV = Math.max(...spark);
      const span = maxV - minV || 1;
      const pts = spark.map((v, idx) => ({
        x: 112 + (idx / (spark.length - 1)) * 780,
        y: 720 - ((v - minV) / span) * 210,
      }));

      // Area fill matching NetWorthForecastChart
      const areaGrad = ctx.createLinearGradient(0, 500, 0, 740);
      areaGrad.addColorStop(0, "rgba(143, 199, 171, 0.24)");
      areaGrad.addColorStop(1, "rgba(143, 199, 171, 0)");
      ctx.fillStyle = areaGrad;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, 740);
      pts.forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.lineTo(pts[pts.length - 1].x, 740);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = tkEmerald;
      ctx.lineWidth = 5;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.beginPath();
      pts.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();

      const lastPt = pts[pts.length - 1];
      ctx.fillStyle = tkEmerald;
      ctx.beginPath();
      ctx.arc(lastPt.x, lastPt.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = tkSurfaceDark2;
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    ctx.fillStyle = tkSurfaceDark2;
    ctx.beginPath();
    ctx.roundRect(964, 396, 564, 390, 20);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = tkTextMain;
    ctx.font = 'bold 24px "Geist", "Noto Sans Bengali", sans-serif';
    ctx.fillText("Category Mix", 996, 444);

    const cats = prepareCategoryDonutSeries(summary.categoryBreakdown, 5);
    const totalCat = cats.reduce((s, c) => s + c.amount, 0) || 1;
    let angle = -Math.PI / 2;
    const cx = 1130;
    const cy = 620;
    cats.forEach((c, idx) => {
      const sliceColor =
        c.category === "Other"
          ? tkTextMuted
          : palette[hashCategorySlot(c.category)] || tkPrimary;
      const sweep = (c.amount / totalCat) * Math.PI * 2;
      ctx.beginPath();
      ctx.strokeStyle = sliceColor;
      ctx.lineWidth = 34;
      ctx.arc(cx, cy, 100, angle, angle + sweep);
      ctx.stroke();
      angle += sweep;

      ctx.fillStyle = sliceColor;
      ctx.fillRect(1285, 515 + idx * 42, 16, 16);
      ctx.fillStyle = tkTextMain;
      ctx.font = '19px "Geist", "Noto Sans Bengali", sans-serif';
      ctx.fillText(`${c.category} (${c.share}%)`, 1312, 529 + idx * 42);
    });

    ctx.fillStyle = tkTextMuted;
    ctx.font = '20px "Geist", "Noto Sans Bengali", sans-serif';
    ctx.fillText("EasyAssets · Every asset. Every decision. One intelligent platform.", 72, 845);
  }, [summary, monthKey, maskNumbers, selectedStats]);

  function toggleStat(key: StatOption) {
    setSelectedStats((prev) => {
      if (prev.includes(key)) {
        return prev.length > 1 ? prev.filter((k) => k !== key) : prev;
      }
      return prev.length >= 4 ? [...prev.slice(1), key] : [...prev, key];
    });
  }

  function handleDownloadPng() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `easyassets-snapshot-${toIsoDate()}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    toast.success("Downloaded 2x PNG Snapshot Card");
  }

  async function handleCreateShareLink() {
    if (!user) {
      toast.error("Sign in to generate a 30-day read-only link");
      return;
    }
    setSharing(true);
    try {
      const res = await apiFetch<{ shareToken: string }>("/api/snapshot", {
        method: "POST",
        body: JSON.stringify({
          monthKey,
          maskNumbers,
          includeStats: selectedStats,
        }),
      });
      const url = `${window.location.origin}/snapshot/${res.shareToken}`;
      setShareUrl(url);
      await navigator.clipboard.writeText(url);
      toast.success("30-day read-only share link copied");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create link");
    } finally {
      setSharing(false);
    }
  }

  return (
    <Card className="space-y-5">
      <CardHeader
        title={t("reports.snapshotTitle")}
        subtitle={t("reports.snapshotSubtitle")}
        action={
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              loading={sharing}
              onClick={() => void handleCreateShareLink()}
              leftIcon={<MaterialIcon name="link" size={20} />}
            >
              Copy 30-Day Link
            </Button>
            <Button
              size="sm"
              onClick={handleDownloadPng}
              leftIcon={<MaterialIcon name="download" size={20} />}
            >
              Download PNG
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/40 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[var(--ea-ink-muted)] mr-1">
            Stat pills (up to 4):
          </span>
          {STAT_CHOICES.map((st) => {
            const active = selectedStats.includes(st.key);
            return (
              <button
                key={st.key}
                type="button"
                onClick={() => toggleStat(st.key)}
                className={
                  active
                    ? "rounded-[var(--radius-pill)] bg-[var(--ea-gold)] px-3 py-1 text-xs font-semibold text-[var(--ea-accent-ink)] cursor-pointer"
                    : "rounded-[var(--radius-pill)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-3 py-1 text-xs font-medium text-[var(--ea-ink-secondary)] cursor-pointer hover:text-[var(--ea-ink)]"
                }
              >
                {st.label}
              </button>
            );
          })}
        </div>
        <Toggle
          checked={maskNumbers}
          onChange={setMaskNumbers}
          label="Mask absolute numbers (% relative only)"
        />
      </div>

      {shareUrl ? (
        <div className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] border border-accent-emerald/35 bg-accent-emerald/10 px-4 py-2.5 text-xs">
          <span className="inline-flex items-center gap-2 text-[var(--ea-ink)] truncate">
            <MaterialIcon name="verified_user" size={20} className="text-[var(--ea-emerald-text)] shrink-0" />
            <a href={shareUrl} target="_blank" rel="noreferrer" className="underline truncate">
              {shareUrl}
            </a>
          </span>
          <span className="text-[var(--ea-ink-muted)] shrink-0">Read-only · Expires 30d</span>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-[var(--ea-radius-md)] border border-[var(--ea-border-strong)]">
        <canvas
          ref={canvasRef}
          width={1600}
          height={900}
          className="w-full h-auto block max-w-[800px] mx-auto"
        />
      </div>
    </Card>
  );
}
