import en from "@/locales/en.json";
import type { BlockMeta } from "@/blocks/types";
import type { MeasureBlockProps } from "./measure";

const DEFAULT_TICKS = [
  { label: "0%", pct: 0 },
  { label: "Caution 75%", pct: 75 },
  { label: "Cap 100%", pct: 100 },
];

export const measureMeta: BlockMeta<MeasureBlockProps> = {
  id: "measure",
  name: "Measure",
  category: "data",
  summary: "Calibrated horizontal scale reading live liquidity velocity against caution markers.",
  status: "live",
  frame: "card",
  since: "1.0.0",
  keywords: ["measure", "ruler", "scale", "gauge", "net worth", "metric"],
  props: [
    { kind: "string", name: "label", default: en.blocks.measureLabel, label: "Metric label" },
    { kind: "string", name: "valueLabel", default: "৳8,42,000", label: "Display value" },
    { kind: "string", name: "deltaLabel", default: en.blocks.measureDelta, label: "Delta badge" },
    { kind: "number", name: "percent", default: 68, label: "Scale fill %", min: 0, max: 100, step: 2 },
    { kind: "json", name: "ticks", default: DEFAULT_TICKS, label: "Scale ticks JSON" },
  ],
  defaultProps: {
    label: en.blocks.measureLabel,
    valueLabel: "৳8,42,000",
    deltaLabel: en.blocks.measureDelta,
    percent: 68,
    ticks: DEFAULT_TICKS,
  },
  example: {
    label: "Runway vs 6-Month Reserve Goal",
    valueLabel: "৳4,92,000",
    deltaLabel: "82% covered",
    percent: 82,
    ticks: DEFAULT_TICKS,
  },
};
