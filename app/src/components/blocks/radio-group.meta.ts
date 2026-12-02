import type { BlockMeta } from "@/blocks/types";
import type { RadioGroupBlockProps } from "./radio-group";

const DEFAULT_OPTIONS = [
  { id: "rollover", label: "Strict Monthly Reset", description: "Reset unused cap back to savings each 1st.", badge: "Recommended" },
  { id: "carry", label: "Rollover Balance", description: "Carry surplus Taka into next month's envelope." },
  { id: "flexible", label: "Soft Advisory", description: "Track velocity without blocking new entries." },
];

export const radioGroupMeta: BlockMeta<RadioGroupBlockProps> = {
  id: "radio-group",
  name: "Radio Group",
  category: "form",
  summary: "Accessible arrow-key navigable choice cards for rollover rules and payoff strategies.",
  status: "live",
  frame: "panel",
  since: "1.0.0",
  keywords: ["radio", "choice", "selection", "strategy", "form"],
  props: [
    { kind: "string", name: "label", default: "Envelope cadence", label: "Group label" },
    { kind: "json", name: "options", default: DEFAULT_OPTIONS, label: "Options JSON" },
    { kind: "string", name: "defaultValue", default: "rollover", label: "Initial selected ID" },
    {
      kind: "select",
      name: "layout",
      default: "stacked",
      label: "Layout",
      options: [
        { value: "stacked", label: "Stacked cards" },
        { value: "horizontal", label: "3-column row" },
      ],
    },
  ],
  defaultProps: {
    label: "Envelope cadence",
    options: DEFAULT_OPTIONS,
    defaultValue: "rollover",
    layout: "stacked",
  },
  example: {
    label: "Debt payoff strategy",
    options: [
      { id: "avalanche", label: "Avalanche", description: "Pay highest APR card first.", badge: "Saves ৳14,200" },
      { id: "snowball", label: "Snowball", description: "Clear smallest balance first for quick momentum." },
    ],
    defaultValue: "avalanche",
    layout: "stacked",
  },
};
