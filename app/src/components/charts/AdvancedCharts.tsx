"use client";

import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { motion } from "framer-motion";
import {
  computeNiceAxisDomain,
  formatChartCurrencyTick,
  formatChartTimeTick,
} from "@/lib/chart-format";
import { CHART_EASE, CHART_SPRING } from "@/lib/chart-motion";
import { formatCurrency } from "@/lib/currency";
import { INSTANT_TRANSITION, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { ChartFrame, FloatingChartTooltip, useChartTheme } from "@/components/charts/kit";

function polarSectorPath(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startDeg: number,
  endDeg: number
): string {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const x1 = cx + outerR * Math.cos(rad(startDeg));
  const y1 = cy + outerR * Math.sin(rad(startDeg));
  const x2 = cx + outerR * Math.cos(rad(endDeg));
  const y2 = cy + outerR * Math.sin(rad(endDeg));
  const x3 = cx + innerR * Math.cos(rad(endDeg));
  const y3 = cy + innerR * Math.sin(rad(endDeg));
  const x4 = cx + innerR * Math.cos(rad(startDeg));
  const y4 = cy + innerR * Math.sin(rad(startDeg));
  const large = endDeg - startDeg > 180 ? 1 : 0;

  return [
    `M ${x1.toFixed(2)} ${y1.toFixed(2)}`,
    `A ${outerR.toFixed(2)} ${outerR.toFixed(2)} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
    `L ${x3.toFixed(2)} ${y3.toFixed(2)}`,
    `A ${innerR.toFixed(2)} ${innerR.toFixed(2)} 0 ${large} 0 ${x4.toFixed(2)} ${y4.toFixed(2)}`,
    "Z",
  ].join(" ");
}

/**
 * CategoryPolarAreaChart (Nightingale Rose / Polar Area)
 * - Equal angular wedges whose outer radius encodes square-root normalized category spend
 * - Concentric grid rings calibrated via computeNiceAxisDomain & formatChartCurrencyTick
 * - Spring hover lift, click-to-drill-down, and clamped cursor tooltip
 */
export function CategoryPolarAreaChart({
  data,
  currency,
  onSelectCategory,
  loading = false,
  error,
  onRetry,
  emptyActionLabel = "Add a transaction",
  emptyActionHref = "/transactions",
}: {
  data: ReadonlyArray<{ category: string; amount: number; share: number }>;
  currency: string;
  onSelectCategory?: (category: string) => void;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  emptyActionLabel?: string;
  emptyActionHref?: string;
}) {
  const { enabled } = useMotionSafe();
  const theme = useChartTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [cursorPt, setCursorPt] = useState({ x: 160, y: 40, w: 320, h: 240 });

  const positive = useMemo(
    () => data.filter((d) => d.amount > 0).slice(0, 8),
    [data]
  );
  const total = useMemo(() => positive.reduce((s, d) => s + d.amount, 0), [positive]);
  const colorMap = useMemo(
    () => theme.assignCategories(positive.map((d) => d.category)),
    [theme, positive]
  );

  const maxAmount = useMemo(
    () => Math.max(1, ...positive.map((d) => d.amount)),
    [positive]
  );
  const [, niceMax] = computeNiceAxisDomain(
    positive.map((d) => d.amount),
    { fallbackMax: 10000 }
  );

  const cx = 115;
  const cy = 115;
  const innerR = 24;
  const maxR = 92;

  const wedges = useMemo(() => {
    const count = positive.length;
    if (count === 0) return [];
    const spanDeg = 360 / count;
    const gap = count > 1 ? 3 : 0;

    return positive.map((item, idx) => {
      const startDeg = -90 + idx * spanDeg + gap / 2;
      const endDeg = startDeg + Math.max(6, spanDeg - gap);
      const midDeg = (startDeg + endDeg) / 2;
      const midRad = (midDeg * Math.PI) / 180;
      const ratio = Math.sqrt(item.amount / maxAmount);
      const outerR = innerR + Math.max(0.18, ratio) * (maxR - innerR);
      const path = polarSectorPath(cx, cy, innerR, outerR, startDeg, endDeg);

      return {
        ...item,
        idx,
        color: colorMap.get(item.category) ?? theme.primary,
        path,
        liftX: Math.cos(midRad) * 4,
        liftY: Math.sin(midRad) * 4,
        sharePct: item.share || Math.round((item.amount / Math.max(1, total)) * 1000) / 10,
      };
    });
  }, [positive, maxAmount, colorMap, theme.primary, total]);

  const activeWedge = hoveredIdx !== null ? wedges[hoveredIdx] ?? null : null;

  const dataTable = useMemo(
    () => ({
      caption: `Polar category expense breakdown in ${currency}`,
      headers: ["Category", "Spend", "Share"],
      rows: wedges.map((w) => [w.category, formatCurrency(w.amount, currency), `${w.sharePct}%`]),
    }),
    [wedges, currency]
  );

  return (
    <ChartFrame
      size="md"
      height={240}
      loading={loading}
      error={error}
      isEmpty={wedges.length === 0 || total <= 0}
      onRetry={onRetry}
      skeletonKind="polar"
      emptyIllustration="budgets"
      emptyTitle="No expense distribution yet"
      emptyHint="Record categorized spending to view radial expenditure concentration."
      emptyActionLabel={emptyActionLabel}
      emptyActionHref={emptyActionHref}
      ariaLabel={`Polar area chart showing ${wedges.length} spending categories totaling ${formatCurrency(total, currency)}`}
      dataTable={dataTable}
    >
      <div
        ref={containerRef}
        className="relative"
        onMouseMove={(e) => {
          const rect = containerRef.current?.getBoundingClientRect();
          if (!rect) return;
          setCursorPt({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
            w: rect.width,
            h: rect.height,
          });
        }}
      >
        <div className="flex flex-col items-center">
          <svg
            viewBox="0 0 230 230"
            className="h-[218px] w-[218px] overflow-visible"
            role="img"
            aria-label="Category radial polar area breakdown"
          >
            {[0.38, 0.68, 1].map((ringFrac, rIdx) => {
              const r = innerR + ringFrac * (maxR - innerR);
              const tickVal = Math.round(niceMax * ringFrac * ringFrac);
              return (
                <g key={rIdx}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={r}
                    fill="none"
                    stroke={theme.gridLine}
                    strokeWidth="1"
                  />
                  {rIdx === 2 ? (
                    <text
                      x={cx}
                      y={cy - r - 4}
                      textAnchor="middle"
                      fill={theme.inkMuted}
                      fontSize="9"
                      className="tabular-nums"
                    >
                      {formatChartCurrencyTick(tickVal, currency)}
                    </text>
                  ) : null}
                </g>
              );
            })}

            {wedges.map((w) => {
              const isActive = hoveredIdx === w.idx;
              const dimOther = hoveredIdx !== null && !isActive;

              return (
                <motion.path
                  key={w.category}
                  d={w.path}
                  fill={w.color}
                  fillOpacity={dimOther ? 0.55 : isActive ? 0.96 : 0.82}
                  stroke={theme.surface}
                  strokeWidth={1.5}
                  initial={enabled ? { scale: 0.25, opacity: 0 } : false}
                  whileInView={{
                    scale: 1,
                    opacity: dimOther ? 0.6 : 1,
                    x: isActive && enabled ? w.liftX : 0,
                    y: isActive && enabled ? w.liftY : 0,
                  }}
                  viewport={{ once: true }}
                  transition={
                    enabled
                      ? {
                          scale: { ...CHART_SPRING, delay: w.idx * 0.045 },
                          opacity: CHART_SPRING,
                          x: CHART_SPRING,
                          y: CHART_SPRING,
                        }
                      : INSTANT_TRANSITION
                  }
                  style={{ transformOrigin: `${cx}px ${cy}px` }}
                  tabIndex={0}
                  role="button"
                  aria-label={`${w.category}: ${formatCurrency(w.amount, currency)} (${w.sharePct}%)`}
                  onMouseEnter={() => setHoveredIdx(w.idx)}
                  onFocus={() => setHoveredIdx(w.idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onBlur={() => setHoveredIdx(null)}
                  onClick={() => onSelectCategory?.(w.category)}
                  onKeyDown={(e: KeyboardEvent<SVGPathElement>) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectCategory?.(w.category);
                    }
                  }}
                  className="cursor-pointer outline-none focus-visible:stroke-[var(--ea-ink)]"
                />
              );
            })}

            <circle
              cx={cx}
              cy={cy}
              r={innerR - 2}
              fill="var(--ea-surface)"
              stroke={theme.border}
              strokeWidth="1"
            />
            <text
              x={cx}
              y={cy + 3}
              textAnchor="middle"
              fill={theme.inkSecondary}
              fontSize="9.5"
              fontWeight="600"
              className="tabular-nums"
            >
              {wedges.length} cats
            </text>
          </svg>
        </div>

        <FloatingChartTooltip
          visible={Boolean(activeWedge)}
          x={cursorPt.x}
          y={cursorPt.y}
          containerWidth={cursorPt.w}
          containerHeight={cursorPt.h}
          header={activeWedge?.category}
          rows={
            activeWedge
              ? [
                  {
                    key: "amt",
                    label: "Spend",
                    value: formatCurrency(activeWedge.amount, currency),
                    color: activeWedge.color,
                  },
                  {
                    key: "share",
                    label: "Share",
                    value: `${activeWedge.sharePct}%`,
                    color: theme.primary,
                  },
                ]
              : []
          }
        />
      </div>
    </ChartFrame>
  );
}

/**
 * MonthlySmallMultiplesGrid
 * - 12-month sparkline grid where every month tile shares ONE unified Y-axis scale
 * - Replaces flat texture with directly comparable monthly income vs expense shapes
 */
export function MonthlySmallMultiplesGrid({
  data,
  currency,
  loading = false,
  error,
  onRetry,
}: {
  data: ReadonlyArray<{ month: string; income: number; expense: number; net: number }>;
  currency: string;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
}) {
  const { enabled } = useMotionSafe();
  const theme = useChartTheme();

  const months = useMemo(() => data.slice(-12), [data]);
  const hasAny = months.some((m) => m.income > 0 || m.expense > 0);
  const [, sharedMax] = computeNiceAxisDomain(
    months.flatMap((m) => [m.income, m.expense]),
    { fallbackMax: 50000 }
  );

  const dataTable = useMemo(
    () => ({
      caption: `12-month shared-scale small multiples in ${currency}`,
      headers: ["Month", "Income", "Expense", "Net"],
      rows: months.map((m) => [
        formatChartTimeTick(m.month, "month"),
        formatCurrency(m.income, currency),
        formatCurrency(m.expense, currency),
        formatCurrency(m.net, currency, { showSign: true }),
      ]),
    }),
    [months, currency]
  );

  return (
    <ChartFrame
      size="md"
      height={240}
      loading={loading}
      error={error}
      isEmpty={months.length === 0 || !hasAny}
      onRetry={onRetry}
      skeletonKind="bar"
      emptyIllustration="transactions"
      emptyTitle="No monthly history to compare"
      emptyHint="Record income or spending entries to render your 12-month shared-scale grid."
      emptyActionLabel="Add a transaction"
      emptyActionHref="/transactions"
      ariaLabel={`12-month cash flow small multiples scaled to ${formatChartCurrencyTick(sharedMax, currency)}`}
      dataTable={dataTable}
    >
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-[11px] text-[var(--ea-ink-muted)] tabular-nums">
          <span>Shared ceiling: {formatChartCurrencyTick(sharedMax, currency)} across all tiles</span>
          <span className="inline-flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-accent-emerald" /> In
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-accent-rose" /> Out
            </span>
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {months.map((m, idx) => {
            const incRatio = Math.min(1, Math.max(0.03, m.income / Math.max(1, sharedMax)));
            const expRatio = Math.min(1, Math.max(0.03, m.expense / Math.max(1, sharedMax)));
            const positiveNet = m.net >= 0;

            return (
              <motion.div
                key={`${m.month}-${idx}`}
                initial={enabled ? { opacity: 0, y: 8 } : false}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={
                  enabled
                    ? { duration: 0.34, delay: idx * 0.025, ease: CHART_EASE }
                    : INSTANT_TRANSITION
                }
                className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/45 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-1 text-xs">
                  <span className="font-semibold text-[var(--ea-ink)]">
                    {formatChartTimeTick(m.month, "month")}
                  </span>
                  <span
                    className={cn(
                      "text-[10px] font-bold tabular-nums",
                      positiveNet ? "text-[var(--ea-emerald-text)]" : "text-[var(--ea-rose-text)]"
                    )}
                  >
                    {formatChartCurrencyTick(m.net, currency)}
                  </span>
                </div>

                {/* Shared Y-axis bar pair */}
                <div className="h-14 flex items-end gap-2 border-b border-[var(--ea-border)] pb-1">
                  <div className="h-full flex-1 flex items-end">
                    <motion.div
                      initial={enabled ? { scaleY: 0 } : false}
                      whileInView={{ scaleY: m.income > 0 ? incRatio : 0.04 }}
                      viewport={{ once: true }}
                      transition={
                        enabled
                          ? { duration: 0.42, delay: idx * 0.025, ease: CHART_EASE }
                          : INSTANT_TRANSITION
                      }
                      style={{ transformOrigin: "bottom center", backgroundColor: theme.emerald }}
                      className="h-full w-full rounded-t-[3px] opacity-85"
                    />
                  </div>
                  <div className="h-full flex-1 flex items-end">
                    <motion.div
                      initial={enabled ? { scaleY: 0 } : false}
                      whileInView={{ scaleY: m.expense > 0 ? expRatio : 0.04 }}
                      viewport={{ once: true }}
                      transition={
                        enabled
                          ? { duration: 0.42, delay: idx * 0.025 + 0.04, ease: CHART_EASE }
                          : INSTANT_TRANSITION
                      }
                      style={{ transformOrigin: "bottom center", backgroundColor: theme.rose }}
                      className="h-full w-full rounded-t-[3px] opacity-85"
                    />
                  </div>
                </div>

                <div className="flex justify-between text-[10px] text-[var(--ea-ink-muted)] tabular-nums">
                  <span>{formatChartCurrencyTick(m.income, currency)}</span>
                  <span>{formatChartCurrencyTick(m.expense, currency)}</span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </ChartFrame>
  );
}

/**
 * PeriodDivergingComparison
 * - Horizontal diverging bar chart comparing current period vs previous period per category
 * - Sorted by largest delta with biggest movers highlighted
 */
export function PeriodDivergingComparison({
  data,
  currency,
  loading = false,
  error,
  onRetry,
}: {
  data: ReadonlyArray<{ category: string; amount: number; prevAmount?: number }>;
  currency: string;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
}) {
  const { enabled } = useMotionSafe();
  const theme = useChartTheme();
  const [hoveredCat, setHoveredCat] = useState<string | null>(null);

  const items = useMemo(() => {
    return data
      .filter((d) => typeof d.prevAmount === "number" && (d.amount > 0 || (d.prevAmount ?? 0) > 0))
      .map((d) => {
        const prev = d.prevAmount ?? 0;
        const delta = Math.round((d.amount - prev) * 100) / 100;
        const pct = prev > 0 ? Math.round(((d.amount - prev) / prev) * 100) : d.amount > 0 ? 100 : 0;
        return {
          category: d.category,
          current: d.amount,
          previous: prev,
          delta,
          pct,
        };
      })
      .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
      .slice(0, 7);
  }, [data]);

  const maxAbs = useMemo(() => {
    const [, nicePos] = computeNiceAxisDomain(
      items.map((i) => Math.abs(i.delta)),
      { fallbackMax: 5000 }
    );
    return Math.max(1, nicePos);
  }, [items]);

  const biggestMover = items[0] ?? null;

  const dataTable = useMemo(
    () => ({
      caption: `Month-over-month category spend variance in ${currency}`,
      headers: ["Category", "Current", "Previous", "Delta"],
      rows: items.map((i) => [
        i.category,
        formatCurrency(i.current, currency),
        formatCurrency(i.previous, currency),
        formatCurrency(i.delta, currency, { showSign: true }),
      ]),
    }),
    [items, currency]
  );

  return (
    <ChartFrame
      size="md"
      height={240}
      loading={loading}
      error={error}
      isEmpty={items.length === 0}
      onRetry={onRetry}
      skeletonKind="bar"
      emptyIllustration="transactions"
      emptyTitle="No two-period comparison available yet"
      emptyHint="Record categorized spend across two consecutive periods to inspect category deltas."
      emptyActionLabel="Add a transaction"
      emptyActionHref="/transactions"
      ariaLabel="Horizontal diverging comparison of category spend versus prior period"
      dataTable={dataTable}
    >
      <div className="space-y-3">
        {biggestMover ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/40 px-3 py-2 text-xs">
            <span className="text-[var(--ea-ink-muted)]">
              Biggest mover:{" "}
              <strong className="text-[var(--ea-ink)]">{biggestMover.category}</strong>
            </span>
            <span
              className={cn(
                "font-bold tabular-nums",
                biggestMover.delta > 0
                  ? "text-[var(--ea-rose-text)]"
                  : "text-[var(--ea-emerald-text)]"
              )}
            >
              {formatCurrency(biggestMover.delta, currency, { showSign: true })} (
              {biggestMover.delta > 0 ? "+" : ""}
              {biggestMover.pct}%)
            </span>
          </div>
        ) : null}

        <div className="space-y-2">
          {items.map((item, idx) => {
            const widthPct = Math.min(48, Math.max(4, (Math.abs(item.delta) / maxAbs) * 48));
            const isIncrease = item.delta >= 0;
            const isActive = hoveredCat === item.category;

            return (
              <div
                key={item.category}
                onMouseEnter={() => setHoveredCat(item.category)}
                onMouseLeave={() => setHoveredCat(null)}
                className={cn(
                  "grid grid-cols-12 items-center gap-2 rounded-[var(--ea-radius-sm)] px-2 py-1.5 text-xs transition-colors",
                  isActive ? "bg-[var(--ea-surface-2)]" : ""
                )}
              >
                <div className="col-span-4 sm:col-span-3 truncate font-medium text-[var(--ea-ink)]">
                  {item.category}
                </div>

                {/* Symmetric Diverging Track centered at 50% */}
                <div className="col-span-5 sm:col-span-6 relative h-5 flex items-center">
                  <div className="w-full h-2 rounded-full bg-[var(--ea-surface-2)] border border-[var(--ea-border)] relative overflow-hidden">
                    <div
                      className="absolute inset-y-0 left-1/2 w-[1.5px] -translate-x-1/2 bg-[var(--ea-border-strong)] z-10"
                      aria-hidden="true"
                    />
                    <motion.div
                      initial={enabled ? { scaleX: 0 } : false}
                      whileInView={{ scaleX: 1 }}
                      viewport={{ once: true }}
                      transition={
                        enabled
                          ? { duration: 0.44, delay: idx * 0.04, ease: CHART_EASE }
                          : INSTANT_TRANSITION
                      }
                      style={{
                        width: `${widthPct}%`,
                        left: isIncrease ? "50%" : `${50 - widthPct}%`,
                        transformOrigin: isIncrease ? "left center" : "right center",
                        backgroundColor: isIncrease ? theme.rose : theme.emerald,
                      }}
                      className={cn(
                        "absolute inset-y-0",
                        isIncrease ? "rounded-r-full" : "rounded-l-full"
                      )}
                    />
                  </div>
                </div>

                <div
                  className={cn(
                    "col-span-3 text-right font-semibold tabular-nums",
                    isIncrease ? "text-[var(--ea-rose-text)]" : "text-[var(--ea-emerald-text)]"
                  )}
                >
                  {formatChartCurrencyTick(item.delta, currency)}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </ChartFrame>
  );
}
