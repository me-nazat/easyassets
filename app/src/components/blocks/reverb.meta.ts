import en from "@/locales/en.json";
import type { BlockMeta } from "@/blocks/types";
import type { ReverbBlockProps } from "./reverb";

export const reverbMeta: BlockMeta<ReverbBlockProps> = {
  id: "reverb",
  name: "Reverb",
  category: "marketing",
  summary: "Echo-layered editorial typography cadence reinforcing single-source state continuity.",
  status: "live",
  frame: "card",
  since: "1.0.0",
  keywords: ["reverb", "echo", "typography", "cascade", "statement"],
  props: [
    { kind: "string", name: "headline", default: en.blocks.reverbLabel, label: "Headline" },
    {
      kind: "string",
      name: "caption",
      default: "City Bank + bKash + Nagad balances stay aligned within a single session.",
      label: "Caption",
    },
    { kind: "number", name: "layers", default: 3, label: "Echo depth", min: 1, max: 4, step: 1 },
  ],
  defaultProps: {
    headline: en.blocks.reverbLabel,
    caption: "City Bank + bKash + Nagad balances stay aligned within a single session.",
    layers: 3,
  },
  example: {
    headline: "BDT Clarity",
    caption: "One reconciled source across desktop, mobile PWA, and encrypted snapshots.",
    layers: 3,
  },
};
