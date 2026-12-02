import en from "@/locales/en.json";
import type { BlockMeta } from "@/blocks/types";
import type { SliderBlockProps } from "./slider";

export const sliderMeta: BlockMeta<SliderBlockProps> = {
  id: "slider",
  name: "Slider",
  category: "form",
  summary: "Range allocator for monthly caps, savings rate targets, and tour budget splits.",
  status: "live",
  frame: "flow",
  since: "1.0.0",
  keywords: ["slider", "range", "budget", "allocation", "target"],
  props: [
    { kind: "string", name: "label", default: en.blocks.sliderLabel, label: "Label" },
    { kind: "number", name: "defaultValue", default: 25000, label: "Initial Value", min: 0, max: 100000, step: 1000 },
    { kind: "number", name: "min", default: 0, label: "Minimum", min: 0, max: 50000, step: 500 },
    { kind: "number", name: "max", default: 100000, label: "Maximum", min: 10000, max: 500000, step: 5000 },
    { kind: "number", name: "step", default: 1000, label: "Step", min: 100, max: 5000, step: 100 },
    { kind: "string", name: "prefix", default: "৳", label: "Currency / Unit Prefix" },
  ],
  defaultProps: {
    label: en.blocks.sliderLabel,
    defaultValue: 25000,
    min: 0,
    max: 100000,
    step: 1000,
    prefix: "৳",
    suffix: "",
  },
  example: {
    label: "Cox's Bazar Tour Pool Per Seat",
    defaultValue: 18500,
    min: 5000,
    max: 50000,
    step: 500,
    prefix: "৳",
    suffix: "/person",
  },
};
