import type { BlockMeta } from "@/blocks/types";
import type { RadialChartBlockProps } from "./radial-chart";

const DEFAULT_RINGS = [
  { id: "save", label: "Emergency Buffer", pct: 84, amountLabel: "৳4,20,000" },
  { id: "invest", label: "Treasury DPS", pct: 68, amountLabel: "৳2,72,000" },
  { id: "tour", label: "Sylhet Pool", pct: 92, amountLabel: "৳36,800" },
];

export const radialChartMeta: BlockMeta<RadialChartBlockProps> = {
  id: "radial-chart",
  name: "Radial chart",
  category: "chart",
  summary: "Concentric multi-ring progress radial chart for goal reserve coverage and splits.",
  status: "live",
  frame: "panel",
  since: "1.0.0",
  keywords: ["radial", "rings", "donut", "chart", "goals", "coverage"],
  props: [
    { kind: "string", name: "title", default: "Savings Bucket Coverage", label: "Title" },
    { kind: "string", name: "subtitle", default: "Completion rings across active reserves", label: "Subtitle" },
    { kind: "json", name: "rings", default: DEFAULT_RINGS, label: "Rings JSON" },
  ],
  defaultProps: {
    title: "Savings Bucket Coverage",
    subtitle: "Completion rings across active reserves",
    rings: DEFAULT_RINGS,
  },
  example: {
    title: "Monthly Cap Utilisation",
    subtitle: "Top recurring envelopes",
    rings: [
      { id: "housing", label: "Housing", pct: 100, amountLabel: "৳28,000" },
      { id: "grocery", label: "Groceries", pct: 76, amountLabel: "৳18,400" },
      { id: "dining", label: "Dining Out", pct: 62, amountLabel: "৳7,400" },
    ],
  },
};
