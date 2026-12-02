import type { BlockMeta } from "@/blocks/types";
import type { FigureBlockProps } from "./figure";

const DEFAULT_SPARKLINE = [118000, 121500, 119800, 126400, 134000, 142800];

export const figureMeta: BlockMeta<FigureBlockProps> = {
  id: "figure",
  name: "Figure",
  category: "data",
  summary: "Primary KPI stat block pairing rolled numeric counter, delta pill, and inline sparkline.",
  status: "live",
  frame: "card",
  since: "1.0.0",
  keywords: ["figure", "stat", "kpi", "number", "metric", "currency"],
  props: [
    { kind: "string", name: "label", default: "Liquid Savings Balance", label: "Label" },
    { kind: "number", name: "value", default: 142800, label: "Numeric value", min: 0, max: 10000000, step: 1000 },
    { kind: "string", name: "currency", default: "BDT", label: "Currency code" },
    { kind: "string", name: "delta", default: "+12.4% vs Oct", label: "Delta badge" },
    {
      kind: "select",
      name: "deltaTone",
      default: "emerald",
      label: "Delta tone",
      options: [
        { value: "emerald", label: "Emerald" },
        { value: "primary", label: "Primary" },
        { value: "amber", label: "Amber" },
        { value: "rose", label: "Rose" },
        { value: "neutral", label: "Neutral" },
      ],
    },
    { kind: "string", name: "hint", default: "Combined City Bank & bKash ready balance", label: "Subtitle hint" },
    { kind: "json", name: "sparkline", default: DEFAULT_SPARKLINE, label: "Sparkline series JSON" },
  ],
  defaultProps: {
    label: "Liquid Savings Balance",
    value: 142800,
    currency: "BDT",
    delta: "+12.4% vs Oct",
    deltaTone: "emerald",
    hint: "Combined City Bank & bKash ready balance",
    sparkline: DEFAULT_SPARKLINE,
    sparklineTone: "emerald",
  },
  example: {
    label: "Monthly Net Burn",
    value: 54200,
    currency: "BDT",
    delta: "-6.1% vs last month",
    deltaTone: "emerald",
    hint: "Below ৳62,000 target runway burn ceiling",
    sparkline: [61200, 59400, 58100, 56900, 55300, 54200],
    sparklineTone: "primary",
  },
};
