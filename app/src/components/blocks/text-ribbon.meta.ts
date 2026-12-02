import en from "@/locales/en.json";
import type { BlockMeta } from "@/blocks/types";
import type { TextRibbonBlockProps } from "./text-ribbon";

export const textRibbonMeta: BlockMeta<TextRibbonBlockProps> = {
  id: "text-ribbon",
  name: "Text ribbon",
  category: "marketing",
  summary: "High-contrast horizontal editorial callout strip for release highlights and ledger guarantees.",
  status: "live",
  frame: "bleed",
  since: "1.0.0",
  keywords: ["ribbon", "banner", "strip", "highlight", "tagline"],
  props: [
    { kind: "string", name: "text", default: en.blocks.ribbonText, label: "Primary ribbon label" },
    {
      kind: "string",
      name: "secondaryText",
      default: "Zero external telemetry · Local-ready SQLite & Turso sync",
      label: "Supporting text",
    },
    {
      kind: "select",
      name: "tone",
      default: "primary",
      label: "Tone",
      options: [
        { value: "primary", label: "Primary" },
        { value: "emerald", label: "Emerald" },
        { value: "amber", label: "Amber" },
        { value: "neutral", label: "Neutral" },
      ],
    },
    { kind: "boolean", name: "skewed", default: false, label: "Subtle editorial tilt" },
  ],
  defaultProps: {
    text: en.blocks.ribbonText,
    secondaryText: "Zero external telemetry · Local-ready SQLite & Turso sync",
    tone: "primary",
    skewed: false,
  },
  example: {
    text: "SAVINGS VELOCITY UP 18%",
    secondaryText: "Dhaka Household Q4 Benchmark · Verified in ৳",
    tone: "emerald",
    skewed: false,
  },
};
