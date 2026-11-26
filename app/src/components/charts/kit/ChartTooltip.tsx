"use client";

import { formatCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";

export interface ChartTooltipRow {
  key: string;
  label: string;
  value: string;
  color: string;
  deltaPct?: number | null;
}

export function ChartTooltipCard({
  header,
  rows,
  className,
}: {
  header?: string;
  rows: ReadonlyArray<ChartTooltipRow>;
  className?: string;
}) {
  const capped = rows.slice(0, 6);
  if (!header && capped.length === 0) return null;

  return (
    <div
      className={cn(
        "min-w-[180px] max-w-[270px] rounded-[var(--ea-radius-md)] border border-[var(--ea-border-strong)] px-3 py-2.5 text-xs backdrop-blur-md shadow-[var(--ea-elev-3)]",
        "bg-[var(--ea-glass)] text-[var(--ea-ink)]",
        className
      )}
    >
      {header ? (
        <div className="mb-2 border-b border-[var(--ea-divider)] pb-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--ea-ink-muted)]">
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
              <span>{row.value}</span>
              {typeof row.deltaPct === "number" && Number.isFinite(row.deltaPct) ? (
                <span
                  className={cn(
                    "text-[10px] font-bold tabular-nums",
                    row.deltaPct > 0
                      ? "text-[var(--ea-emerald-text)]"
                      : row.deltaPct < 0
                        ? "text-[var(--ea-rose-text)]"
                        : "text-[var(--ea-ink-muted)]"
                  )}
                >
                  {row.deltaPct > 0 ? "↑" : row.deltaPct < 0 ? "↓" : "→"}
                  {Math.abs(row.deltaPct)}%
                </span>
              ) : null}
            </span>
          </div>
        ))}
      </div>
    </div>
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
  hiddenKeys?: ReadonlySet<string>;
}

/**
 * Single shared Recharts tooltip renderer across all line/area/bar/pie charts.
 * Shows date header, 8px series dot, right-aligned tabular currency/numeric value, and optional delta arrow (max 6 rows).
 */
export function ChartTooltip({
  active,
  label,
  payload,
  currency = "BDT",
  formatValue,
  resolveDeltaPct,
  headerFormatter,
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

  return <ChartTooltipCard header={header} rows={rows} />;
}
