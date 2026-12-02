import type { ComponentType } from "react";

export type BlockCategory =
  | "navigation"
  | "navigation-chrome"
  | "data"
  | "chart"
  | "form"
  | "content"
  | "marketing"
  | "feedback"
  | "layout";

export const BLOCK_CATEGORIES: readonly BlockCategory[] = [
  "navigation",
  "navigation-chrome",
  "data",
  "chart",
  "form",
  "content",
  "marketing",
  "feedback",
  "layout",
] as const;

export type BlockStatus = "live" | "preview" | "planned";

export type PropSpec =
  | { kind: "string"; name: string; default: string; label: string; help?: string }
  | { kind: "number"; name: string; default: number; label: string; min?: number; max?: number; step?: number }
  | { kind: "boolean"; name: string; default: boolean; label: string }
  | { kind: "select"; name: string; default: string; label: string; options: { value: string; label: string }[] }
  | { kind: "color"; name: string; default: string; label: string }
  | { kind: "json"; name: string; default: unknown; label: string; help?: string };

export interface BlockMeta<P = Record<string, unknown>> {
  /** kebab-case, globally unique, stable forever */
  id: string;
  /** human name shown in the catalogue */
  name: string;
  category: BlockCategory;
  /** one line, no marketing voice */
  summary: string;
  /** "live" ships in production pages; "preview" renders only in the catalogue; "planned" renders nowhere */
  status: BlockStatus;
  /** prop schema, used to auto-generate the playground controls */
  props: PropSpec[];
  /** the props that make the block render correctly with no configuration */
  defaultProps: P;
  /** a realistic, product-accurate example — never lorem ipsum */
  example: P;
  /** how the block sits inside a page: flow = continuous content, panel = its own surface,
   *  bleed = full-bleed to the viewport edge, card = a discrete tile */
  frame: "flow" | "panel" | "bleed" | "card";
  /** free-text search terms */
  keywords: string[];
  /** the version the block first shipped in */
  since: string;
}

export interface Block<P = Record<string, unknown>> {
  meta: BlockMeta<P>;
  Component: ComponentType<P>;
}

export interface LazyBlockEntry<P = Record<string, unknown>> {
  meta: BlockMeta<P>;
  importName: string;
  filePath: string;
  loader: () => Promise<ComponentType<P>>;
}
