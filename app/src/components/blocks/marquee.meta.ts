import type { BlockMeta } from "@/blocks/types";
import type { MarqueeBlockProps } from "./marquee";

const DEFAULT_BADGES = [
  "BDT Native (৳)",
  "bKash & Nagad Aware",
  "WebAuthn Passkeys",
  "Zero Spreadsheet Formulas",
  "Tour Split Settlement",
  "100% Privacy Toggle",
];

export const marqueeMeta: BlockMeta<MarqueeBlockProps> = {
  id: "marquee",
  name: "Marquee",
  category: "marketing",
  summary: "Viewport-gated continuous capability strip with automatic reduced-motion fallback grid.",
  status: "live",
  frame: "bleed",
  since: "1.0.0",
  keywords: ["marquee", "ticker", "proof", "strip", "badges"],
  props: [
    { kind: "json", name: "badges", default: DEFAULT_BADGES, label: "Proof badges JSON" },
    { kind: "number", name: "speedSeconds", default: 26, label: "Loop seconds", min: 10, max: 60, step: 2 },
  ],
  defaultProps: {
    badges: DEFAULT_BADGES,
    speedSeconds: 26,
  },
  example: {
    badges: [
      "City Bank CSV Ready",
      "BRAC Bank DPS Tracker",
      "Household Envelope Split",
      "30-Day Snapshot Export",
    ],
    speedSeconds: 24,
  },
};
