import type { BlockMeta } from "@/blocks/types";
import type { ProgressBlockProps } from "./progress";

export const progressMeta: BlockMeta<ProgressBlockProps> = {
  id: "progress",
  name: "Progress",
  category: "feedback",
  summary: "Goal and cap progress meter with threshold-aware emerald, amber, and rose tones.",
  status: "live",
  frame: "flow",
  since: "1.0.0",
  keywords: ["progress", "bar", "cap", "budget", "completion", "meter"],
  props: [
    { kind: "string", name: "label", default: "Groceries & Bazar budget", label: "Label" },
    { kind: "number", name: "value", default: 18400, label: "Current Value", min: 0, max: 100000, step: 500 },
    { kind: "number", name: "max", default: 25000, label: "Target / Limit", min: 1000, max: 100000, step: 500 },
    {
      kind: "select",
      name: "tone",
      default: "auto",
      label: "Tone",
      options: [
        { value: "auto", label: "Auto by threshold" },
        { value: "primary", label: "Primary" },
        { value: "emerald", label: "Emerald" },
        { value: "amber", label: "Amber" },
        { value: "rose", label: "Rose" },
      ],
    },
    { kind: "boolean", name: "showLabel", default: true, label: "Show percentage" },
  ],
  defaultProps: {
    label: "Groceries & Bazar budget",
    value: 18400,
    max: 25000,
    tone: "auto",
    showLabel: true,
    pulseNearLimit: false,
  },
  example: {
    label: "Eid Salami Savings Reserve",
    value: 36500,
    max: 45000,
    tone: "emerald",
    showLabel: true,
    pulseNearLimit: false,
  },
};
