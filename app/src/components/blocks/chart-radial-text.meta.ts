import type { BlockMeta } from "@/blocks/types";
import type { ChartRadialTextBlockProps } from "./chart-radial-text";

export const chartRadialTextMeta: BlockMeta<ChartRadialTextBlockProps> = {
  id: "chart-radial-text",
  name: "Chart Radial Text",
  category: "chart",
  summary: "Hero center-figure radial arc chart highlighting savings goal completion at a glance.",
  status: "live",
  frame: "panel",
  since: "1.0.0",
  keywords: ["radial", "text", "donut", "goal", "gauge", "chart"],
  props: [
    { kind: "string", name: "title", default: "Savings Goal Readiness", label: "Title" },
    { kind: "string", name: "subtitle", default: "Funded share of Dhaka Emergency Vault", label: "Subtitle" },
    { kind: "number", name: "percent", default: 77, label: "Completion %", min: 0, max: 100, step: 1 },
    { kind: "string", name: "centerValue", default: "৳3.85L", label: "Center readout" },
    { kind: "string", name: "centerLabel", default: "of ৳5.0L target", label: "Center caption" },
    {
      kind: "select",
      name: "tone",
      default: "emerald",
      label: "Stroke tone",
      options: [
        { value: "emerald", label: "Emerald" },
        { value: "primary", label: "Primary" },
        { value: "amber", label: "Amber" },
      ],
    },
  ],
  defaultProps: {
    title: "Savings Goal Readiness",
    subtitle: "Funded share of Dhaka Emergency Vault",
    percent: 77,
    centerValue: "৳3.85L",
    centerLabel: "of ৳5.0L target",
    tone: "emerald",
  },
  example: {
    title: "Health Score Index",
    subtitle: "Five liquidity, burn, and savings signals",
    percent: 86,
    centerValue: "86 / 100",
    centerLabel: "Resilient tier",
    tone: "primary",
  },
};
