import type { BlockMeta } from "@/blocks/types";
import type { ChartAreaGradientBlockProps } from "./chart-area-gradient";

const DEFAULT_SERIES = [
  { label: "Wk 1", amount: 24500 },
  { label: "Wk 2", amount: 31200 },
  { label: "Wk 3", amount: 28900 },
  { label: "Wk 4", amount: 36400 },
  { label: "Wk 5", amount: 41800 },
  { label: "Wk 6", amount: 46200 },
];

export const chartAreaGradientMeta: BlockMeta<ChartAreaGradientBlockProps> = {
  id: "chart-area-gradient",
  name: "Chart Area Gradient",
  category: "chart",
  summary: "Token-gradient area chart displaying surplus trajectory with interactive cursor readout.",
  status: "live",
  frame: "panel",
  since: "1.0.0",
  keywords: ["area chart", "gradient", "chart", "runway", "surplus", "cashflow"],
  props: [
    { kind: "string", name: "title", default: "Monthly Liquidity Runway", label: "Title" },
    { kind: "string", name: "subtitle", default: "Cumulative unassigned surplus after core bills", label: "Subtitle" },
    { kind: "json", name: "series", default: DEFAULT_SERIES, label: "Series JSON" },
    { kind: "string", name: "unitPrefix", default: "৳", label: "Unit prefix" },
  ],
  defaultProps: {
    title: "Monthly Liquidity Runway",
    subtitle: "Cumulative unassigned surplus after core bills",
    series: DEFAULT_SERIES,
    unitPrefix: "৳",
  },
  example: {
    title: "Goal Savings Accumulation",
    subtitle: "Recurring deposits across 6 weeks",
    series: [
      { label: "W1", amount: 15000 },
      { label: "W2", amount: 30000 },
      { label: "W3", amount: 45500 },
      { label: "W4", amount: 61000 },
      { label: "W5", amount: 79000 },
      { label: "W6", amount: 95000 },
    ],
    unitPrefix: "৳",
  },
};
