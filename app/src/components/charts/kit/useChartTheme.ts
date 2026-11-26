"use client";

import { useSyncExternalStore } from "react";
import {
  assignCategoryColorSlots,
  CHART_SERIES_OKLCH,
  CHART_SERIES_VARS,
  hashCategorySlot,
  readCssToken,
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
  const series = [...CHART_SERIES_OKLCH];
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

const SERVER_SNAPSHOT = buildServerSnapshot();

let cachedKey = "";
let cachedSnapshot: ChartThemeTokens | null = null;

function readClientSnapshot(): ChartThemeTokens {
  if (typeof document === "undefined") return SERVER_SNAPSHOT;
  const html = document.documentElement;
  const isDark = html.classList.contains("dark");
  const cacheKey = `${isDark ? "dark" : "light"}::${html.getAttribute("data-theme") ?? ""}`;
  if (cachedSnapshot && cachedKey === cacheKey) {
    return cachedSnapshot;
  }

  const series = CHART_SERIES_VARS.map((cssVar, idx) =>
    readCssToken(cssVar.slice(4, -1), CHART_SERIES_OKLCH[idx] ?? "var(--color-primary)")
  );

  cachedKey = cacheKey;
  cachedSnapshot = buildTokenApi(isDark, series, {
    ink: readCssToken("--ea-ink", "var(--ea-ink)"),
    inkSecondary: readCssToken("--ea-ink-secondary", "var(--ea-ink-secondary)"),
    inkMuted: readCssToken("--ea-ink-muted", "var(--ea-ink-muted)"),
    surface: readCssToken("--ea-surface", "var(--ea-surface)"),
    surface2: readCssToken("--ea-surface-2", "var(--ea-surface-2)"),
    border: readCssToken("--ea-border", "var(--ea-border)"),
    borderStrong: readCssToken("--ea-border-strong", "var(--ea-border-strong)"),
    gridLine: readCssToken("--ea-grid-line", "var(--ea-grid-line)"),
    glass: readCssToken("--ea-glass", "var(--ea-glass)"),
    primary: readCssToken("--color-primary", "var(--color-primary)"),
    primaryText: readCssToken("--ea-primary-text", "var(--ea-primary-text)"),
    emerald: readCssToken("--color-accent-emerald", "var(--color-accent-emerald)"),
    emeraldText: readCssToken("--ea-emerald-text", "var(--ea-emerald-text)"),
    rose: readCssToken("--color-accent-rose", "var(--color-accent-rose)"),
    roseText: readCssToken("--ea-rose-text", "var(--ea-rose-text)"),
    amber: readCssToken("--color-accent-amber", "var(--color-accent-amber)"),
    amberText: readCssToken("--ea-amber-text", "var(--ea-amber-text)"),
  });

  return cachedSnapshot;
}

function subscribeThemeChanges(onStoreChange: () => void): () => void {
  if (typeof document === "undefined" || typeof MutationObserver === "undefined") {
    return () => {};
  }
  const observer = new MutationObserver(() => {
    cachedSnapshot = null;
    onStoreChange();
  });
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class", "data-theme"],
  });
  return () => observer.disconnect();
}

/**
 * Reactive theme pipeline reading CSS custom properties directly from `document.documentElement`.
 * Updates SVG & Recharts colors instantaneously when `html.dark` toggles without remounting charts.
 */
export function useChartTheme(): ChartThemeTokens {
  return useSyncExternalStore(
    subscribeThemeChanges,
    readClientSnapshot,
    () => SERVER_SNAPSHOT
  );
}
