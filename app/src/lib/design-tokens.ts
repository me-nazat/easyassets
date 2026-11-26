/**
 * EasyAssets Semantic Design Tokens & Perceptual Categorical Palette.
 * All 10 categorical data tokens are curated in OKLCH, stay inside sRGB gamut,
 * and maintain >= 3:1 contrast against both light (#FFFFFF / #EEF2F8)
 * and dark (#10162A / #171F38) card surfaces.
 */

export const THEME_COLORS = {
  dark: "#0A0E1B",
  light: "#F6F8FB",
  primary: "#136dec",
  emerald: "#10b981",
  amber: "#FFB800",
  rose: "#FF2A5F",
} as const;

export const ACCOUNT_TAG_COLORS = {
  primary: THEME_COLORS.primary,
  emerald: THEME_COLORS.emerald,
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
  "oklch(0.56 0.19 256)",
  "oklch(0.60 0.095 218)",
  "oklch(0.59 0.10 188)",
  "oklch(0.59 0.13 158)",
  "oklch(0.60 0.13 124)",
  "oklch(0.62 0.12 74)",
  "oklch(0.60 0.16 38)",
  "oklch(0.57 0.19 12)",
  "oklch(0.57 0.18 316)",
  "oklch(0.56 0.17 280)",
] as const;

/** Print-safe sRGB equivalents matching CHART_SERIES_OKLCH for server PDF vector rendering. */
export const CHART_SERIES_PRINT_RGB: ReadonlyArray<readonly [number, number, number]> = [
  [19, 109, 236],   // Chart 1: Electric Blue
  [52, 134, 178],   // Chart 2: Cerulean
  [20, 152, 148],   // Chart 3: Teal
  [16, 163, 108],   // Chart 4: Emerald
  [104, 158, 42],   // Chart 5: Olive Leaf
  [184, 132, 18],   // Chart 6: Ochre Amber
  [218, 102, 46],   // Chart 7: Terracotta
  [218, 46, 92],    // Chart 8: Crimson Rose
  [168, 66, 178],   // Chart 9: Orchid Plum
  [112, 88, 212],   // Chart 10: Indigo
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
