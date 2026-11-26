"use client";

import { useMemo, useState } from "react";
import { formatCurrency } from "@/lib/currency";
import { formatDisplayDate, toIsoDate } from "@/lib/dateUtils";
import {
  buildHeatmapGrid,
  type HeatmapCell,
  type HeatmapDailyDatum,
  type HeatmapSeriesKind,
} from "@/lib/heatmap";
import { cn } from "@/lib/utils";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { ChartEmptyState, ChartErrorState, ChartSkeleton } from "@/components/charts/kit";

export interface ActivityHeatmapProps {
  dailySeries: ReadonlyArray<HeatmapDailyDatum>;
  currency: string;
  mode: "year" | "month";
  monthKey?: string;
  defaultSeries?: HeatmapSeriesKind;
  showSeriesToggle?: boolean;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  className?: string;
}

const EXPENSE_RAMP: Record<0 | 1 | 2 | 3 | 4 | 5, string> = {
  0: "bg-[var(--ea-surface-2)] border border-[var(--ea-border)]",
  1: "bg-accent-rose/20 border border-accent-rose/25",
  2: "bg-accent-rose/40 border border-accent-rose/45",
  3: "bg-accent-rose/60 border border-accent-rose/65",
  4: "bg-accent-rose/80 border border-accent-rose/85",
  5: "bg-accent-rose border border-accent-rose",
};

const EARNING_RAMP: Record<0 | 1 | 2 | 3 | 4 | 5, string> = {
  0: "bg-[var(--ea-surface-2)] border border-[var(--ea-border)]",
  1: "bg-accent-emerald/20 border border-accent-emerald/25",
  2: "bg-accent-emerald/40 border border-accent-emerald/45",
  3: "bg-accent-emerald/60 border border-accent-emerald/65",
  4: "bg-accent-emerald/80 border border-accent-emerald/85",
  5: "bg-accent-emerald border border-accent-emerald",
};

const ROW_DAY_LABELS = ["Mon", "", "Wed", "", "Fri", "", ""] as const;

