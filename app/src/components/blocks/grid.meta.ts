import type { BlockMeta } from "@/blocks/types";
import type { GridBlockProps } from "./grid";

const DEFAULT_ITEMS = [
  { id: "nw", label: "Net Worth", value: "৳12,48,000", hint: "+6.4% MoM" },
  { id: "save", label: "Savings Rate", value: "38.2%", hint: "Above 30% floor" },
  { id: "runway", label: "Cash Runway", value: "7.4 mo", hint: "At ৳62k burn/mo" },
  { id: "debt", label: "Debt Ratio", value: "4.1%", hint: "Card clears 28th" },
];

export const gridMeta: BlockMeta<GridBlockProps> = {
  id: "grid",
  name: "Grid",
  category: "layout",
  summary: "Responsive multi-column KPI and bento surface grid with mobile-first wrapping.",
  status: "live",
  frame: "flow",
  since: "1.0.0",
  keywords: ["grid", "bento", "columns", "layout", "cards"],
  props: [
    {
      kind: "select",
      name: "columns",
      default: "4",
      label: "Desktop columns",
      options: [
        { value: "2", label: "2 columns" },
        { value: "3", label: "3 columns" },
        { value: "4", label: "4 columns" },
      ],
    },
    { kind: "json", name: "items", default: DEFAULT_ITEMS, label: "Grid tiles JSON" },
  ],
  defaultProps: {
    columns: 4,
    items: DEFAULT_ITEMS,
  },
  example: {
    columns: 3,
    items: DEFAULT_ITEMS.slice(0, 3),
  },
};
