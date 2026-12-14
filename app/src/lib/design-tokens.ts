/**
 * EasyAssets Semantic Design Tokens & Perceptual Categorical Palette.
 * Tuned for White Gold (Light) and Warm Espresso & Champagne (Dark).
 * All 10 categorical data tokens are curated in OKLCH, stay inside sRGB gamut,
 * and keep finance colours muted (sage / terracotta / ochre), never neon.
 */

export const THEME_COLORS = {
  dark: "#0E0C09",
  darkSunken: "#0B0907",
  darkSurface: "#16130E",
  darkRaised: "#1E1A13",
  darkElevated: "#241F16",
  light: "#FBF8F1",
  primary: "#6F4E12",
  espresso: "#14110C",
  gold: "#C29B4B",
  champagne: "#D9B56A",
  emerald: "#2E6B4F",
  emeraldLight: "#2E6B4F",
  amber: "#7A4A00",
  rose: "#8A4B2A",
} as const;

export const CTA_TOKENS = {
  light: {
    gradient: "linear-gradient(135deg, #F1DFAE, #D4AF61 45%, #B38A3A 70%, #E9CF8C)",
    ink: "#1C1A15",
    topHighlight: "rgba(255, 255, 255, 0.62)",
  },
  dark: {
    gradient: "linear-gradient(135deg, #F1DFAE, #D4AF61 45%, #B38A3A 70%, #E9CF8C)",
    ink: "#14110C",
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
  "oklch(0.56 0.11 78)",
  "oklch(0.54 0.08 210)",
  "oklch(0.55 0.10 155)",
  "oklch(0.54 0.09 250)",
  "oklch(0.57 0.10 120)",
  "oklch(0.56 0.12 48)",
  "oklch(0.54 0.13 18)",
  "oklch(0.54 0.10 330)",
  "oklch(0.53 0.09 290)",
  "oklch(0.56 0.08 190)",
] as const;

/** Print-safe sRGB equivalents matching CHART_SERIES_OKLCH for server PDF vector rendering. */
export const CHART_SERIES_PRINT_RGB: ReadonlyArray<readonly [number, number, number]> = [
  [166, 130, 61],   // Chart 1: Burnished Ochre
  [86, 124, 140],   // Chart 2: Muted Steel
  [84, 134, 104],   // Chart 3: Sage
  [101, 111, 146],  // Chart 4: Dusty Indigo
  [112, 128, 66],   // Chart 5: Olive Leaf
  [166, 106, 63],   // Chart 6: Terracotta
  [162, 88, 76],    // Chart 7: Clay
  [137, 99, 124],   // Chart 8: Muted Mauve
  [117, 98, 137],   // Chart 9: Dusty Plum
  [73, 133, 130],   // Chart 10: Seafoam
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
