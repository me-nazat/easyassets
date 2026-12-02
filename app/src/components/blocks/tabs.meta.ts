import type { BlockMeta } from "@/blocks/types";
import type { TabsBlockProps } from "./tabs";

const DEFAULT_ITEMS = [
  { id: "month", label: "This Month", badge: "18", summary: "Income ৳1,48,000 against ৳64,200 outflows across 18 settled entries." },
  { id: "quarter", label: "90 Days", badge: "54", summary: "Net savings rate averaged 42.4% with zero missed utility caps." },
  { id: "year", label: "FY 2026", summary: "Annualised liquid reserve grew by ৳3,80,000 year to date." },
];

export const tabsMeta: BlockMeta<TabsBlockProps> = {
  id: "tabs",
  name: "Tabs",
  category: "navigation",
  summary: "Spring-gliding segmented tab navigation with optional content panel and badges.",
  status: "live",
  frame: "flow",
  since: "1.0.0",
  keywords: ["tabs", "navigation", "view", "period", "switcher"],
  props: [
    { kind: "json", name: "items", default: DEFAULT_ITEMS, label: "Tab Items JSON" },
    { kind: "string", name: "defaultValue", default: "month", label: "Initial Tab ID" },
    { kind: "boolean", name: "showPanel", default: true, label: "Show panel" },
  ],
  defaultProps: {
    items: DEFAULT_ITEMS,
    defaultValue: "month",
    showPanel: true,
  },
  example: {
    items: DEFAULT_ITEMS,
    defaultValue: "quarter",
    showPanel: true,
  },
};