export function ActivityHeatmap({
  dailySeries,
  currency,
  mode,
  monthKey,
  defaultSeries = "expense",
  showSeriesToggle = true,
  loading = false,
  error,
  onRetry,
  className,
}: ActivityHeatmapProps) {
  const [series, setSeries] = useState<HeatmapSeriesKind>(defaultSeries);
  const [hovered, setHovered] = useState<HeatmapCell | null>(null);
  const [hasToggledWave, setHasToggledWave] = useState(false);

  const todayIso = toIsoDate();

  const grid = useMemo(
    () =>
      buildHeatmapGrid({
        dailySeries,
        series,
        mode,
        monthKey,
      }),
    [dailySeries, series, mode, monthKey]
  );

  if (loading) return <ChartSkeleton kind="heatmap" size="md" />;
  if (error) return <ChartErrorState message={error} onRetry={onRetry} size="md" />;

  const hasAnyInYearOrSeries = dailySeries.some((d) => d.earning > 0 || d.expense > 0);
  if (dailySeries.length === 0 || !hasAnyInYearOrSeries) {
    return (
      <ChartEmptyState
        title="No calendar activity recorded yet"
        hint="Log income or expenses to illuminate your 365-day cash flow rhythm."
        size="sm"
      />
    );
  }

  const ramp = series === "earning" ? EARNING_RAMP : EXPENSE_RAMP;
  const seriesLabel = series === "earning" ? "Earnings" : "Expenses";

  return (
    <div className={cn("space-y-3", className)} data-chart-state="ready">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-[var(--ea-ink-secondary)] flex flex-wrap items-center gap-2">
          <span className="font-semibold text-[var(--ea-ink)] tabular-nums">
            {formatCurrency(grid.totalValue, currency)}
          </span>
          <span>
            {seriesLabel.toLowerCase()} across {grid.activeDays} active{" "}
            {grid.activeDays === 1 ? "day" : "days"}
          </span>
        </div>

        {showSeriesToggle ? (
          <SegmentedControl
            layoutId={`hm-series-${mode}`}
            value={series}
            onChange={(next) => {
              setHasToggledWave(true);
              setSeries(next);
              setHovered(null);
            }}
            options={[
              { value: "expense", label: "EXPENSES" },
              { value: "earning", label: "EARNINGS" },
            ]}
          />
        ) : null}
      </div>

      {/* Interactive Tooltip Readout Bar (glass card styling, zero layout jump) */}
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-[32px] items-center justify-between rounded-[var(--ea-radius-md)] border border-[var(--ea-border-strong)] bg-[var(--ea-glass)] backdrop-blur-md px-3 py-1.5 text-xs"
      >
        {hovered ? (
          <>
            <span className="font-medium text-[var(--ea-ink)]">
              {hovered.weekdayLabel}, {formatDisplayDate(hovered.date)}
              {hovered.date === todayIso ? (
                <span className="ml-2 rounded-[var(--radius-pill)] bg-primary/15 px-1.5 py-0.5 text-[10px] font-bold text-[var(--ea-primary-text)]">
                  Today
                </span>
              ) : null}
            </span>
            <span
              className={cn(
                "font-semibold tabular-nums",
                series === "earning" ? "text-[var(--ea-emerald-text)]" : "text-[var(--ea-rose-text)]"
              )}
            >
              {seriesLabel}: {formatCurrency(hovered.value, currency)}
            </span>
          </>
        ) : (
          <span className="text-[var(--ea-ink-muted)]">
            {grid.maxValue === 0
              ? `No ${seriesLabel.toLowerCase()} recorded in this range.`
              : `Hover or focus any day cell to inspect daily ${seriesLabel.toLowerCase()}.`}
          </span>
        )}
      </div>

      {mode === "year" ? (
        <div className="relative">
          {/* Mobile horizontal scroll fade edges */}
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-4 bg-gradient-to-r from-[var(--ea-surface)] to-transparent md:hidden" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-6 bg-gradient-to-l from-[var(--ea-surface)] to-transparent md:hidden" />

          <div className="overflow-x-auto pb-1">
            <div className="inline-flex flex-col gap-1 min-w-[680px]">
              {/* Month labels row */}
              <div className="flex items-center gap-1 pl-9 text-[10px] font-semibold uppercase tracking-wider text-[var(--ea-ink-muted)]">
                {grid.weeks.map((week) => (
                  <div key={week.weekIndex} className="w-3 shrink-0 text-left">
                    {week.monthLabel ? <span>{week.monthLabel}</span> : null}
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                {/* Fixed-width Mon / Wed / Fri weekday rail */}
                <div className="grid grid-rows-7 gap-1 w-7 shrink-0 text-[10px] font-medium text-[var(--ea-ink-muted)]">
                  {ROW_DAY_LABELS.map((lbl, idx) => (
                    <span key={idx} className="h-3 leading-3 flex items-center">
                      {lbl}
                    </span>
                  ))}
                </div>

                {/* Week columns with 300ms stagger color wave on Expenses <-> Earnings toggle */}
                <div className="flex gap-1">
                  {grid.weeks.map((week, wIdx) => (
                    <div key={week.weekIndex} className="grid grid-rows-7 gap-1">
                      {week.cells.map((cell) => {
                        if (!cell.inRange) {
                          return (
                            <span
                              key={cell.date}
                              className="h-3 w-3 opacity-0 pointer-events-none"
                            />
                          );
                        }
                        const isToday = cell.date === todayIso;
                        const waveDelayMs = hasToggledWave
                          ? Math.min(300, Math.round((wIdx / Math.max(1, grid.weeks.length - 1)) * 300))
                          : 0;

                        return (
                          <button
                            key={cell.date}
                            type="button"
                            onMouseEnter={() => setHovered(cell)}
                            onFocus={() => setHovered(cell)}
                            onMouseLeave={() => setHovered(null)}
                            style={
                              hasToggledWave
                                ? { transitionDelay: `${waveDelayMs}ms` }
                                : undefined
                            }
                            aria-label={`${cell.weekdayLabel} ${cell.date}: ${seriesLabel} ${formatCurrency(cell.value, currency)}`}
                            className={cn(
                              "h-3 w-3 rounded-[2px] cursor-pointer transition-[background-color,border-color,transform] duration-200 hover:scale-125 hover:z-10 focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]",
                              ramp[cell.level],
                              isToday
                                ? "ring-[1.5px] ring-primary ring-offset-1 ring-offset-[var(--ea-surface)] z-10"
                                : ""
                            )}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Month calendar-aligned MON-SUN heatmap */
        <div className="space-y-2">
          <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-bold uppercase tracking-wider text-[var(--ea-ink-muted)]">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
          <div className="grid grid-rows-[auto] gap-1.5">
            {(() => {
              const rowMajor: HeatmapCell[] = [];
              for (const w of grid.weeks) {
                for (const c of w.cells) rowMajor.push(c);
              }
              return (
                <div className="grid grid-cols-7 gap-1.5">
                  {rowMajor.map((cell, idx) => {
                    if (!cell.inRange) {
                      return (
                        <div
                          key={`pad-${cell.date}`}
                          className="h-8 rounded-[var(--ea-radius-sm)] bg-transparent"
                        />
                      );
                    }
                    const isToday = cell.date === todayIso;
                    const waveDelayMs = hasToggledWave
                      ? Math.min(300, Math.round((idx / Math.max(1, rowMajor.length - 1)) * 300))
                      : 0;

                    return (
                      <button
                        key={cell.date}
                        type="button"
                        onMouseEnter={() => setHovered(cell)}
                        onFocus={() => setHovered(cell)}
                        onMouseLeave={() => setHovered(null)}
                        style={
                          hasToggledWave
                            ? { transitionDelay: `${waveDelayMs}ms` }
                            : undefined
                        }
                        aria-label={`${cell.weekdayLabel} ${cell.date}: ${seriesLabel} ${formatCurrency(cell.value, currency)}`}
                        className={cn(
                          "h-8 rounded-[var(--ea-radius-sm)] flex items-center justify-center text-[11px] font-semibold tabular-nums cursor-pointer transition-[background-color,border-color,transform] duration-200 hover:scale-[1.06] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]",
                          ramp[cell.level],
                          cell.level >= 4 ? "text-white" : "text-[var(--ea-ink)]",
                          isToday
                            ? "ring-[1.5px] ring-primary ring-offset-1 ring-offset-[var(--ea-surface)]"
                            : ""
                        )}
                      >
                        {Number(cell.date.slice(-2))}
                      </button>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Bottom-right gradient LESS -> MORE legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--ea-ink-muted)]">
        <span>Peak: {formatCurrency(grid.maxValue, currency)}</span>
        <div className="flex items-center gap-1.5">
          <span>LESS</span>
          <div className="flex items-center gap-1">
            {([0, 1, 2, 3, 4, 5] as const).map((lvl) => (
              <span
                key={lvl}
                title={
                  lvl === 0
                    ? "No data"
                    : `Up to ${formatCurrency(grid.stepThresholds[lvl - 1] ?? 0, currency)}`
                }
                className={cn("h-3 w-3 rounded-[2px]", ramp[lvl])}
              />
            ))}
          </div>
          <span>MORE</span>
        </div>
      </div>
    </div>
  );
}
