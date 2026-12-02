import type { BlockMeta } from "@/blocks/types";
import type { ChartBarActiveBlockProps } from "./chart-bar-active";

const DEFAULT_BARS = [
  { label: "Housing", value: 28000 },
  { label: "Grocery", value: 18400 },
  { label: "Utilities", value: 7450 },
  { label: "Dining", value: 9200 },
  { label: "Transport", value: 5600 },
  { label: "Health", value: 4200 },
];

export const chartBarActiveMeta: BlockMeta<ChartBarActiveBlockProps> = {
  id: "chart-bar-active",
  name: "Chart Bar Active",
  category: "chart",
  summary: "Interactive bar breakdown with highlighted active column selection and BDT tooltip.",
  status: "live",
  frame: "panel",
  since: "1.0.0",
  keywords: ["bar", "chart", "active", "categories", "spend"],
  props: [
    { kind: "string", name: "title", default: "Top Spending Categories", label: "Title" },
    { kind: "string", name: "subtitle", default: "Click or hover any bar to focus a category cap", label: "Subtitle" },
    { kind: "json", name: "bars", default: DEFAULT_BARS, label: "Bar data JSON" },
    { kind: "number", name: "defaultActiveIndex", default: 1, label: "Highlighted index", min: 0, max: 10, step: 1 },
    { kind: "string", name: "unitPrefix", default: "৳", label: "Unit prefix" },
  ],
  defaultProps: {
    title: "Top Spending Categories",
    subtitle: "Click or hover any bar to focus a category cap",
    bars: DEFAULT_BARS,
    defaultActiveIndex: 1,
    unitPrefix: "৳",
  },
  example: {
    title: "Weekly Dining vs Grocery Split",
    subtitle: "Week-over-week BDT totals",
    bars: [
      { label: "Wk 1", value: 6400 },
      { label: "Wk 2", value: 7900 },
      { label: "Wk 3", value: 5800 },
      { label: "Wk 4", value: 8200 },
    ],
    defaultActiveIndex: 3,
    unitPrefix: "৳",
  },
};
