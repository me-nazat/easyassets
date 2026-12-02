import type { BlockMeta } from "@/blocks/types";
import type { ToggleGroupBlockProps } from "./toggle-group";

const DEFAULT_OPTIONS = [
  { id: "all", label: "All Entries", badge: "24" },
  { id: "expense", label: "Expenses", badge: "19" },
  { id: "income", label: "Income", badge: "4" },
  { id: "transfer", label: "Transfers", badge: "1" },
];

export const toggleGroupMeta: BlockMeta<ToggleGroupBlockProps> = {
  id: "toggle-group",
  name: "Toggle Group",
  category: "form",
  summary: "Single- or multi-select grouped pill buttons with aria-pressed states and counts.",
  status: "live",
  frame: "flow",
  since: "1.0.0",
  keywords: ["toggle", "filter", "chips", "segmented", "multi-select"],
  props: [
    { kind: "string", name: "label", default: "Entry filter", label: "Group label" },
    { kind: "json", name: "options", default: DEFAULT_OPTIONS, label: "Options JSON" },
    {
      kind: "select",
      name: "selectionMode",
      default: "single",
      label: "Selection mode",
      options: [
        { value: "single", label: "Single select" },
        { value: "multiple", label: "Multi select" },
      ],
    },
    { kind: "json", name: "defaultSelected", default: ["all"], label: "Default selected IDs" },
  ],
  defaultProps: {
    label: "Entry filter",
    options: DEFAULT_OPTIONS,
    selectionMode: "single",
    defaultSelected: ["all"],
  },
  example: {
    label: "Active accounts filter",
    options: [
      { id: "bkash", label: "bKash Wallet", badge: "৳14k" },
      { id: "city", label: "City Bank", badge: "৳1.4L" },
      { id: "dps", label: "BRAC DPS", badge: "৳2.2L" },
    ],
    selectionMode: "multiple",
    defaultSelected: ["bkash", "city"],
  },
};
