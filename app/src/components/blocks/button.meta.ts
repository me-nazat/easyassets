import en from "@/locales/en.json";
import type { BlockMeta } from "@/blocks/types";
import type { ButtonBlockProps } from "./button";

export const buttonMeta: BlockMeta<ButtonBlockProps> = {
  id: "button",
  name: "Button",
  category: "form",
  summary: "Primary, secondary, outline, ghost, and danger action triggers with tactile spring press.",
  status: "live",
  frame: "flow",
  since: "1.0.0",
  keywords: ["button", "cta", "action", "submit", "trigger", "form"],
  props: [
    { kind: "string", name: "label", default: en.blocks.buttonLabel, label: "Label" },
    {
      kind: "select",
      name: "variant",
      default: "primary",
      label: "Variant",
      options: [
        { value: "primary", label: "Primary" },
        { value: "secondary", label: "Secondary" },
        { value: "outline", label: "Outline" },
        { value: "ghost", label: "Ghost" },
        { value: "danger", label: "Danger" },
      ],
    },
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
    { kind: "boolean", name: "sheen", default: false, label: "Metallic sheen" },
    { kind: "boolean", name: "loading", default: false, label: "Loading state" },
    { kind: "boolean", name: "disabled", default: false, label: "Disabled" },
  ],
  defaultProps: {
    label: en.blocks.buttonLabel,
    variant: "primary",
    size: "md",
    sheen: false,
    loading: false,
    disabled: false,
  },
  example: {
    label: en.blocks.buttonLabel,
    variant: "primary",
    size: "md",
    sheen: true,
    loading: false,
    disabled: false,
  },
};
