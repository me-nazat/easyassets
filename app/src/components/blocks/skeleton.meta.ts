import type { BlockMeta } from "@/blocks/types";
import type { SkeletonBlockProps } from "./skeleton";

export const skeletonMeta: BlockMeta<SkeletonBlockProps> = {
  id: "skeleton",
  name: "Skeleton",
  category: "feedback",
  summary: "Layout-preserving shimmer placeholders matching KPI, chart, table, and card geometry.",
  status: "live",
  frame: "panel",
  since: "1.0.0",
  keywords: ["skeleton", "loading", "placeholder", "shimmer", "ssr"],
  props: [
    {
      kind: "select",
      name: "preset",
      default: "kpis",
      label: "Preset layout",
      options: [
        { value: "kpis", label: "KPI Grid" },
        { value: "chart", label: "Chart Panel" },
        { value: "table", label: "Ledger Table" },
        { value: "card", label: "Single Card" },
      ],
    },
    { kind: "number", name: "rows", default: 4, label: "Item / Row Count", min: 2, max: 8, step: 1 },
  ],
  defaultProps: {
    preset: "kpis",
    rows: 4,
  },
  example: {
    preset: "chart",
    rows: 4,
  },
};
