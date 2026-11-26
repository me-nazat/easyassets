import { addDaysIso, getMondayWeekdayIndex, getMonthBounds, toIsoDate } from "@/lib/dateUtils";

export type HeatmapSeriesKind = "expense" | "earning";

export interface HeatmapDailyDatum {
  date: string;
  earning: number;
  expense: number;
}

export interface HeatmapCell {
  date: string;
  value: number;
  level: 0 | 1 | 2 | 3 | 4 | 5;
  weekdayLabel: string;
  inRange: boolean;
}

export interface HeatmapWeekColumn {
  weekIndex: number;
  monthLabel?: string;
  cells: HeatmapCell[];
}

export interface HeatmapBuildResult {
  weeks: HeatmapWeekColumn[];
  maxValue: number;
  totalValue: number;
  activeDays: number;
  stepThresholds: number[];
}

const WEEKDAY_NAMES_MON_FIRST = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export function normalizeHeatmapIntensity(value: number, maxValue: number): 0 | 1 | 2 | 3 | 4 | 5 {
  if (!Number.isFinite(value) || value <= 0 || !Number.isFinite(maxValue) || maxValue <= 0) {
    return 0;
  }
  const ratio = value / maxValue;
  if (ratio <= 0.15) return 1;
  if (ratio <= 0.35) return 2;
  if (ratio <= 0.6) return 3;
  if (ratio <= 0.85) return 4;
  return 5;
}

/**
 * Shared heatmap matrix builder driving both the full-year overview/dashboard heatmap
 * and the monthly calendar heatmap in /my-month.
 */
export function buildHeatmapGrid(options: {
  dailySeries: ReadonlyArray<HeatmapDailyDatum>;
  series: HeatmapSeriesKind;
  mode: "year" | "month";
  monthKey?: string;
  endDate?: string;
}): HeatmapBuildResult {
  const byDate = new Map<string, HeatmapDailyDatum>();
  for (const item of options.dailySeries) {
    byDate.set(item.date.slice(0, 10), item);
  }

  let rangeStart: string;
  let rangeEnd: string;

  if (options.mode === "month") {
    const bounds = getMonthBounds(options.monthKey ?? toIsoDate().slice(0, 7));
    rangeStart = bounds.start;
    rangeEnd = bounds.end;
  } else {
    rangeEnd = options.endDate ?? toIsoDate();
    rangeStart = addDaysIso(rangeEnd, -363);
  }

  // Align grid start to Monday so rows are consistently Mon..Sun
  const startOffset = getMondayWeekdayIndex(rangeStart);
  const gridStart = addDaysIso(rangeStart, -startOffset);
  const endOffset = 6 - getMondayWeekdayIndex(rangeEnd);
  const gridEnd = addDaysIso(rangeEnd, endOffset);

  const visibleValues: number[] = [];
  let cursor = rangeStart;
  while (cursor <= rangeEnd) {
    const row = byDate.get(cursor);
    const val = row ? (options.series === "earning" ? row.earning : row.expense) : 0;
    if (val > 0) visibleValues.push(val);
    cursor = addDaysIso(cursor, 1);
  }

  const maxValue = visibleValues.length > 0 ? Math.max(...visibleValues) : 0;
  const totalValue = visibleValues.reduce((sum, v) => sum + v, 0);
  const activeDays = visibleValues.length;

  const weeks: HeatmapWeekColumn[] = [];
  let weekCursor = gridStart;
  let weekIdx = 0;
  let lastMonthLabeled = "";

  while (weekCursor <= gridEnd) {
    const cells: HeatmapCell[] = [];
    let monthLabel: string | undefined;

    for (let rowIdx = 0; rowIdx < 7; rowIdx++) {
      const iso = addDaysIso(weekCursor, rowIdx);
      const inRange = iso >= rangeStart && iso <= rangeEnd;
      const entry = byDate.get(iso);
      const val = inRange && entry ? (options.series === "earning" ? entry.earning : entry.expense) : 0;
      const level = inRange ? normalizeHeatmapIntensity(val, maxValue) : 0;

      if (inRange && (iso.endsWith("-01") || (weekIdx === 0 && rowIdx === startOffset))) {
        const mKey = iso.slice(0, 7);
        if (mKey !== lastMonthLabeled) {
          lastMonthLabeled = mKey;
          monthLabel = new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
            month: "short",
            timeZone: "UTC",
          });
        }
      }

      cells.push({
        date: iso,
        value: val,
        level,
        weekdayLabel: WEEKDAY_NAMES_MON_FIRST[rowIdx],
        inRange,
      });
    }

    weeks.push({
      weekIndex: weekIdx,
      monthLabel,
      cells,
    });

    weekCursor = addDaysIso(weekCursor, 7);
    weekIdx++;
  }

  const stepThresholds =
    maxValue > 0
      ? [0.15, 0.35, 0.6, 0.85, 1].map((r) => Math.round(maxValue * r))
      : [0, 0, 0, 0, 0];

  return {
    weeks,
    maxValue,
    totalValue: Math.round(totalValue * 100) / 100,
    activeDays,
    stepThresholds,
  };
}
