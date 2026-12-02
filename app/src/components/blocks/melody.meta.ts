import type { BlockMeta } from "@/blocks/types";
import type { MelodyBlockProps } from "./melody";

const DEFAULT_NOTES = [
  { label: "Payday", value: "1st · +৳1,45,000", tone: "emerald" as const },
  { label: "Housing", value: "3rd · -৳28,000", tone: "primary" as const },
  { label: "Utility DPS", value: "10th · -৳12,000", tone: "amber" as const },
  { label: "Reserve Surge", value: "25th · +৳34,500", tone: "emerald" as const },
];

export const melodyMeta: BlockMeta<MelodyBlockProps> = {
  id: "melody",
  name: "Melody",
  category: "marketing",
  summary: "Rhythm-spaced milestone beat cards highlighting monthly inflows and bill dates.",
  status: "live",
  frame: "panel",
  since: "1.0.0",
  keywords: ["melody", "cadence", "rhythm", "timeline", "payday"],
  props: [
    { kind: "string", name: "title", default: "Monthly Cash Cadence", label: "Heading" },
    { kind: "json", name: "notes", default: DEFAULT_NOTES, label: "Beat cards JSON" },
  ],
  defaultProps: {
    title: "Monthly Cash Cadence",
    notes: DEFAULT_NOTES,
  },
  example: {
    title: "Tour Expense Cadence",
    notes: [
      { label: "Transport", value: "Day 1 · ৳6,400", tone: "primary" },
      { label: "Resort Deposit", value: "Day 1 · ৳14,000", tone: "amber" },
      { label: "Dinner Split", value: "Day 2 · ৳3,900", tone: "emerald" },
      { label: "Settlement", value: "Day 3 · Reconciled", tone: "emerald" },
    ],
  },
};
