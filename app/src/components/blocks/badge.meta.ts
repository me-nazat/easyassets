import en from "@/locales/en.json";
import type { BlockMeta } from "@/blocks/types";
import type { BadgeBlockProps } from "./badge";

export const badgeMeta: BlockMeta<BadgeBlockProps> = {
  id: "badge",
  name: "Badge",
  category: "feedback",
  summary: "Compact semantic pill showing status, verification, or category state without ambiguity.",
  status: "live",
  frame: "flow",
  since: "1.0.0",
  keywords: ["badge", "pill", "status", "tag", "label", "chip"],
  props: [
    { kind: "string", name: "label", default: en.blocks.badgeLabel, label: "Label" },
    {
      kind: "select",
      name: "tone",
      default: "emerald",
      label: "Tone",
      options: [
        { value: "neutral", label: "Neutral" },
        { value: "primary", label: "Primary" },
        { value: "emerald", label: "Emerald" },
        { value: "amber", label: "Amber" },
        { value: "rose", label: "Rose" },
      ],
    },
    { kind: "boolean", name: "dot", default: true, label: "Status indicator" },
  ],
  defaultProps: {
    label: en.blocks.badgeLabel,
    tone: "emerald",
    dot: true,
  },
  example: {
    label: "BDT Reconciled",
    tone: "emerald",
    dot: true,
  },
};
