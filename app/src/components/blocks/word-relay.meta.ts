import en from "@/locales/en.json";
import type { BlockMeta } from "@/blocks/types";
import type { WordRelayBlockProps } from "./word-relay";

export const wordRelayMeta: BlockMeta<WordRelayBlockProps> = {
  id: "word-relay",
  name: "Word relay",
  category: "marketing",
  summary: "Staggered typographic relay revealing domain phrases smoothly on enter.",
  status: "live",
  frame: "flow",
  since: "1.0.0",
  keywords: ["word relay", "typography", "headline", "stagger", "editorial"],
  props: [
    { kind: "string", name: "prefix", default: en.blocks.wordRelayPrefix, label: "Headline prefix" },
    { kind: "string", name: "accent", default: en.blocks.wordRelayAccent, label: "Accent ending" },
    {
      kind: "json",
      name: "words",
      default: ["salary", "bKash", "rent", "grocery", "savings"],
      label: "Relay words JSON",
    },
  ],
  defaultProps: {
    prefix: en.blocks.wordRelayPrefix,
    accent: en.blocks.wordRelayAccent,
    words: ["salary", "bKash", "rent", "grocery", "savings"],
  },
  example: {
    prefix: "One calm ledger for every",
    accent: "Taka movement.",
    words: ["City Bank", "Nagad", "bKash", "BRAC DPS", "Shared Tours"],
  },
};
