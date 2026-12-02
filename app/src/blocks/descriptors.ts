import type { BlockMeta } from "./types";

export interface BlockDescriptor {
  id: string; // must exist in the registry
  props?: Record<string, unknown>;
  /** optional per-instance key for runtime handler binding & analytics */
  analyticsId?: string;
}

export const REFERENCE_BLOCK_MAPPING: ReadonlyArray<{
  referenceName: string;
  catalogueGroup: "magazine" | "learning" | "both";
  blockId: string;
  notes?: string;
}> = [
  { referenceName: "Link", catalogueGroup: "magazine", blockId: "link" },
  { referenceName: "Gather", catalogueGroup: "magazine", blockId: "gather" },
  { referenceName: "Text ribbon", catalogueGroup: "magazine", blockId: "text-ribbon" },
  { referenceName: "Word relay", catalogueGroup: "magazine", blockId: "word-relay" },
  { referenceName: "Figure", catalogueGroup: "magazine", blockId: "figure" },
  { referenceName: "Marquee", catalogueGroup: "magazine", blockId: "marquee" },
  { referenceName: "Grid", catalogueGroup: "magazine", blockId: "grid" },
  { referenceName: "Reverb", catalogueGroup: "magazine", blockId: "reverb" },
  { referenceName: "Line chart", catalogueGroup: "magazine", blockId: "line-chart" },
  { referenceName: "Fraction", catalogueGroup: "magazine", blockId: "fraction" },
  { referenceName: "Meter", catalogueGroup: "magazine", blockId: "meter" },
  { referenceName: "Radial chart", catalogueGroup: "magazine", blockId: "radial-chart" },
  { referenceName: "Reading trail", catalogueGroup: "magazine", blockId: "reading-trail" },
  { referenceName: "Note", catalogueGroup: "magazine", blockId: "note" },
  { referenceName: "Melody", catalogueGroup: "magazine", blockId: "melody" },
  { referenceName: "Measure", catalogueGroup: "magazine", blockId: "measure" },
  { referenceName: "Corners", catalogueGroup: "magazine", blockId: "corners" },
  { referenceName: "Tabs", catalogueGroup: "both", blockId: "tabs" },
  { referenceName: "Rows", catalogueGroup: "magazine", blockId: "rows" },
  { referenceName: "Input group", catalogueGroup: "magazine", blockId: "input-group" },
  { referenceName: "Button", catalogueGroup: "both", blockId: "button" },
  { referenceName: "Toast", catalogueGroup: "magazine", blockId: "toast", notes: "Unified with Sonner reference block" },
  { referenceName: "Navigation Menu", catalogueGroup: "learning", blockId: "navigation-menu" },
  { referenceName: "Badge", catalogueGroup: "learning", blockId: "badge" },
  { referenceName: "Slider", catalogueGroup: "learning", blockId: "slider" },
  { referenceName: "Avatar", catalogueGroup: "learning", blockId: "avatar" },
  { referenceName: "Progress", catalogueGroup: "learning", blockId: "progress" },
  { referenceName: "Carousel", catalogueGroup: "learning", blockId: "carousel" },
  { referenceName: "Hover Card", catalogueGroup: "learning", blockId: "hover-card" },
  { referenceName: "Toggle Group", catalogueGroup: "learning", blockId: "toggle-group" },
  { referenceName: "Chart Area Gradient", catalogueGroup: "learning", blockId: "chart-area-gradient" },
  { referenceName: "Chart Radial Text", catalogueGroup: "learning", blockId: "chart-radial-text" },
  { referenceName: "Chart Radar Dots", catalogueGroup: "learning", blockId: "chart-radar-dots" },
  { referenceName: "Chart Bar Active", catalogueGroup: "learning", blockId: "chart-bar-active" },
  { referenceName: "Calendar", catalogueGroup: "learning", blockId: "calendar" },
  { referenceName: "Spinner", catalogueGroup: "learning", blockId: "spinner" },
  { referenceName: "Radio Group", catalogueGroup: "learning", blockId: "radio-group" },
  { referenceName: "Input Otp", catalogueGroup: "learning", blockId: "input-otp" },
  { referenceName: "Switch", catalogueGroup: "learning", blockId: "switch" },
  { referenceName: "Accordion", catalogueGroup: "learning", blockId: "accordion" },
  { referenceName: "Sonner", catalogueGroup: "learning", blockId: "toast", notes: "Alias handled by EasyAssets Toast / Sonner block" },
] as const;

/**
 * Generates clean, formatted JSX for the `/blocks` copy-paste exporter using
 * actual component imports, named exports, and current prop values.
 */
export function buildBlockCopySnippet(
  meta: BlockMeta<Record<string, unknown>>,
  importName: string,
  props: Record<string, unknown>
): string {
  const importPath = `@/components/blocks/${meta.id}`;
  const serializedEntries = Object.entries(props)
    .filter(([, v]) => v !== undefined)
    .map(([key, value]) => {
      if (typeof value === "string") {
        return `  ${key}=${JSON.stringify(value)}`;
      }
      if (typeof value === "boolean") {
        return value ? `  ${key}` : `  ${key}={false}`;
      }
      return `  ${key}={${JSON.stringify(value, null, 2).replace(/\n/g, "\n  ")}}`;
    });

  if (serializedEntries.length === 0) {
    return `import { ${importName} } from "${importPath}";\n\n<${importName} />`;
  }
  return `import { ${importName} } from "${importPath}";\n\n<${importName}\n${serializedEntries.join("\n")}\n/>`;
}
