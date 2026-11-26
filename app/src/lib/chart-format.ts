import { formatCurrency, getCurrencySymbol } from "@/lib/currency";

/**
 * Shared compact currency formatter for every Recharts / Chart.js Y-axis tick.
 * Ensures no raw unformatted numbers ever reach an axis label.
 */
export function formatChartCurrencyTick(value: number, currency: string): string {
  if (!Number.isFinite(value)) return `${getCurrencySymbol(currency)}0`;
  if (Math.abs(value) < 0.001) return `${getCurrencySymbol(currency)}0`;
  if (Math.abs(value) >= 1000) {
    return formatCurrency(value, currency, { compact: true });
  }
  return formatCurrency(Math.round(value), currency, { decimals: 0 });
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

/**
 * Computes a well-padded numeric domain [min, max] for chart axes so zero-variance
 * or all-zero series never collapse into a broken [0, 0] axis.
 */
export function computeNiceAxisDomain(
  values: ReadonlyArray<number | null | undefined>,
  options: { allowNegative?: boolean; fallbackMax?: number } = {}
): [number, number] {
  const nums = values.filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  const fallbackMax = options.fallbackMax ?? 1000;

  if (nums.length === 0) {
    return [0, fallbackMax];
  }

  let rawMin = Math.min(...nums);
  let rawMax = Math.max(...nums);

  if (rawMin === 0 && rawMax === 0) {
    return [0, fallbackMax];
  }

  if (!options.allowNegative && rawMin >= 0) {
    const step = niceStep(rawMax);
    const niceMax = Math.max(step, Math.ceil((rawMax * 1.12) / step) * step);
    return [0, niceMax];
  }

  if (rawMin === rawMax) {
    const pad = Math.max(10, Math.abs(rawMax) * 0.15);
    rawMin -= pad;
    rawMax += pad;
  }

  const range = rawMax - rawMin;
  const step = niceStep(range);
  const niceMin = Math.floor((rawMin - range * 0.08) / step) * step;
  const niceMax = Math.ceil((rawMax + range * 0.08) / step) * step;
  return [niceMin, niceMax > niceMin ? niceMax : niceMin + step];
}

function niceStep(span: number): number {
  const abs = Math.max(1, Math.abs(span));
  const exp = Math.pow(10, Math.floor(Math.log10(abs)));
  const fraction = abs / exp;
  if (fraction <= 1.5) return 0.25 * exp;
  if (fraction <= 3) return 0.5 * exp;
  if (fraction <= 7) return 1 * exp;
  return 2 * exp;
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
