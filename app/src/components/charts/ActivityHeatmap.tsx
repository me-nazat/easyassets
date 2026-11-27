"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { formatCurrency } from "@/lib/currency";
import { addDaysIso, formatDisplayDate, toIsoDate } from "@/lib/dateUtils";
import {
  buildHeatmapGrid,
  type HeatmapCell,
  type HeatmapDailyDatum,
  type HeatmapSeriesKind,
} from "@/lib/heatmap";
import { useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { Money } from "@/components/ui/Money";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { ChartEmptyState, ChartErrorState, ChartSkeleton } from "@/components/charts/kit";

export interface ActivityHeatmapProps {
  dailySeries: ReadonlyArray<HeatmapDailyDatum>;
  currency: string;
  mode: "year" | "month";
  monthKey?: string;
  defaultSeries?: HeatmapSeriesKind;
  showSeriesToggle?: boolean;
  rippleOriginDate?: string | null;
  onSelectDate?: (date: string) => void;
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

const ROW_DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

function findRippleCoord(
  weeks: ReadonlyArray<{ cells: ReadonlyArray<HeatmapCell> }>,
  targetDate: string | null
): { wIdx: number; dIdx: number } | null {
  if (!targetDate) return null;
  for (let wIdx = 0; wIdx < weeks.length; wIdx++) {
    const cells = weeks[wIdx].cells;
    for (let dIdx = 0; dIdx < cells.length; dIdx++) {
      if (cells[dIdx].inRange && cells[dIdx].date === targetDate) {
        return { wIdx, dIdx };
      }
    }
  }
  return null;
}

export function ActivityHeatmap({
  dailySeries,
  currency,
  mode,
  monthKey,
  defaultSeries = "expense",
  showSeriesToggle = true,
  rippleOriginDate = null,
  onSelectDate,
  loading = false,
  error,
  onRetry,
  className,
}: ActivityHeatmapProps) {
  const { enabled } = useMotionSafe();
  const [series, setSeries] = useState<HeatmapSeriesKind>(defaultSeries);
  const [hovered, setHovered] = useState<HeatmapCell | null>(null);
  const [hasToggledWave, setHasToggledWave] = useState(false);
  const [internalRippleDate, setInternalRippleDate] = useState<string | null>(null);
  const [rippleNonce, setRippleNonce] = useState(0);
  const cellRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const activeRippleDate = rippleOriginDate ?? internalRippleDate;
  const todayIso = toIsoDate();

  const formatHeatmapAriaDate = (iso: string) =>
    new Intl.DateTimeFormat("en-US", {
      timeZone: "UTC",
      month: "long",
      day: "numeric",
      year: "numeric",
    }).format(new Date(`${iso.slice(0, 10)}T00:00:00Z`));

  useEffect(() => {
    if (!rippleOriginDate) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRippleNonce((n) => n + 1);
  }, [rippleOriginDate]);

  const dailyLookup = useMemo(() => {
    const map = new Map<string, HeatmapDailyDatum>();
    for (const item of dailySeries) {
      map.set(item.date, item);
    }
    return map;
  }, [dailySeries]);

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

  const summaryStats = useMemo(() => {
    let peakDate: string | null = null;
    let peakVal = 0;
    for (const week of grid.weeks) {
      for (const cell of week.cells) {
        if (!cell.inRange) continue;
        if (cell.value > peakVal) {
          peakVal = cell.value;
          peakDate = cell.date;
        }
      }
    }
    const avg = grid.activeDays > 0 ? Math.round(grid.totalValue / grid.activeDays) : 0;
    return {
      total: grid.totalValue,
      activeAvg: avg,
      peakDate,
      peakVal: grid.maxValue,
    };
  }, [grid]);

  const rippleCoord = findRippleCoord(grid.weeks, activeRippleDate);

  if (loading) return <ChartSkeleton kind="heatmap" size="md" />;
  if (error) return <ChartErrorState message={error} onRetry={onRetry} size="md" />;

  const hasAnyInYearOrSeries = dailySeries.some((d) => d.earning > 0 || d.expense > 0);
  if (dailySeries.length === 0 || !hasAnyInYearOrSeries) {
    return (
      <ChartEmptyState
        illustration="transactions"
        title="No calendar activity recorded yet"
        hint="Log income or expenses to illuminate your 365-day cash flow rhythm."
        actionLabel="Add a transaction"
        actionHref="/transactions"
        size="sm"
      />
    );
  }

  const ramp = series === "earning" ? EARNING_RAMP : EXPENSE_RAMP;
  const seriesLabel = series === "earning" ? "Earnings" : "Expenses";
  const hoveredDatum = hovered ? dailyLookup.get(hovered.date) : undefined;
  const hoveredBothStreams = Boolean(
    hoveredDatum && hoveredDatum.earning > 0 && hoveredDatum.expense > 0
  );

  function handleCellSelect(date: string) {
    setInternalRippleDate(date);
    setRippleNonce((n) => n + 1);
    onSelectDate?.(date);
  }

  function handleCellKeyDown(e: KeyboardEvent<HTMLButtonElement>, currentDate: string) {
    const inRangeDates = grid.weeks.flatMap((w) =>
      w.cells.filter((c) => c.inRange).map((c) => c.date)
    );
    if (inRangeDates.length === 0) return;

    let targetDate: string | null = null;
    if (e.key === "ArrowRight") {
      targetDate = mode === "year" ? addDaysIso(currentDate, 7) : addDaysIso(currentDate, 1);
    } else if (e.key === "ArrowLeft") {
      targetDate = mode === "year" ? addDaysIso(currentDate, -7) : addDaysIso(currentDate, -1);
    } else if (e.key === "ArrowDown") {
      targetDate = mode === "year" ? addDaysIso(currentDate, 1) : addDaysIso(currentDate, 7);
    } else if (e.key === "ArrowUp") {
      targetDate = mode === "year" ? addDaysIso(currentDate, -1) : addDaysIso(currentDate, -7);
    } else if (e.key === "Home") {
      targetDate = inRangeDates[0];
    } else if (e.key === "End") {
      targetDate = inRangeDates[inRangeDates.length - 1];
    }

    if (!targetDate) return;
    const btn = cellRefs.current.get(targetDate);
    if (btn) {
      e.preventDefault();
      btn.focus();
    }
  }

  return (
    <div className={cn("space-y-3", className)} data-chart-state="ready">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-[var(--ea-ink-secondary)] flex flex-wrap items-center gap-2">
          <span className="font-semibold text-[var(--ea-ink)] tabular-nums">
            <Money value={grid.totalValue} currency={currency} />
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
              if (hovered) {
                const datum = dailyLookup.get(hovered.date);
                const nextVal = datum ? (next === "earning" ? datum.earning : datum.expense) : 0;
                setHovered({ ...hovered, value: nextVal });
              }
            }}
            options={[
              { value: "expense", label: "EXPENSES" },
              { value: "earning", label: "EARNINGS" },
            ]}
          />
        ) : null}
      </div>

      {/* Interactive Readout Bar with Cross-Stream Inspection */}
      <div
        role="status"
        aria-live="polite"
        className="flex flex-wrap min-h-[34px] items-center justify-between gap-2 rounded-[var(--ea-radius-md)] border border-[var(--ea-border-strong)] bg-[var(--ea-glass)] backdrop-blur-md px-3 py-1.5 text-xs"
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
              {hoveredBothStreams ? (
                <span className="ml-2 rounded-[var(--radius-pill)] border border-primary/25 bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ea-primary-text)]">
                  Both views
                </span>
              ) : null}
            </span>
            <span className="inline-flex flex-wrap items-center gap-3 font-semibold tabular-nums">
              <span
                className={
                  series === "earning"
                    ? "text-[var(--ea-emerald-text)]"
                    : "text-[var(--ea-rose-text)]"
                }
              >
                {seriesLabel}: <Money value={hovered.value} currency={currency} />
              </span>
              {hoveredBothStreams && hoveredDatum ? (
                <span className="text-[11px] font-medium text-[var(--ea-ink-secondary)]">
                  {series === "earning"
                    ? <>Out: <Money value={hoveredDatum.expense} currency={currency} /></>
                    : <>In: <Money value={hoveredDatum.earning} currency={currency} /></>}
                </span>
              ) : null}
            </span>
          </>
        ) : (
          <span className="text-[var(--ea-ink-muted)]">
            {grid.maxValue === 0
              ? `No ${seriesLabel.toLowerCase()} recorded in this range.`
              : `Hover or select any cell; outlined cells record both earnings and expenses.`}
          </span>
        )}
      </div>

      {mode === "year" ? (
        <div className="relative">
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
                {/* Full Mon-Sun weekday rail */}
                <div className="grid grid-rows-7 gap-1 w-7 shrink-0 text-[9.5px] font-medium text-[var(--ea-ink-muted)]">
                  {ROW_DAY_LABELS.map((lbl) => (
                    <span key={lbl} className="h-3 leading-3 flex items-center">
                      {lbl}
                    </span>
                  ))}
                </div>

                {/* Week columns with 300ms color transition & cross-stream highlight */}
                <div className="flex gap-1">
                  {grid.weeks.map((week, wIdx) => (
                    <div key={week.weekIndex} className="grid grid-rows-7 gap-1">
                      {week.cells.map((cell, dIdx) => {
                        if (!cell.inRange) {
                          return (
                            <span
                              key={cell.date}
                              className="h-3 w-3 opacity-0 pointer-events-none"
                            />
                          );
                        }
                        const datum = dailyLookup.get(cell.date);
                        const hasBoth = Boolean(datum && datum.earning > 0 && datum.expense > 0);
                        const isHoveredMatch = hovered?.date === cell.date;
                        const isToday = cell.date === todayIso;
                        const rippleDist =
                          rippleCoord !== null
                            ? Math.abs(wIdx - rippleCoord.wIdx) + Math.abs(dIdx - rippleCoord.dIdx)
                            : -1;
                        const isRippleHit =
                          enabled && rippleNonce > 0 && rippleDist >= 0 && rippleDist <= 6;
                        const waveDelayMs =
                          enabled && hasToggledWave
                            ? Math.min(300, Math.round((wIdx / Math.max(1, grid.weeks.length - 1)) * 300))
                            : 0;
                        const animDelayMs = isRippleHit
                          ? rippleDist * 22
                          : Math.min(dIdx * 8 + wIdx * 4, 340);

                        return (
                          <button
                            key={isRippleHit ? `${cell.date}-r-${rippleNonce}` : cell.date}
                            ref={(el) => {
                              if (el) cellRefs.current.set(cell.date, el);
                              else cellRefs.current.delete(cell.date);
                            }}
                            type="button"
                            onMouseEnter={() => setHovered(cell)}
                            onFocus={() => setHovered(cell)}
                            onMouseLeave={() => setHovered(null)}
                            onClick={() => handleCellSelect(cell.date)}
                            onKeyDown={(e) => handleCellKeyDown(e, cell.date)}
                            style={
                              enabled
                                ? {
                                    transitionDelay: hasToggledWave ? `${waveDelayMs}ms` : undefined,
                                    animationDelay: `${animDelayMs}ms`,
                                  }
                                : undefined
                            }
                            aria-label={`${formatHeatmapAriaDate(cell.date)}, ${seriesLabel.toLowerCase()} ${formatCurrency(cell.value, currency)}`}
                            className={cn(
                              "relative h-3 w-3 rounded-[2px] cursor-pointer transition-[background-color,border-color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-125 hover:z-10 focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]",
                              enabled &&
                                (isRippleHit
                                  ? "ea-heatmap-cell-ripple"
                                  : !hasToggledWave
                                    ? "ea-heatmap-cell-enter"
                                    : ""),
                              ramp[cell.level],
                              hasBoth && "ring-1 ring-primary/50",
                              isToday || cell.date === activeRippleDate || isHoveredMatch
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
            {ROW_DAY_LABELS.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
          <div className="grid grid-rows-[auto] gap-1.5">
            {(() => {
              const rowMajor: HeatmapCell[] = [];
              for (const w of grid.weeks) {
                for (const c of w.cells) rowMajor.push(c);
              }
              const monthRippleIdx = activeRippleDate
                ? rowMajor.findIndex((c) => c.inRange && c.date === activeRippleDate)
                : -1;
              const originRow = monthRippleIdx >= 0 ? Math.floor(monthRippleIdx / 7) : -1;
              const originCol = monthRippleIdx >= 0 ? monthRippleIdx % 7 : -1;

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
                    const datum = dailyLookup.get(cell.date);
                    const hasBoth = Boolean(datum && datum.earning > 0 && datum.expense > 0);
                    const isHoveredMatch = hovered?.date === cell.date;
                    const isToday = cell.date === todayIso;
                    const row = Math.floor(idx / 7);
                    const col = idx % 7;
                    const rippleDist =
                      originRow >= 0
                        ? Math.abs(row - originRow) + Math.abs(col - originCol)
                        : -1;
                    const isRippleHit =
                      enabled && rippleNonce > 0 && rippleDist >= 0 && rippleDist <= 5;
                    const waveDelayMs =
                      enabled && hasToggledWave
                        ? Math.min(300, Math.round((idx / Math.max(1, rowMajor.length - 1)) * 300))
                        : 0;
                    const animDelayMs = isRippleHit ? rippleDist * 28 : (row + col) * 14;

                    return (
                      <button
                        key={isRippleHit ? `${cell.date}-mr-${rippleNonce}` : cell.date}
                        ref={(el) => {
                          if (el) cellRefs.current.set(cell.date, el);
                          else cellRefs.current.delete(cell.date);
                        }}
                        type="button"
                        onMouseEnter={() => setHovered(cell)}
                        onFocus={() => setHovered(cell)}
                        onMouseLeave={() => setHovered(null)}
                        onClick={() => handleCellSelect(cell.date)}
                        onKeyDown={(e) => handleCellKeyDown(e, cell.date)}
                        style={
                          enabled
                            ? {
                                transitionDelay: hasToggledWave ? `${waveDelayMs}ms` : undefined,
                                animationDelay: `${animDelayMs}ms`,
                              }
                            : undefined
                        }
                        aria-label={`${formatHeatmapAriaDate(cell.date)}, ${seriesLabel.toLowerCase()} ${formatCurrency(cell.value, currency)}`}
                        className={cn(
                          "relative h-8 rounded-[var(--ea-radius-sm)] flex items-center justify-center text-[11px] font-semibold tabular-nums cursor-pointer transition-[background-color,border-color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.06] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]",
                          enabled &&
                            (isRippleHit
                              ? "ea-heatmap-cell-ripple"
                              : !hasToggledWave
                                ? "ea-heatmap-cell-enter"
                                : ""),
                          ramp[cell.level],
                          cell.level >= 4
                            ? series === "earning"
                              ? "text-[#042319]"
                              : "text-white"
                            : "text-[var(--ea-ink)]",
                          hasBoth && "ring-1 ring-primary/50",
                          isToday || cell.date === activeRippleDate || isHoveredMatch
                            ? "ring-[1.5px] ring-primary ring-offset-1 ring-offset-[var(--ea-surface)]"
                            : ""
                        )}
                      >
                        {Number(cell.date.slice(-2))}
                        {hasBoth ? (
                          <span
                            aria-hidden="true"
                            className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-primary"
                          />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Period Summary Strip (Total, Active Average, Peak Day) */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/35 px-3 py-2 text-xs">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ea-ink-muted)] block">
            {mode === "month" ? "Month" : "Year"} Total
          </span>
          <span className="font-heading font-semibold tabular-nums text-[var(--ea-ink)]">
            <Money value={summaryStats.total} currency={currency} />
          </span>
        </div>
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ea-ink-muted)] block">
            Active Daily Average
          </span>
          <span className="font-heading font-semibold tabular-nums text-[var(--ea-ink)]">
            <Money value={summaryStats.activeAvg} currency={currency} />
          </span>
        </div>
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ea-ink-muted)] block">
            Peak Day
          </span>
          <span className="font-heading font-semibold tabular-nums text-[var(--ea-ink)]">
            {summaryStats.peakDate ? (
              <>
                <Money value={summaryStats.peakVal} currency={currency} compact /> ({formatDisplayDate(summaryStats.peakDate)})
              </>
            ) : (
              "—"
            )}
          </span>
        </div>
      </div>

      {/* Bottom-right gradient LESS -> MORE legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--ea-ink-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
          Dual-stream day ring
        </span>
        <div className="flex items-center gap-1.5">
          <span>LESS</span>
          <div className="flex items-center gap-1">
            {([0, 1, 2, 3, 4, 5] as const).map((lvl) => (
              <span
                key={lvl}
                title={
                  lvl === 0
                    ? "No entries logged"
                    : `Up to ${formatCurrency(grid.stepThresholds[lvl - 1] ?? 0, currency)}`
                }
                className={cn("h-3 w-3 rounded-[2px] transition-colors duration-300", ramp[lvl])}
              />
            ))}
          </div>
          <span>MORE</span>
        </div>
      </div>
    </div>
  );
}
