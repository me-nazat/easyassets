import en from "@/locales/en.json";
import type { BlockMeta } from "@/blocks/types";
import type { ToastBlockProps } from "./toast";

export const toastMeta: BlockMeta<ToastBlockProps> = {
  id: "toast",
  name: "Toast",
  category: "feedback",
  summary: "Sonner-powered transient notification surface with matching inline preview card.",
  status: "live",
  frame: "card",
  since: "1.0.0",
  keywords: ["toast", "sonner", "notification", "alert", "snackbar", "feedback"],
  props: [
    { kind: "string", name: "title", default: en.blocks.toastTitle, label: "Title" },
    {
      kind: "string",
      name: "description",
      default: "Updated BDT cashflow summary across bKash Wallet and City Bank.",
      label: "Description",
    },
    { kind: "string", name: "buttonLabel", default: en.blocks.toastButton, label: "Trigger Label" },
    {
      kind: "select",
      name: "tone",
      default: "success",
      label: "Tone",
      options: [
        { value: "success", label: "Success" },
        { value: "info", label: "Info" },
        { value: "warning", label: "Warning" },
      ],
    },
    { kind: "boolean", name: "showInlineCard", default: true, label: "Show inline preview" },
  ],
  defaultProps: {
    title: en.blocks.toastTitle,
    description: "Updated BDT cashflow summary across bKash Wallet and City Bank.",
    buttonLabel: en.blocks.toastButton,
    tone: "success",
    showInlineCard: true,
  },
  example: {
    title: en.blocks.toastTitle,
    description: "Shwapno Superstore debit (৳2,450) categorised into Groceries & Bazar.",
    buttonLabel: en.blocks.toastButton,
    tone: "success",
    showInlineCard: true,
  },
};
