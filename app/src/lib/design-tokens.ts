/**
 * EasyAssets Semantic Design Tokens & Perceptual Categorical Palette.
 * Tuned for White Gold (Light) and Restrained Obsidian & Champagne (Dark).
 * All 10 categorical data tokens are curated in OKLCH, stay inside sRGB gamut,
 * and maintain >= 3:1 contrast against both light (#FFFBF0 / #F0E4C8)
 * and dark (#121417 / #181B20) card surfaces.
 */

export const THEME_COLORS = {
  dark: "#0B0C0E",
  darkSunken: "#0E1013",
  darkSurface: "#121417",
  darkRaised: "#181B20",
  darkElevated: "#20242B",
  light: "#F6EEDC",
  primary: "#7C520D",
  obsidian: "#141517",
  obsidianTop: "#1E2024",
  ivory: "#FAF8F4",
  alabaster: "#F5F2EB",
  alabasterInk: "#111214",
  champagne: "#C8B08A",
  gold: "#C8B08A",
  emerald: "#2EB88A",
  emeraldLight: "#0E9F72",
  amber: "#D4AE6A",
  rose: "#D92654",
} as const;

export const CTA_TOKENS = {
  light: {
    bgTop: "#1E2024",
    bgBottom: "#141517",
    ink: "#FAF8F4",
    topHighlight: "rgba(255, 255, 255, 0.12)",
  },
  dark: {
    bg: "#F5F2EB",
    ink: "#111214",
  },
} as const;

export const ACCOUNT_TAG_COLORS = {
  primary: THEME_COLORS.primary,
  gold: THEME_COLORS.gold,
  emerald: THEME_COLORS.emeraldLight,
  amber: THEME_COLORS.amber,
  rose: THEME_COLORS.rose,
} as const;

export const CHART_SERIES_VARS = [
  "var(--ea-chart-1)",
  "var(--ea-chart-2)",
  "var(--ea-chart-3)",
  "var(--ea-chart-4)",
  "var(--ea-chart-5)",
  "var(--ea-chart-6)",
  "var(--ea-chart-7)",
  "var(--ea-chart-8)",
  "var(--ea-chart-9)",
  "var(--ea-chart-10)",
] as const;

export const CHART_SERIES_OKLCH = [
  "oklch(0.54 0.14 76)",
  "oklch(0.51 0.13 218)",
  "oklch(0.51 0.14 162)",
  "oklch(0.50 0.16 254)",
  "oklch(0.52 0.13 122)",
  "oklch(0.53 0.15 48)",
  "oklch(0.51 0.19 14)",
  "oklch(0.51 0.18 318)",
  "oklch(0.50 0.17 282)",
  "oklch(0.52 0.11 190)",
] as const;

/** Print-safe sRGB equivalents matching CHART_SERIES_OKLCH for server PDF vector rendering. */
export const CHART_SERIES_PRINT_RGB: ReadonlyArray<readonly [number, number, number]> = [
  [168, 114, 18],   // Chart 1: Burnished Gold
  [44, 134, 178],   // Chart 2: Imperial Cerulean
  [16, 152, 110],   // Chart 3: Sovereign Jade
  [48, 108, 212],   // Chart 4: Royal Cobalt
  [104, 154, 42],   // Chart 5: Olive Leaf
  [208, 106, 40],   // Chart 6: Copper Amber
  [212, 46, 88],    // Chart 7: Velvet Crimson
  [168, 66, 178],   // Chart 8: Orchid Plum
  [112, 88, 212],   // Chart 9: Deep Indigo
  [24, 148, 144],   // Chart 10: Byzantine Teal
];

/**
 * Deterministic FNV-1a category slot hash (0..9) so categories like "Food" or "Housing"
 * always map to the exact same perceptual color slot across views and sessions.
 */
export function hashCategorySlot(category: string): number {
  const normalized = category.trim().toLowerCase();
  if (!normalized) return 0;
  let hash = 0x811c9dc5;
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0) % CHART_SERIES_VARS.length;
}

export function getCategoryColorVar(category: string): string {
  return CHART_SERIES_VARS[hashCategorySlot(category)];
}

/**
 * Assigns distinct CSS color tokens per category within a chart while preserving
 * each category's canonical hash slot first (resolving rare collisions cleanly).
 */
export function assignCategoryColorSlots(categories: ReadonlyArray<string>): Map<string, number> {
  const result = new Map<string, number>();
  const usedSlots = new Set<number>();
  const total = CHART_SERIES_VARS.length;

  for (const raw of categories) {
    if (result.has(raw)) continue;
    const preferred = hashCategorySlot(raw);
    if (!usedSlots.has(preferred) || usedSlots.size >= total) {
      result.set(raw, preferred);
      usedSlots.add(preferred);
    } else {
      let assigned = preferred;
      for (let offset = 1; offset < total; offset++) {
        const candidate = (preferred + offset) % total;
        if (!usedSlots.has(candidate)) {
          assigned = candidate;
          break;
        }
      }
      result.set(raw, assigned);
      usedSlots.add(assigned);
    }
  }
  return result;
}

export function readCssToken(cssVar: string, fallback = "currentColor"): string {
  if (typeof window === "undefined") return fallback;
  const val = getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim();
  return val || fallback;
}
