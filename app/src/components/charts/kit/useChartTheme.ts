"use client";

import {
  assignCategoryColorSlots,
  CHART_SERIES_VARS,
  hashCategorySlot,
} from "@/lib/design-tokens";

export interface ChartThemeTokens {
  isDark: boolean;
  ink: string;
  inkSecondary: string;
  inkMuted: string;
  surface: string;
  surface2: string;
  border: string;
  borderStrong: string;
  gridLine: string;
  glass: string;
  primary: string;
  primaryText: string;
  emerald: string;
  emeraldText: string;
  rose: string;
  roseText: string;
  amber: string;
  amberText: string;
  series: readonly string[];
  resolveCategoryColor: (category: string, slotOverride?: number) => string;
  assignCategories: (categories: ReadonlyArray<string>) => Map<string, string>;
}

function buildServerSnapshot(): ChartThemeTokens {
  const series = [...CHART_SERIES_VARS];
  return buildTokenApi(false, series, {
    ink: "var(--ea-ink)",
    inkSecondary: "var(--ea-ink-secondary)",
    inkMuted: "var(--ea-ink-muted)",
    surface: "var(--ea-surface)",
    surface2: "var(--ea-surface-2)",
    border: "var(--ea-border)",
    borderStrong: "var(--ea-border-strong)",
    gridLine: "var(--ea-grid-line)",
    glass: "var(--ea-glass)",
    primary: "var(--color-primary)",
    primaryText: "var(--ea-primary-text)",
    emerald: "var(--color-accent-emerald)",
    emeraldText: "var(--ea-emerald-text)",
    rose: "var(--color-accent-rose)",
    roseText: "var(--ea-rose-text)",
    amber: "var(--color-accent-amber)",
    amberText: "var(--ea-amber-text)",
  });
}

function buildTokenApi(
  isDark: boolean,
  series: readonly string[],
  colors: Omit<ChartThemeTokens, "isDark" | "series" | "resolveCategoryColor" | "assignCategories">
): ChartThemeTokens {
  const resolveCategoryColor = (category: string, slotOverride?: number): string => {
    const slot =
      typeof slotOverride === "number"
        ? Math.abs(slotOverride) % series.length
        : hashCategorySlot(category);
    return series[slot] ?? colors.primary;
  };

  const assignCategories = (categories: ReadonlyArray<string>): Map<string, string> => {
    const slots = assignCategoryColorSlots(categories);
    const out = new Map<string, string>();
    for (const [cat, slot] of slots.entries()) {
      out.set(cat, series[slot] ?? colors.primary);
    }
    return out;
  };

  return {
    isDark,
    ...colors,
    series,
    resolveCategoryColor,
    assignCategories,
  };
}

const CHART_THEME_TOKENS = buildServerSnapshot();

/**
 * Token-driven SVG theme pipeline referencing `--ea-*` CSS custom properties directly.
 * Theme flips (`html.dark`) update every chart stroke, fill, grid line, and label
 * cleanly via CSS cascade with zero `getComputedStyle` style flushes or chart remounts.
 */
export function useChartTheme(): ChartThemeTokens {
  return CHART_THEME_TOKENS;
}
