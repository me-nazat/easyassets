export const CHART_SERIES_VARS = [
  "var(--color-primary)",
  "var(--color-accent-emerald)",
  "var(--color-accent-amber)",
  "var(--ea-chart-sky)",
  "var(--ea-chart-violet)",
  "var(--color-accent-rose)",
] as const;

export function readCssToken(cssVar: string, fallback = "currentColor"): string {
  if (typeof window === "undefined") return fallback;
  const val = getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim();
  return val || fallback;
}
