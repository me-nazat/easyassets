import type { BlockMeta } from "@/blocks/types";
import type { LineChartBlockProps } from "./line-chart";

const DEFAULT_SERIES = [
  { label: "Jul", value: 920000 },
  { label: "Aug", value: 965000 },
  { label: "Sep", value: 1018000 },
  { label: "Oct", value: 1094000 },
  { label: "Nov", value: 1162000 },
  { label: "Dec", value: 1248000 },
];

export const lineChartMeta: BlockMeta<LineChartBlockProps> = {
  id: "line-chart",
  name: "Line chart",
  category: "chart",
  summary: "Path-drawn trend line chart honoring ChartFrame states, grid tokens, and point inspection.",
  status: "live",
  frame: "panel",
  since: "1.0.0",
  keywords: ["chart", "line", "trend", "net worth", "forecast", "time series"],
  props: [
    { kind: "string", name: "title", default: "Net Worth Trajectory", label: "Title" },
    { kind: "string", name: "subtitle", default: "Six-month consolidated asset balance in BDT", label: "Subtitle" },
    { kind: "json", name: "series", default: DEFAULT_SERIES, label: "Data series JSON" },
    { kind: "string", name: "unitPrefix", default: "৳", label: "Unit prefix" },
    { kind: "boolean", name: "loading", default: false, label: "Loading skeleton" },
  ],
  defaultProps: {
    title: "Net Worth Trajectory",
    subtitle: "Six-month consolidated asset balance in BDT",
    series: DEFAULT_SERIES,
    unitPrefix: "৳",
    loading: false,
  },
  example: {
    title: "Dhaka Living Expense Curve",
    subtitle: "Monthly outflow in ৳ across Q3–Q4",
    series: [
      { label: "Jul", value: 68200 },
      { label: "Aug", value: 64100 },
      { label: "Sep", value: 66900 },
      { label: "Oct", value: 61500 },
      { label: "Nov", value: 58400 },
      { label: "Dec", value: 54200 },
    ],
    unitPrefix: "৳",
    loading: false,
  },
};
