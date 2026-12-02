"use client";

import { useEffect, type CSSProperties } from "react";
import { motion, useSpring } from "framer-motion";
import { CHART_DURATIONS, CHART_EASE, CHART_TOOLTIP_SPRING } from "@/lib/chart-motion";
import { formatCurrency } from "@/lib/currency";
import { deltaSemantics, type DeltaMetricKind } from "@/lib/finance-math";
import { INSTANT_TRANSITION, MOTION, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface ChartTooltipRow {
  key: string;
  label: string;
  value: string;
  color: string;
  deltaPct?: number | null;
  deltaMetric?: DeltaMetricKind;
}

export function getRechartsTooltipWrapperStyle(enabled: boolean): CSSProperties {
  return {
    pointerEvents: "none",
    zIndex: 30,
    transition: enabled
      ? `transform ${CHART_DURATIONS.tooltipMs}ms cubic-bezier(${CHART_EASE.join(", ")})`
      : "none",
  };
}

function renderFormattedTooltipValue(val: string) {
  if (!val.includes("৳")) return val;
  const parts = val.split("৳");
  return parts.map((chunk, i) => (
    <span key={i}>
      {i > 0 ? (
        <span data-currency-symbol="BDT" className="ea-currency-symbol ea-taka-glyph">
          ৳
        </span>
      ) : null}
      {chunk}
    </span>
  ));
}

export function ChartTooltipCard({
  header,
  rows,
  footerNote,
  className,
}: {
  header?: string;
  rows: ReadonlyArray<ChartTooltipRow>;
  footerNote?: string;
  className?: string;
}) {
  const capped = rows.slice(0, 6);
  if (!header && capped.length === 0) return null;

  return (
    <div
      className={cn(
        "min-w-[184px] max-w-[260px] rounded-[var(--ea-radius-md)] border border-[var(--ea-border-strong)] px-3 py-2.5 text-xs shadow-[var(--shadow-elevated)]",
        "bg-[var(--ea-surface-2)] text-[var(--ea-ink)]",
        className
      )}
    >
      {header ? (
        <div className="mb-2 border-b border-[var(--ea-divider)] pb-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--ea-ink-muted)] truncate">
          {header}
        </div>
      ) : null}
      <div className="space-y-1.5">
        {capped.map((row) => (
          <div key={row.key} className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 min-w-0">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: row.color }}
                aria-hidden="true"
              />
              <span className="truncate text-[var(--ea-ink-secondary)] font-medium">
                {row.label}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 shrink-0 font-semibold tabular-nums text-[var(--ea-ink)]">
              <span>{renderFormattedTooltipValue(row.value)}</span>
              {typeof row.deltaPct === "number" && Number.isFinite(row.deltaPct) ? (
                (() => {
                  const inferredMetric: DeltaMetricKind =
                    row.deltaMetric ??
                    (/expense|outflow|spend/i.test(row.key) ? "expense" : "income");
                  const sem = deltaSemantics(inferredMetric, row.deltaPct);
                  return (
                    <span
                      title={sem.title}
                      className={cn(
                        "text-[10px] font-bold tabular-nums",
                        sem.tone === "emerald"
                          ? "text-[var(--ea-emerald-text)]"
                          : sem.tone === "rose"
                            ? "text-[var(--ea-rose-text)]"
                            : "text-[var(--ea-amber-text)]"
                      )}
                    >
                      {row.deltaPct > 0 ? "↑" : row.deltaPct < 0 ? "↓" : "→"}
                      {Math.abs(row.deltaPct)}%
                    </span>
                  );
                })()
              ) : null}
            </span>
          </div>
        ))}
      </div>
      {footerNote ? (
        <div className="mt-2 border-t border-[var(--ea-divider)] pt-1.5 text-[10px] leading-snug text-[var(--ea-ink-muted)]">
          {footerNote}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Spring-following cursor tooltip for custom SVG diagrams & small multiples.
 * Clamps within [0, containerWidth] x [0, containerHeight] so it never overflows plot edges.
 */
export function FloatingChartTooltip({
  visible,
  x,
  y,
  containerWidth,
  containerHeight,
  header,
  rows,
  footerNote,
}: {
  visible: boolean;
  x: number;
  y: number;
  containerWidth: number;
  containerHeight: number;
  header?: string;
  rows: ReadonlyArray<ChartTooltipRow>;
  footerNote?: string;
}) {
  const { enabled } = useMotionSafe();
  const estWidth = 224;
  const estHeight = 52 + Math.min(rows.length, 6) * 24;
  const maxX = Math.max(8, containerWidth - estWidth - 8);
  const maxY = Math.max(8, containerHeight - estHeight - 8);
  const preferredLeft = x + 14 > maxX ? x - estWidth - 14 : x + 14;
  const targetLeft = Math.max(8, Math.min(maxX, preferredLeft));
  const targetTop = Math.max(8, Math.min(maxY, y - 16));

  const springLeft = useSpring(targetLeft, CHART_TOOLTIP_SPRING);
  const springTop = useSpring(targetTop, CHART_TOOLTIP_SPRING);

  useEffect(() => {
    if (!enabled) {
      springLeft.jump(targetLeft);
      springTop.jump(targetTop);
    } else {
      springLeft.set(targetLeft);
      springTop.set(targetTop);
    }
  }, [targetLeft, targetTop, enabled, springLeft, springTop]);

  if (!visible || (!header && rows.length === 0)) return null;

  return (
    <motion.div
      style={{
        left: 0,
        top: 0,
        x: enabled ? springLeft : targetLeft,
        y: enabled ? springTop : targetTop,
        transformOrigin: x + 14 > maxX ? "top right" : "top left",
      }}
      initial={enabled ? { opacity: 0, scale: 0.96 } : false}
      animate={{ opacity: 1, scale: 1 }}
      transition={
        enabled
          ? { duration: MOTION.durations.chartTooltip, ease: CHART_EASE }
          : INSTANT_TRANSITION
      }
      className="pointer-events-none absolute z-30"
    >
      <ChartTooltipCard header={header} rows={rows} footerNote={footerNote} />
    </motion.div>
  );
}

interface RechartsPayloadEntry {
  dataKey?: string | number;
  name?: string | number;
  value?: number | string | readonly (number | string)[];
  color?: string;
  stroke?: string;
  fill?: string;
  payload?: Record<string, unknown>;
}

export interface UnifiedRechartsTooltipProps {
  active?: boolean;
  label?: string | number;
  payload?: ReadonlyArray<RechartsPayloadEntry>;
  currency?: string;
  formatValue?: (value: number, entry: RechartsPayloadEntry) => string;
  resolveDeltaPct?: (entry: RechartsPayloadEntry) => number | null | undefined;
  headerFormatter?: (label: string, payload: ReadonlyArray<RechartsPayloadEntry>) => string;
  footerNote?: string | ((label: string, payload: ReadonlyArray<RechartsPayloadEntry>) => string | undefined);
  hiddenKeys?: ReadonlySet<string>;
}

/**
 * Single shared Recharts tooltip renderer across all line/area/bar/pie charts.
 * Shows period header, 8px series dot, right-aligned tabular currency/numeric value, and optional delta arrow (max 6 rows).
 */
export function ChartTooltip({
  active,
  label,
  payload,
  currency = "BDT",
  formatValue,
  resolveDeltaPct,
  headerFormatter,
  footerNote,
  hiddenKeys,
}: UnifiedRechartsTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const filtered = payload.filter((entry) => {
    const k = String(entry.dataKey ?? entry.name ?? "");
    if (hiddenKeys?.has(k)) return false;
    if (Array.isArray(entry.value)) return entry.value.length === 2;
    return entry.value !== null && entry.value !== undefined;
  });

  if (filtered.length === 0) return null;

  const rawHeader = String(label ?? filtered[0]?.payload?.month ?? filtered[0]?.name ?? "");
  const header = headerFormatter ? headerFormatter(rawHeader, filtered) : rawHeader;

  const rows: ChartTooltipRow[] = filtered.slice(0, 6).map((entry, idx) => {
    const key = String(entry.dataKey ?? entry.name ?? idx);
    let formatted = "";
    if (Array.isArray(entry.value) && entry.value.length === 2) {
      formatted = `${formatCurrency(Number(entry.value[0] ?? 0), currency, { compact: true })} – ${formatCurrency(Number(entry.value[1] ?? 0), currency, { compact: true })}`;
    } else {
      const num = Number(entry.value ?? 0);
      formatted = formatValue ? formatValue(num, entry) : formatCurrency(num, currency);
    }

    const rawColor = entry.color || entry.stroke || entry.fill || "var(--color-primary)";
    const color =
      typeof rawColor === "string" && rawColor.startsWith("url(")
        ? "var(--color-accent-emerald)"
        : rawColor;

    return {
      key,
      label: String(entry.name ?? entry.dataKey ?? `Series ${idx + 1}`),
      value: formatted,
      color,
      deltaPct: resolveDeltaPct ? resolveDeltaPct(entry) : null,
    };
  });

  const resolvedFooter =
    typeof footerNote === "function" ? footerNote(rawHeader, filtered) : footerNote;

  return <ChartTooltipCard header={header} rows={rows} footerNote={resolvedFooter} />;
}
