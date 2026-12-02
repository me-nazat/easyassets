import en from "@/locales/en.json";
import type { BlockMeta } from "@/blocks/types";
import type { FractionBlockProps } from "./fraction";

export const fractionMeta: BlockMeta<FractionBlockProps> = {
  id: "fraction",
  name: "Fraction",
  category: "data",
  summary: "Numerator/denominator quota card pairing exact Taka progress with remaining gap.",
  status: "live",
  frame: "card",
  since: "1.0.0",
  keywords: ["fraction", "ratio", "goal", "target", "split", "quota"],
  props: [
    { kind: "string", name: "label", default: en.blocks.fractionLabel, label: "Label" },
    { kind: "number", name: "numerator", default: 385000, label: "Numerator", min: 0, max: 5000000, step: 5000 },
    { kind: "number", name: "denominator", default: 500000, label: "Denominator", min: 1000, max: 5000000, step: 5000 },
    { kind: "string", name: "unitPrefix", default: "৳", label: "Currency symbol" },
    { kind: "string", name: "caption", default: "Emergency Fund target locked for Dhaka Q4 readiness", label: "Caption" },
  ],
  defaultProps: {
    label: en.blocks.fractionLabel,
    numerator: 385000,
    denominator: 500000,
    unitPrefix: "৳",
    caption: "Emergency Fund target locked for Dhaka Q4 readiness",
  },
  example: {
    label: "Apartment Downpayment Milestone",
    numerator: 1240000,
    denominator: 1800000,
    unitPrefix: "৳",
    caption: "City Bank DPS + treasury notes combined",
  },
};
