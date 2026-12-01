"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { formatCurrency } from "@/lib/currency";
import { addDaysIso, formatDisplayDate, toIsoDate } from "@/lib/dateUtils";
import {
  buildHeatmapGrid,
  computeHeatmapMonthHeaders,
  type HeatmapCell,
  type HeatmapDailyDatum,
  type HeatmapSeriesKind,
} from "@/lib/heatmap";
import { INSTANT_TRANSITION, MOTION, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { Money } from "@/components/ui/Money";
import { MotionTabPanel } from "@/components/ui/MotionList";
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

const HEATMAP_ARIA_DF = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "long",
  day: "numeric",
  year: "numeric",
});
const ARIA_DATE_CACHE = new Map<string, string>();

function formatHeatmapAriaDateCached(iso: string): string {
  const key = iso.slice(0, 10);
  let formatted = ARIA_DATE_CACHE.get(key);
  if (!formatted) {
    formatted = HEATMAP_ARIA_DF.format(new Date(`${key}T00:00:00Z`));
    ARIA_DATE_CACHE.set(key, formatted);
  }
  return formatted;
}

interface HeatmapYearCellProps {
  date: string;
  level: 0 | 1 | 2 | 3 | 4 | 5;
  hasBoth: boolean;
  isHighlighted: boolean;
  animClass: string;
  animDelayMs: number;
  ariaLabel: string;
  enabled: boolean;
  onCellEnter: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onCellFocus: (e: React.FocusEvent<HTMLButtonElement>) => void;
  onCellLeave: () => void;
  onCellClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onCellKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => void;
}

const HeatmapYearCell = memo(function HeatmapYearCell({
  date,
  level,
  hasBoth,
  isHighlighted,
  animClass,
  animDelayMs,
  ariaLabel,
  enabled,
  onCellEnter,
  onCellFocus,
  onCellLeave,
  onCellClick,
  onCellKeyDown,
}: HeatmapYearCellProps) {
  return (
    <button
      type="button"
      data-date={date}
      data-lvl={level}
      onMouseEnter={onCellEnter}
      onFocus={onCellFocus}
      onMouseLeave={onCellLeave}
      onClick={onCellClick}
      onKeyDown={onCellKeyDown}
      style={enabled && animClass ? { animationDelay: `${animDelayMs}ms` } : undefined}
      aria-label={ariaLabel}
      className={cn(
        "ea-hm-cell ea-focus-outline relative h-3 w-3 rounded-[2px] cursor-pointer transition-[transform,filter] duration-[var(--duration-hover)] ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-125 hover:brightness-115 hover:z-10",
        animClass,
        hasBoth && "ring-1 ring-primary/50",
        isHighlighted &&
        "ring-[1.5px] ring-primary ring-offset-1 ring-offset-[var(--ea-surface)] z-10"
      )}
    />
  );
});

interface HeatmapMonthCellProps extends HeatmapYearCellProps {
  dayNum: number;
  textToneClass: string;
}

const HeatmapMonthCell = memo(function HeatmapMonthCell({
  date,
  dayNum,
  level,
  textToneClass,
  hasBoth,
  isHighlighted,
  animClass,
  animDelayMs,
  ariaLabel,
  enabled,
  onCellEnter,
  onCellFocus,
  onCellLeave,
  onCellClick,
  onCellKeyDown,
}: HeatmapMonthCellProps) {
  return (
    <button
      type="button"
      data-date={date}
      data-lvl={level}
      onMouseEnter={onCellEnter}
      onFocus={onCellFocus}
      onMouseLeave={onCellLeave}
      onClick={onCellClick}
      onKeyDown={onCellKeyDown}
      style={enabled && animClass ? { animationDelay: `${animDelayMs}ms` } : undefined}
      aria-label={ariaLabel}
      className={cn(
        "ea-hm-cell ea-focus-outline relative h-8 rounded-[var(--ea-radius-sm)] flex items-center justify-center text-[11px] font-semibold tabular-nums cursor-pointer transition-[transform,filter] duration-[var(--duration-hover)] ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-125 hover:brightness-115 hover:z-10",
        animClass,
        textToneClass,
        hasBoth && "ring-1 ring-primary/50",
        isHighlighted && "ring-[1.5px] ring-primary ring-offset-1 ring-offset-[var(--ea-surface)]"
      )}
    >
      {dayNum}
      {hasBoth ? (
        <span
          aria-hidden="true"
          className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-primary"
        />
      ) : null}
    </button>
  );
});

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

