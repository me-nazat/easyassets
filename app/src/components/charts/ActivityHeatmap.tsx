"use client";

import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { formatCurrency } from "@/lib/currency";
import { formatDisplayDate } from "@/lib/dateUtils";
import {
  buildHeatmapGrid,
  type HeatmapCell,
  type HeatmapDailyDatum,
  type HeatmapSeriesKind,
} from "@/lib/heatmap";
import { cn } from "@/lib/utils";
import { SegmentedControl } from "@/components/ui/SegmentedControl";

export interface ActivityHeatmapProps {
  dailySeries: ReadonlyArray<HeatmapDailyDatum>;
  currency: string;
  mode: "year" | "month";
  monthKey?: string;
  defaultSeries?: HeatmapSeriesKind;
  showSeriesToggle?: boolean;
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

const ROW_DAY_LABELS = ["Mon", "", "Wed", "", "Fri", "", "Sun"] as const;

export function ActivityHeatmap({
  dailySeries,
  currency,
  mode,
  monthKey,
  defaultSeries = "expense",
  showSeriesToggle = true,
  className,
}: ActivityHeatmapProps) {
  const reduced = useReducedMotion();
  const [series, setSeries] = useState<HeatmapSeriesKind>(defaultSeries);
  const [hovered, setHovered] = useState<HeatmapCell | null>(null);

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

  const ramp = series === "earning" ? EARNING_RAMP : EXPENSE_RAMP;
  const seriesLabel = series === "earning" ? "Earnings" : "Expenses";

  return (
    <div className={cn("space-y-3", className)}>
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

      {/* Interactive Tooltip Bar (screen-reader + pointer friendly, zero layout shift) */}
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-[30px] items-center justify-between rounded-xl border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/55 px-3 py-1.5 text-xs"
      >
        {hovered ? (
          <>
            <span className="font-medium text-[var(--ea-ink)]">
              {hovered.weekdayLabel}, {formatDisplayDate(hovered.date)}
            </span>
            <span
              className={cn(
                "font-semibold tabular-nums",
                series === "earning" ? "text-accent-emerald" : "text-accent-rose"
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
              {/* Fixed-width weekday rail */}
              <div className="grid grid-rows-7 gap-1 w-7 shrink-0 text-[10px] font-medium text-[var(--ea-ink-muted)]">
                {ROW_DAY_LABELS.map((lbl, idx) => (
                  <span key={idx} className="h-3 leading-3 flex items-center">
                    {lbl}
                  </span>
                ))}
              </div>

              {/* Week columns */}
              <div className="flex gap-1">
                {grid.weeks.map((week, wIdx) => (
                  <div key={week.weekIndex} className="grid grid-rows-7 gap-1">
                    {week.cells.map((cell) =>
                      cell.inRange ? (
                        <motion.button
                          key={`${series}-${cell.date}`}
                          type="button"
                          initial={reduced ? false : { opacity: 0, scale: 0.7 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={
                            reduced
                              ? { duration: 0 }
                              : {
                                  duration: 0.22,
                                  delay: Math.min(wIdx * 0.008, 0.35),
                                  ease: [0.22, 1, 0.36, 1],
                                }
                          }
                          onMouseEnter={() => setHovered(cell)}
                          onFocus={() => setHovered(cell)}
                          onMouseLeave={() => setHovered(null)}
                          aria-label={`${cell.weekdayLabel} ${cell.date}: ${seriesLabel} ${formatCurrency(cell.value, currency)}`}
                          className={cn(
                            "h-3 w-3 rounded-[3px] cursor-pointer focus-visible:outline-2 focus-visible:outline-primary",
                            ramp[cell.level]
                          )}
                        />
                      ) : (
                        <span key={cell.date} className="h-3 w-3 opacity-0 pointer-events-none" />
                      )
                    )}
                  </div>
                ))}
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
              // Flatten week-columns back into row-major weeks for MON-SUN calendar layout
              const rowMajor: HeatmapCell[] = [];
              for (const w of grid.weeks) {
                for (const c of w.cells) rowMajor.push(c);
              }
              return (
                <div className="grid grid-cols-7 gap-1.5">
                  {rowMajor.map((cell, idx) =>
                    cell.inRange ? (
                      <motion.button
                        key={`${series}-${cell.date}`}
                        type="button"
                        initial={reduced ? false : { opacity: 0, scale: 0.85 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={
                          reduced
                            ? { duration: 0 }
                            : {
                                duration: 0.2,
                                delay: Math.min(idx * 0.01, 0.3),
                                ease: [0.22, 1, 0.36, 1],
                              }
                        }
                        onMouseEnter={() => setHovered(cell)}
                        onFocus={() => setHovered(cell)}
                        onMouseLeave={() => setHovered(null)}
                        aria-label={`${cell.weekdayLabel} ${cell.date}: ${seriesLabel} ${formatCurrency(cell.value, currency)}`}
                        className={cn(
                          "h-8 rounded-lg flex items-center justify-center text-[11px] font-semibold tabular-nums cursor-pointer focus-visible:outline-2 focus-visible:outline-primary",
                          ramp[cell.level],
                          cell.level >= 4 ? "text-white" : "text-[var(--ea-ink)]"
                        )}
                      >
                        {Number(cell.date.slice(-2))}
                      </motion.button>
                    ) : (
                      <div key={`pad-${cell.date}`} className="h-8 rounded-lg bg-transparent" />
                    )
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* LESS -> MORE legend */}
      <div className="flex items-center justify-between pt-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--ea-ink-muted)]">
        <span>Peak: {formatCurrency(grid.maxValue, currency)}</span>
        <div className="flex items-center gap-1.5">
          <span>LESS</span>
          {([0, 1, 2, 3, 4, 5] as const).map((lvl) => (
            <span
              key={lvl}
              title={
                lvl === 0
                  ? "No data"
                  : `Up to ${formatCurrency(grid.stepThresholds[lvl - 1] ?? 0, currency)}`
              }
              className={cn("h-3 w-3 rounded-[3px]", ramp[lvl])}
            />
          ))}
          <span>MORE</span>
        </div>
      </div>
    </div>
  );
}
