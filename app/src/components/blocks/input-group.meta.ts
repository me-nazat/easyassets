import en from "@/locales/en.json";
import type { BlockMeta } from "@/blocks/types";
import type { InputGroupBlockProps } from "./input-group";

export const inputGroupMeta: BlockMeta<InputGroupBlockProps> = {
  id: "input-group",
  name: "Input group",
  category: "form",
  summary: "Joined prefix/suffix input field for BDT amounts, merchant filtering, and inline actions.",
  status: "live",
  frame: "flow",
  since: "1.0.0",
  keywords: ["input", "prefix", "suffix", "search", "amount", "currency"],
  props: [
    { kind: "string", name: "label", default: en.blocks.inputSearchLabel, label: "Label" },
    { kind: "string", name: "placeholder", default: en.blocks.inputSearchPlaceholder, label: "Placeholder" },
    { kind: "string", name: "prefix", default: "৳", label: "Leading addon" },
    { kind: "string", name: "suffix", default: "BDT", label: "Trailing unit" },
    { kind: "string", name: "actionLabel", default: "Apply", label: "Inline button" },
    { kind: "boolean", name: "showSearchIcon", default: false, label: "Search icon" },
  ],
  defaultProps: {
    label: en.blocks.inputSearchLabel,
    placeholder: en.blocks.inputSearchPlaceholder,
    defaultValue: "",
    prefix: "৳",
    suffix: "BDT",
    actionLabel: "Apply",
    showSearchIcon: false,
    type: "text",
  },
  example: {
    label: "Monthly rent allocation",
    placeholder: "Enter amount in Taka",
    defaultValue: "28000",
    prefix: "৳",
    suffix: "BDT/mo",
    actionLabel: "Save Cap",
    showSearchIcon: false,
    type: "number",
  },
};