export const ActivityHeatmap = memo(function ActivityHeatmap({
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
  const [seriesDir, setSeriesDir] = useState<1 | -1>(1);
  const [hovered, setHovered] = useState<HeatmapCell | null>(null);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number; w: number } | null>(null);
  const [internalRippleDate, setInternalRippleDate] = useState<string | null>(null);
  const [rippleNonce, setRippleNonce] = useState(0);
  const gridContainerRef = useRef<HTMLDivElement>(null);

  const activeRippleDate = rippleOriginDate ?? internalRippleDate;
  const todayIso = toIsoDate();

  useEffect(() => {
    if (!rippleOriginDate) return;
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

  const gridCellByDate = useMemo(() => {
    const map = new Map<string, HeatmapCell>();
    for (const week of grid.weeks) {
      for (const cell of week.cells) {
        if (cell.inRange) map.set(cell.date, cell);
      }
    }
    return map;
  }, [grid]);

  const inRangeDates = useMemo(() => Array.from(gridCellByDate.keys()), [gridCellByDate]);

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

  const rippleCoord = useMemo(
    () => findRippleCoord(grid.weeks, activeRippleDate),
    [grid.weeks, activeRippleDate]
  );

  const zeroCurrencyLabel = useMemo(() => formatCurrency(0, currency), [currency]);

  const handleCellEnter = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      const date = e.currentTarget.dataset.date;
      if (!date) return;
      const cell = gridCellByDate.get(date);
      if (!cell) return;
      setHovered(cell);
      const box = gridContainerRef.current?.getBoundingClientRect();
      const cellRect = e.currentTarget.getBoundingClientRect();
      if (box) {
        setHoverPos({
          x: cellRect.left - box.left + cellRect.width / 2,
          y: cellRect.top - box.top,
          w: box.width,
        });
      }
    },
    [gridCellByDate]
  );

  const handleCellFocus = useCallback(
    (e: React.FocusEvent<HTMLButtonElement>) => {
      const date = e.currentTarget.dataset.date;
      if (!date) return;
      const cell = gridCellByDate.get(date);
      if (!cell) return;
      setHovered(cell);
      const box = gridContainerRef.current?.getBoundingClientRect();
      const cellRect = e.currentTarget.getBoundingClientRect();
      if (box) {
        setHoverPos({
          x: cellRect.left - box.left + cellRect.width / 2,
          y: cellRect.top - box.top,
          w: box.width,
        });
      }
    },
    [gridCellByDate]
  );

  const handleCellLeave = useCallback(() => {
    setHovered(null);
    setHoverPos(null);
  }, []);

  const handleCellClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      const date = e.currentTarget.dataset.date;
      if (!date) return;
      setInternalRippleDate(date);
      setRippleNonce((n) => n + 1);
      onSelectDate?.(date);
    },
    [onSelectDate]
  );

  const handleCellKeyDown = useCallback(
    (e: KeyboardEvent<HTMLButtonElement>) => {
      const currentDate = e.currentTarget.dataset.date;
      if (!currentDate || inRangeDates.length === 0) return;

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
      const btn = gridContainerRef.current?.querySelector<HTMLButtonElement>(
        `[data-date="${targetDate}"]`
      );
      if (btn) {
        e.preventDefault();
        btn.focus();
      }
    },
    [inRangeDates, mode]
  );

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
  const seriesLower = seriesLabel.toLowerCase();
  const hoveredDatum = hovered ? dailyLookup.get(hovered.date) : undefined;
  const hoveredBothStreams = Boolean(
    hoveredDatum && hoveredDatum.earning > 0 && hoveredDatum.expense > 0
  );

  return (
    <div className={cn("space-y-3", className)} data-chart-state="ready">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MotionTabPanel panelKey={series} direction={seriesDir}>
          <div className="text-xs text-[var(--ea-ink-secondary)] flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[var(--ea-ink)] tabular-nums">
              <Money value={grid.totalValue} currency={currency} />
            </span>
            <span>
              {seriesLabel.toLowerCase()} across {grid.activeDays} active{" "}
              {grid.activeDays === 1 ? "day" : "days"}
            </span>
          </div>
        </MotionTabPanel>

        {showSeriesToggle ? (
          <SegmentedControl
            layoutId={`hm-series-${mode}`}
            value={series}
            onChange={(next) => {
              setSeriesDir(next === "earning" ? 1 : -1);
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

      <div
        ref={gridContainerRef}
        data-hm-series={series}
        style={{ contain: "layout style" }}
        className="ea-hm-scope relative"
      >
        <AnimatePresence>
          {hovered && hoverPos ? (
            <motion.div
              key="heatmap-tooltip"
              role="tooltip"
              initial={
                enabled
                  ? {
                    opacity: 0,
                    scale: 0.94,
                    x: Math.max(8, Math.min(hoverPos.w - 224, hoverPos.x - 104)),
                    y: Math.max(0, hoverPos.y - 78),
                  }
                  : false
              }
              animate={{
                opacity: 1,
                scale: 1,
                x: Math.max(8, Math.min(hoverPos.w - 224, hoverPos.x - 104)),
                y: Math.max(0, hoverPos.y - 82),
              }}
              exit={enabled ? { opacity: 0, scale: 0.94 } : undefined}
              transition={
                enabled
                  ? { duration: MOTION.durations.tooltip, ease: MOTION.easings.emphasized }
                  : INSTANT_TRANSITION
              }
              style={{ left: 0, top: 0 }}
              className="pointer-events-none absolute z-30 min-w-[208px] rounded-[var(--ea-radius-md)] border border-[var(--ea-border-strong)] bg-[var(--ea-glass)] backdrop-blur-md px-3 py-2 text-[11px] shadow-[var(--shadow-elevated)]"
            >
              <div className="mb-1 flex items-center justify-between gap-2 font-semibold text-[var(--ea-ink)]">
                <span>
                  {hovered.weekdayLabel}, {formatDisplayDate(hovered.date)}
                </span>
                {hovered.date === todayIso ? (
                  <span className="rounded-[var(--radius-pill)] bg-primary/15 px-1.5 py-0.5 text-[9px] font-bold text-[var(--ea-primary-text)]">
                    Today
                  </span>
                ) : null}
              </div>
              <div className="space-y-0.5 tabular-nums">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[var(--ea-ink-muted)]">Inflow</span>
                  <span className="font-semibold text-[var(--ea-emerald-text)]">
                    <Money value={hoveredDatum?.earning ?? (series === "earning" ? hovered.value : 0)} currency={currency} />
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[var(--ea-ink-muted)]">Outflow</span>
                  <span className="font-semibold text-[var(--ea-rose-text)]">
                    <Money value={hoveredDatum?.expense ?? (series === "expense" ? hovered.value : 0)} currency={currency} />
                  </span>
                </div>
                {(() => {
                  const inf = hoveredDatum?.earning ?? (series === "earning" ? hovered.value : 0);
                  const out = hoveredDatum?.expense ?? (series === "expense" ? hovered.value : 0);
                  const netDay = inf - out;
                  return (
                    <div className="mt-1 flex items-center justify-between gap-4 border-t border-[var(--ea-divider)] pt-1">
                      <span className="text-[var(--ea-ink-secondary)] font-medium">Net</span>
                      <span
                        className={cn(
                          "font-bold",
                          netDay >= 0 ? "text-[var(--ea-emerald-text)]" : "text-[var(--ea-rose-text)]"
                        )}
                      >
                        {netDay >= 0 ? "+" : "−"}
                        <Money value={Math.abs(netDay)} currency={currency} />
                      </span>
                    </div>
                  );
                })()}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Screen-reader live readout + compact active pill strip without resting instruction clutter */}
        <div
          role="status"
          aria-live="polite"
          className={cn(
            hovered
              ? "flex flex-wrap min-h-[34px] items-center justify-between gap-2 rounded-[var(--ea-radius-md)] border border-[var(--ea-border-strong)] bg-[var(--ea-glass)] backdrop-blur-md px-3 py-1.5 text-xs"
              : "sr-only"
          )}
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
                    Dual-stream
                  </span>
                ) : null}
              </span>
              <span className="inline-flex flex-wrap items-center gap-3 font-semibold tabular-nums">
                <span className="text-[var(--ea-emerald-text)]">
                  In: <Money value={hoveredDatum?.earning ?? (series === "earning" ? hovered.value : 0)} currency={currency} />
                </span>
                <span className="text-[var(--ea-rose-text)]">
                  Out: <Money value={hoveredDatum?.expense ?? (series === "expense" ? hovered.value : 0)} currency={currency} />
                </span>
                {(() => {
                  const inf = hoveredDatum?.earning ?? (series === "earning" ? hovered.value : 0);
                  const out = hoveredDatum?.expense ?? (series === "expense" ? hovered.value : 0);
                  const netDay = inf - out;
                  return (
                    <span className={netDay >= 0 ? "text-[var(--ea-ink)]" : "text-[var(--ea-rose-text)]"}>
                      Net: {netDay >= 0 ? "+" : "−"}
                      <Money value={Math.abs(netDay)} currency={currency} />
                    </span>
                  );
                })()}
              </span>
            </>
          ) : (
            <span>
              {grid.maxValue === 0
                ? `No ${seriesLabel.toLowerCase()} recorded in this range.`
                : `${seriesLabel} calendar active for ${grid.activeDays} days.`}
            </span>
          )}
        </div>

        {mode === "year" ? (
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-5 bg-gradient-to-r from-[var(--ea-surface)] to-transparent" aria-hidden="true" />
            <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-7 bg-gradient-to-l from-[var(--ea-surface)] to-transparent" aria-hidden="true" />

            <div className="overflow-x-auto pb-1">
              <div className="inline-flex flex-col gap-1 min-w-[680px]">
                {/* Positioned, collision-free month labels spanning week columns */}
                {(() => {
                  const headers = computeHeatmapMonthHeaders(grid.weeks);
                  const gridWidthPx = Math.max(0, grid.weeks.length * 16 - 4);
                  return (
                    <div
                      className="relative ml-9 h-4 overflow-hidden text-[10px] font-semibold uppercase tracking-wider text-[var(--ea-ink-muted)]"
                      style={{ width: `${gridWidthPx}px` }}
                    >
                      {headers.map((h) => (
                        <span
                          key={`${h.monthKey}-${h.weekIndex}`}
                          style={{ left: `${h.leftPx}px`, maxWidth: `${h.spanWidthPx}px` }}
                          className="absolute top-0 whitespace-nowrap leading-none truncate"
                        >
                          {h.label}
                        </span>
                      ))}
                    </div>
                  );
                })()}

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
                  <div className={cn("flex gap-1", enabled && "ea-heatmap-grid-enter")}>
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
                          const isHighlighted =
                            cell.date === todayIso ||
                            cell.date === activeRippleDate ||
                            hovered?.date === cell.date;
                          const rippleDist =
                            rippleCoord !== null
                              ? Math.abs(wIdx - rippleCoord.wIdx) + Math.abs(dIdx - rippleCoord.dIdx)
                              : -1;
                          const isRippleHit =
                            enabled && rippleNonce > 0 && rippleDist >= 0 && rippleDist <= 6;
                          const animClass = enabled && isRippleHit ? "ea-heatmap-cell-ripple" : "";
                          const animDelayMs = isRippleHit ? rippleDist * 22 : 0;
                          const ariaVal =
                            cell.value === 0 ? zeroCurrencyLabel : formatCurrency(cell.value, currency);
                          const ariaLabel = `${formatHeatmapAriaDateCached(cell.date)}, ${seriesLower} ${ariaVal}`;

                          return (
                            <HeatmapYearCell
                              key={isRippleHit ? `${cell.date}-r-${rippleNonce}` : cell.date}
                              date={cell.date}
                              level={cell.level}
                              hasBoth={hasBoth}
                              isHighlighted={isHighlighted}
                              animClass={animClass}
                              animDelayMs={animDelayMs}
                              ariaLabel={ariaLabel}
                              enabled={enabled}
                              onCellEnter={handleCellEnter}
                              onCellFocus={handleCellFocus}
                              onCellLeave={handleCellLeave}
                              onCellClick={handleCellClick}
                              onCellKeyDown={handleCellKeyDown}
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
          <div className="space-y-2 overflow-hidden">
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[var(--ea-ink-muted)]">
              <span className="truncate">
                {new Date(`${(monthKey ?? todayIso.slice(0, 7))}-01T00:00:00Z`).toLocaleDateString("en-US", {
                  month: "long",
                  year: "numeric",
                  timeZone: "UTC",
                })}
              </span>
              <span className="shrink-0">MON–SUN CADENCE</span>
            </div>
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
                  <div className={cn("grid grid-cols-7 gap-1.5", enabled && "ea-heatmap-grid-enter")}>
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
                      const isHighlighted =
                        cell.date === todayIso ||
                        cell.date === activeRippleDate ||
                        hovered?.date === cell.date;
                      const row = Math.floor(idx / 7);
                      const col = idx % 7;
                      const rippleDist =
                        originRow >= 0
                          ? Math.abs(row - originRow) + Math.abs(col - originCol)
                          : -1;
                      const isRippleHit =
                        enabled && rippleNonce > 0 && rippleDist >= 0 && rippleDist <= 5;
                      const animClass = enabled && isRippleHit ? "ea-heatmap-cell-ripple" : "";
                      const animDelayMs = isRippleHit ? rippleDist * 28 : 0;
                      const textToneClass =
                        cell.level >= 4
                          ? series === "earning"
                            ? "text-[#042319]"
                            : "text-white"
                          : "text-[var(--ea-ink)]";
                      const ariaVal =
                        cell.value === 0 ? zeroCurrencyLabel : formatCurrency(cell.value, currency);
                      const ariaLabel = `${formatHeatmapAriaDateCached(cell.date)}, ${seriesLower} ${ariaVal}`;

                      return (
                        <HeatmapMonthCell
                          key={isRippleHit ? `${cell.date}-mr-${rippleNonce}` : cell.date}
                          date={cell.date}
                          dayNum={Number(cell.date.slice(-2))}
                          level={cell.level}
                          textToneClass={textToneClass}
                          hasBoth={hasBoth}
                          isHighlighted={isHighlighted}
                          animClass={animClass}
                          animDelayMs={animDelayMs}
                          ariaLabel={ariaLabel}
                          enabled={enabled}
                          onCellEnter={handleCellEnter}
                          onCellFocus={handleCellFocus}
                          onCellLeave={handleCellLeave}
                          onCellClick={handleCellClick}
                          onCellKeyDown={handleCellKeyDown}
                        />
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          </div>
        )}
      </div>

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

      {/* Visible 5-step gradient legend with actual min -> mid -> max threshold ticks */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[10px] font-semibold text-[var(--ea-ink-muted)]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 uppercase tracking-wider">
            <span className="inline-block h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
            Dual-stream ring
          </span>
          <span className="inline-flex items-center gap-1.5 uppercase tracking-wider">
            <span className="inline-block h-2.5 w-2.5 rounded-[2px] border-[1.5px] border-primary" aria-hidden="true" />
            Today
          </span>
        </div>
        <div className="flex flex-col items-end gap-1" data-heatmap-legend="scale">
          <div className="flex items-center gap-1.5">
            <span className="uppercase tracking-wider">Less</span>
            <div className="flex items-center overflow-hidden rounded-[3px] border border-[var(--ea-border)]">
              {([0, 1, 2, 3, 4, 5] as const).map((lvl) => (
                <span
                  key={lvl}
                  title={
                    lvl === 0
                      ? "No entries logged"
                      : `Up to ${formatCurrency(grid.stepThresholds[lvl - 1] ?? 0, currency)}`
                  }
                  className={cn("h-3 w-4 transition-colors duration-[var(--duration-fx)]", ramp[lvl])}
                />
              ))}
            </div>
            <span className="uppercase tracking-wider">More</span>
          </div>
          <div className="flex items-center gap-3 tabular-nums text-[10px] font-medium text-[var(--ea-ink-secondary)]">
            <span>{formatCurrency(0, currency, { compact: true })}</span>
            <span aria-hidden="true">·</span>
            <span>{formatCurrency(grid.stepThresholds[2] ?? Math.round(grid.maxValue * 0.6), currency, { compact: true })}</span>
            <span aria-hidden="true">→</span>
            <span className="font-semibold text-[var(--ea-ink)]">
              {formatCurrency(grid.maxValue, currency, { compact: true })}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
});
