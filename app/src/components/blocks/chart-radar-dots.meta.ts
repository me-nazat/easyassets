import type { BlockMeta } from "@/blocks/types";
import type { ChartRadarDotsBlockProps } from "./chart-radar-dots";

const DEFAULT_AXES = [
  { axis: "Savings Rate", score: 86 },
  { axis: "Runway", score: 82 },
  { axis: "Budget Fit", score: 91 },
  { axis: "Debt Safety", score: 94 },
  { axis: "Consistency", score: 78 },
];

export const chartRadarDotsMeta: BlockMeta<ChartRadarDotsBlockProps> = {
  id: "chart-radar-dots",
  name: "Chart Radar Dots",
  category: "chart",
  summary: "Interactive 5-axis polygon radar with hoverable vertex dots and resilience scoring.",
  status: "live",
  frame: "panel",
  since: "1.0.0",
  keywords: ["radar", "health", "polygon", "pillars", "dots", "chart"],
  props: [
    { kind: "string", name: "title", default: "Financial Resilience Radar", label: "Title" },
    { kind: "string", name: "subtitle", default: "Normalized 0–100 score across five monthly pillars", label: "Subtitle" },
    { kind: "json", name: "axes", default: DEFAULT_AXES, label: "Radar axes JSON" },
  ],
  defaultProps: {
    title: "Financial Resilience Radar",
    subtitle: "Normalized 0–100 score across five monthly pillars",
    axes: DEFAULT_AXES,
  },
  example: {
    title: "Household Allocation Balance",
    subtitle: "Current month vs target ratios",
    axes: [
      { axis: "Needs", score: 74 },
      { axis: "Wants", score: 52 },
      { axis: "Reserve", score: 90 },
      { axis: "Investing", score: 80 },
      { axis: "Buffer", score: 88 },
    ],
  },
};
