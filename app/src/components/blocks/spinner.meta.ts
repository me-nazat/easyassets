import type { BlockMeta } from "@/blocks/types";
import type { SpinnerBlockProps } from "./spinner";

export const spinnerMeta: BlockMeta<SpinnerBlockProps> = {
  id: "spinner",
  name: "Spinner",
  category: "feedback",
  summary: "Lightweight CSS-first loading ring with accessible status announcement.",
  status: "live",
  frame: "flow",
  since: "1.0.0",
  keywords: ["spinner", "loading", "busy", "sync", "activity"],
  props: [
    { kind: "string", name: "label", default: "Syncing ledger balances...", label: "Status label" },
    {
      kind: "select",
      name: "size",
      default: "md",
      label: "Size",
      options: [
        { value: "sm", label: "Small" },
        { value: "md", label: "Medium" },
        { value: "lg", label: "Large" },
      ],
    },
    {
      kind: "select",
      name: "tone",
      default: "primary",
      label: "Tone",
      options: [
        { value: "primary", label: "Primary" },
        { value: "emerald", label: "Emerald" },
        { value: "neutral", label: "Neutral" },
      ],
    },
  ],
  defaultProps: {
    label: "Syncing ledger balances...",
    size: "md",
    tone: "primary",
  },
  example: {
    label: "Importing BRAC Bank statement rows...",
    size: "sm",
    tone: "emerald",
  },
};
