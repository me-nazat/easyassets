import type { BlockMeta } from "@/blocks/types";
import type { SwitchBlockProps } from "./switch";

export const switchMeta: BlockMeta<SwitchBlockProps> = {
  id: "switch",
  name: "Switch",
  category: "form",
  summary: "Accessible boolean preference toggle with tactile detent thumb and description.",
  status: "live",
  frame: "flow",
  since: "1.0.0",
  keywords: ["switch", "toggle", "boolean", "preference", "privacy"],
  props: [
    { kind: "string", name: "label", default: "Privacy amount mask", label: "Label" },
    {
      kind: "string",
      name: "description",
      default: "Hide sensitive ৳ balances in shared rooms and screenshots.",
      label: "Description",
    },
    { kind: "boolean", name: "defaultChecked", default: true, label: "Checked" },
    { kind: "boolean", name: "disabled", default: false, label: "Disabled" },
  ],
  defaultProps: {
    label: "Privacy amount mask",
    description: "Hide sensitive ৳ balances in shared rooms and screenshots.",
    defaultChecked: true,
    disabled: false,
  },
  example: {
    label: "Auto-sync bKash notifications",
    description: "Draft incoming transfer alerts into your monthly review queue.",
    defaultChecked: true,
    disabled: false,
  },
};
