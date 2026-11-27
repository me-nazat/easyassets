import { formatCurrency, getCurrencySymbol } from "@/lib/currency";

function stripTrailingZero(num: number): string {
  return num.toFixed(1).replace(/\.0$/, "");
}

/**
 * Shared compact currency formatter for every Recharts / SVG chart Y-axis tick.
 * Produces stable compact ticks (e.g., `৳1.2k`, `৳150k`, `-৳4.5k`, `$0`) and
 * guards against fractional debris or raw variable/version-like text.
 */
export function formatChartCurrencyTick(value: number, currency: string): string {
  const symbol = getCurrencySymbol(currency);
  if (!Number.isFinite(value)) return `${symbol}0`;
  const rounded = Math.round(value);
  if (rounded === 0) return `${symbol}0`;

  const sign = rounded < 0 ? "-" : "";
  const abs = Math.abs(rounded);

  if (abs >= 1_000_000_000) {
    return `${sign}${symbol}${stripTrailingZero(abs / 1_000_000_000)}b`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${symbol}${stripTrailingZero(abs / 1_000_000)}m`;
  }
  if (abs >= 1_000) {
    return `${sign}${symbol}${stripTrailingZero(abs / 1_000)}k`;
  }
  return `${sign}${formatCurrency(abs, currency, { decimals: 0 })}`;
}

/**
 * Shared plain-number axis tick formatter (percentages, counts, months, ages).
 */
export function formatChartNumberTick(value: number, suffix = ""): string {
  if (!Number.isFinite(value)) return `0${suffix}`;
  const abs = Math.abs(value);
  if (abs >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M${suffix}`;
  }
  if (abs >= 1_000) {
    return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}K${suffix}`;
  }
  return `${Math.round(value)}${suffix}`;
}

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/**
 * Formats chart time-axis labels consistently by range:
 * - day -> "12 Nov"
 * - month -> "Nov"
 * - year -> "2026"
 */
export function formatChartTimeTick(
  raw: string | number,
  granularity: "day" | "month" | "year" = "month"
): string {
  const text = String(raw ?? "").trim();
  if (!text) return "";

  if (granularity === "year") {
    const yearMatch = text.match(/(19|20)\d{2}/);
    if (yearMatch) return yearMatch[0];
    return text.slice(0, 4);
  }

  // ISO day format "YYYY-MM-DD"
  const isoDay = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoDay) {
    const mIdx = Math.max(0, Math.min(11, Number(isoDay[2]) - 1));
    const dayNum = Number(isoDay[3]);
    return granularity === "day" ? `${dayNum} ${SHORT_MONTHS[mIdx]}` : SHORT_MONTHS[mIdx];
  }

  // Month key "YYYY-MM"
  const isoMonth = text.match(/^(\d{4})-(\d{2})$/);
  if (isoMonth) {
    const mIdx = Math.max(0, Math.min(11, Number(isoMonth[2]) - 1));
    return SHORT_MONTHS[mIdx];
  }

  // Labels like "Nov 26" or "Nov '26" -> "Nov"
  if (granularity === "month") {
    const firstWord = text.split(/\s+/)[0] ?? text;
    const matchedMonth = SHORT_MONTHS.find(
      (m) => m.toLowerCase() === firstWord.slice(0, 3).toLowerCase()
    );
    if (matchedMonth) return matchedMonth;
  }

  return text;
}

/**
 * Computes a well-padded monotonic numeric domain [min, max] for chart axes so zero-variance,
 * sub-unit, or all-zero series never collapse into stacked or degenerate ticks.
 */
export function computeNiceAxisDomain(
  values: ReadonlyArray<number | null | undefined>,
  options: { allowNegative?: boolean; fallbackMax?: number } = {}
): [number, number] {
  const nums = values.filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  const fallbackMax = Math.max(10, Math.round(options.fallbackMax ?? 1000));

  if (nums.length === 0) {
    return [0, fallbackMax];
  }

  let rawMin = Math.min(...nums);
  let rawMax = Math.max(...nums);

  if (rawMin === 0 && rawMax === 0) {
    return [0, fallbackMax];
  }

  if (!options.allowNegative && rawMin >= 0) {
    // Sub-5 small positive floats (e.g. [0.2, 0.9]) normalize cleanly into integer ticks [0..fallback or >= 5]
    const safeMax = Math.max(5, rawMax);
    const step = niceStep(safeMax);
    const niceMax = Math.max(step * 4, Math.ceil((safeMax * 1.12) / step) * step);
    return [0, Math.ceil(niceMax)];
  }

  if (rawMin === rawMax) {
    const pad = Math.max(10, Math.abs(rawMax) * 0.15);
    rawMin -= pad;
    rawMax += pad;
  }

  const range = Math.max(5, rawMax - rawMin);
  const step = niceStep(range);
  const niceMin = Math.floor((rawMin - range * 0.08) / step) * step;
  const niceMax = Math.ceil((rawMax + range * 0.08) / step) * step;
  return [
    Math.floor(niceMin),
    niceMax > niceMin ? Math.ceil(niceMax) : Math.ceil(niceMin + Math.max(5, step)),
  ];
}

/**
 * Generates up to `maxTicks` (default 6) evenly spaced monotonic integer ticks across `[min, max]`.
 */
export function computeNiceTicks(domain: readonly [number, number], maxTicks = 6): number[] {
  const cap = Math.max(2, Math.min(6, Math.floor(maxTicks)));
  const min = Number.isFinite(domain[0]) ? domain[0] : 0;
  const max = Number.isFinite(domain[1]) && domain[1] > min ? domain[1] : min + 100;
  const span = max - min;
  const rawStep = span / (cap - 1);
  const step = niceStepExact(rawStep);

  const ticks: number[] = [];
  const start = Math.floor(min / step) * step;
  for (let v = start; v <= max + step * 0.01 && ticks.length < cap + 2; v += step) {
    const rounded = Math.round(v);
    if (ticks[ticks.length - 1] !== rounded) {
      ticks.push(rounded);
    }
  }

  while (ticks.length > cap) {
    // Keep endpoints while thinning interior evenly if rounding caused extra steps
    const thinned = ticks.filter((_, idx) => idx === 0 || idx === ticks.length - 1 || idx % 2 === 0);
    if (thinned.length >= ticks.length) break;
    return thinned.slice(0, cap);
  }
  return ticks.length >= 2 ? ticks : [Math.round(min), Math.round(max)];
}

export function niceStep(span: number): number {
  if (!Number.isFinite(span)) return 1;
  const abs = Math.max(5, Math.abs(span));
  const exp = Math.pow(10, Math.floor(Math.log10(abs)));
  const fraction = abs / exp;
  if (fraction <= 1.5) return Math.max(1, 0.25 * exp);
  if (fraction <= 3) return Math.max(1, 0.5 * exp);
  if (fraction <= 7) return Math.max(1, 1 * exp);
  return Math.max(1, 2 * exp);
}

function niceStepExact(step: number): number {
  const safe = Math.max(1, step);
  const exp = Math.pow(10, Math.floor(Math.log10(safe)));
  const f = safe / exp;
  if (f <= 1) return Math.max(1, 1 * exp);
  if (f <= 2) return Math.max(1, 2 * exp);
  if (f <= 2.5) return Math.max(1, 2.5 * exp);
  if (f <= 5) return Math.max(1, 5 * exp);
  return Math.max(1, 10 * exp);
}

export type NetWorthRange = "1M" | "3M" | "6M" | "1Y" | "ALL";

export function sliceNetWorthTimeline<T extends { actual: number | null; projected: number | null }>(
  timeline: ReadonlyArray<T>,
  range: NetWorthRange
): T[] {
  if (timeline.length === 0 || range === "ALL" || range === "1Y") {
    return [...timeline];
  }
  const actualCount = range === "1M" ? 2 : range === "3M" ? 3 : 6;
  const lastActualIdx = timeline.reduce(
    (acc, pt, idx) => (pt.actual !== null ? idx : acc),
    -1
  );
  if (lastActualIdx === -1) return [...timeline];
  const startIdx = Math.max(0, lastActualIdx - (actualCount - 1));
  const projLimit = range === "1M" ? 2 : range === "3M" ? 3 : 6;
  return timeline.slice(startIdx, Math.min(timeline.length, lastActualIdx + 1 + projLimit));
}

export interface ForecastConfidencePoint {
  month: string;
  actual: number | null;
  projected: number | null;
  confidenceLower: number | null;
  confidenceUpper: number | null;
  confidenceBand: [number, number] | null;
}

/**
 * Derives client-side +-8% monthly uncertainty envelope around projected points
 * without inventing server payload fields.
 */
export function computeForecastConfidenceBands(
  timeline: ReadonlyArray<{ month: string; actual: number | null; projected: number | null }>,
  driftPctPerStep = 0.08
): ForecastConfidencePoint[] {
  let stepIndex = 0;
  return timeline.map((pt) => {
    if (pt.projected === null) {
      return {
        month: pt.month,
        actual: pt.actual,
        projected: null,
        confidenceLower: null,
        confidenceUpper: null,
        confidenceBand: null,
      };
    }

    // Pivot month where actual === projected has zero uncertainty spread
    if (pt.actual !== null) {
      stepIndex = 0;
      return {
        month: pt.month,
        actual: pt.actual,
        projected: pt.projected,
        confidenceLower: pt.projected,
        confidenceUpper: pt.projected,
        confidenceBand: [pt.projected, pt.projected],
      };
    }

    stepIndex += 1;
    const spreadFactor = Math.min(0.45, driftPctPerStep * Math.sqrt(stepIndex));
    const spread = Math.round(Math.abs(pt.projected) * spreadFactor);
    const lower = Math.max(0, pt.projected - spread);
    const upper = pt.projected + spread;
    return {
      month: pt.month,
      actual: null,
      projected: pt.projected,
      confidenceLower: lower,
      confidenceUpper: upper,
      confidenceBand: [lower, upper],
    };
  });
}
