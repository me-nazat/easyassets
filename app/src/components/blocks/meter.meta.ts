import type { BlockMeta } from "@/blocks/types";
import type { MeterBlockProps } from "./meter";

export const meterMeta: BlockMeta<MeterBlockProps> = {
  id: "meter",
  name: "Meter",
  category: "data",
  summary: "Envelope velocity bullet gauge comparing current BDT spend against cap and projected pace.",
  status: "live",
  frame: "card",
  since: "1.0.0",
  keywords: ["meter", "bullet", "envelope", "budget", "velocity", "pace"],
  props: [
    { kind: "string", name: "category", default: "Groceries & Bazar", label: "Category" },
    { kind: "number", name: "spent", default: 18400, label: "Spent (BDT)", min: 0, max: 100000, step: 500 },
    { kind: "number", name: "limit", default: 24000, label: "Monthly cap (BDT)", min: 1000, max: 100000, step: 500 },
    { kind: "number", name: "projected", default: 22100, label: "Projected total", min: 0, max: 100000, step: 500 },
    { kind: "number", name: "daysRemaining", default: 7, label: "Days remaining", min: 1, max: 31, step: 1 },
  ],
  defaultProps: {
    category: "Groceries & Bazar",
    spent: 18400,
    limit: 24000,
    projected: 22100,
    daysRemaining: 7,
    currency: "BDT",
    compact: false,
  },
  example: {
    category: "Dining Out & Cafes",
    spent: 11200,
    limit: 12000,
    projected: 13400,
    daysRemaining: 6,
    currency: "BDT",
    compact: false,
  },
};
