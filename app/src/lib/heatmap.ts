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
  monthKey?: string;
  cells: HeatmapCell[];
}

export interface HeatmapMonthHeader {
  weekIndex: number;
  monthKey: string;
  label: string;
  leftPx: number;
  spanWidthPx: number;
}

/**
 * Computes non-overlapping month label spans across the heatmap week columns.
 * Prevents leading partial slivers (e.g. Nov 28 -> Dec 1 one cell later) from
 * colliding into overlapping characters like "NOPEC", and disambiguates Jan across year boundaries.
 */
export function computeHeatmapMonthHeaders(
  weeks: ReadonlyArray<HeatmapWeekColumn>,
  weekPitchPx = 16,
  minGapPx = 38,
  rightEdgeMinPx = 28
): HeatmapMonthHeader[] {
  const totalGridWidth = Math.max(0, weeks.length * weekPitchPx - 4);
  const raw: Array<{ weekIndex: number; monthKey: string; baseLabel: string; leftPx: number }> = [];

  for (const w of weeks) {
    if (!w.monthLabel) continue;
    raw.push({
      weekIndex: w.weekIndex,
      monthKey: w.monthKey ?? w.monthLabel,
      baseLabel: w.monthLabel,
      leftPx: w.weekIndex * weekPitchPx,
    });
  }

  // Determine year-crossing state before spacing checks so longer "Jan '26" labels never overlap neighbors
  const yearsPresent = new Set(
    raw.map((item) => item.monthKey.slice(0, 4)).filter((y) => /^\d{4}$/.test(y))
  );
  const crossesYear = yearsPresent.size > 1;

  // Drop labels whose left edge is too close to the next month label or too close to right edge
  const filtered: typeof raw = [];
  for (let i = 0; i < raw.length; i++) {
    const cur = raw[i];
    const next = raw[i + 1];
    const isJan = cur.monthKey.endsWith("-01") || cur.baseLabel.toLowerCase() === "jan";
    const requiredEdgePx = crossesYear && isJan ? Math.max(rightEdgeMinPx, 42) : rightEdgeMinPx;
    if (totalGridWidth - cur.leftPx < requiredEdgePx) continue;
    const requiredGapPx = crossesYear && isJan ? Math.max(minGapPx, 44) : minGapPx;
    if (next && next.leftPx - cur.leftPx < requiredGapPx) {
      // Skip tight leading/adjacent sliver so the full upcoming month stands cleanly
      continue;
    }
    filtered.push(cur);
  }

  const labelCounts = new Map<string, number>();
  for (const item of filtered) {
    labelCounts.set(item.baseLabel, (labelCounts.get(item.baseLabel) ?? 0) + 1);
  }

  const result: HeatmapMonthHeader[] = [];
  for (let idx = 0; idx < filtered.length; idx++) {
    const item = filtered[idx];
    const nextLeft = filtered[idx + 1]?.leftPx ?? totalGridWidth;
    const availableSpan = Math.max(minGapPx, nextLeft - item.leftPx);
    const isJan = item.monthKey.endsWith("-01") || item.baseLabel.toLowerCase() === "jan";
    const isRepeat = (labelCounts.get(item.baseLabel) ?? 0) > 1;
    const yy = /^\d{4}/.test(item.monthKey) ? item.monthKey.slice(2, 4) : "";
    const taggedLabel =
      crossesYear && yy && (isJan || isRepeat) ? `${item.baseLabel} '${yy}` : item.baseLabel;
    // Only apply the longer `'YY` suffix when the gap guarantees zero character collision
    const label =
      taggedLabel.length > item.baseLabel.length && availableSpan < 44
        ? item.baseLabel
        : taggedLabel;

    result.push({
      weekIndex: item.weekIndex,
      monthKey: item.monthKey,
      label,
      leftPx: item.leftPx,
      spanWidthPx: availableSpan,
    });
  }
  return result;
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
    const key = item.date.slice(0, 10);
    const existing = byDate.get(key);
    if (existing) {
      byDate.set(key, {
        date: key,
        earning: existing.earning + item.earning,
        expense: existing.expense + item.expense,
      });
    } else {
      byDate.set(key, {
        date: key,
        earning: item.earning,
        expense: item.expense,
      });
    }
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
    let weekMonthKey: string | undefined;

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
          weekMonthKey = mKey;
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
      monthKey: weekMonthKey,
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

export interface HeatmapPopoverRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface HeatmapPopoverPlacementInput {
  cellRect: HeatmapPopoverRect;
  popoverSize: { width: number; height: number };
  viewport: { width: number; height: number };
  margin?: number;
  gap?: number;
  topSafeInset?: number;
}

export interface HeatmapPopoverPlacement {
  x: number;
  y: number;
  placement: "top" | "bottom";
  transformOrigin: string;
}

/**
 * Computes viewport-clamped fixed coordinates for a floating heatmap popover.
 * Prefers centered placement above the hovered cell, flipping below when near
 * the top viewport or sticky header boundary and clamping cleanly inside edges.
 */
export function computeHeatmapPopoverPosition(
  input: HeatmapPopoverPlacementInput
): HeatmapPopoverPlacement {
  const margin = input.margin ?? 12;
  const gap = input.gap ?? 10;
  const topSafe = input.topSafeInset ?? margin;
  const { cellRect, popoverSize, viewport } = input;

  const popW = Math.max(180, popoverSize.width);
  const popH = Math.max(80, popoverSize.height);
  const vw = Math.max(popW + margin * 2, viewport.width);
  const vh = Math.max(popH + margin * 2, viewport.height);

  const cellCenterX = cellRect.left + cellRect.width / 2;
  const idealX = cellCenterX - popW / 2;
  const x = Math.round(Math.max(margin, Math.min(vw - popW - margin, idealX)));

  const aboveY = cellRect.top - popH - gap;
  const belowY = cellRect.bottom + gap;

  let placement: "top" | "bottom" = "top";
  let rawY = aboveY;
  if (aboveY < topSafe && (belowY + popH <= vh - margin || vh - belowY > aboveY)) {
    placement = "bottom";
    rawY = belowY;
  }

  const y = Math.round(Math.max(margin, Math.min(vh - popH - margin, rawY)));
  const originX = Math.max(16, Math.min(popW - 16, Math.round(cellCenterX - x)));
  const transformOrigin =
    placement === "top" ? `${originX}px calc(100% + ${gap}px)` : `${originX}px -${gap}px`;

  return { x, y, placement, transformOrigin };
}
