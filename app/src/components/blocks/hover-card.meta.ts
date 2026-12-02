import type { BlockMeta } from "@/blocks/types";
import type { HoverCardBlockProps } from "./hover-card";

export const hoverCardMeta: BlockMeta<HoverCardBlockProps> = {
  id: "hover-card",
  name: "Hover Card",
  category: "layout",
  summary: "Hover- and focus-triggered account/merchant inspection popover with Escape dismissal.",
  status: "live",
  frame: "flow",
  since: "1.0.0",
  keywords: ["hover card", "popover", "preview", "account", "inspection"],
  props: [
    { kind: "string", name: "triggerLabel", default: "Inspect City Bank Checking", label: "Trigger text" },
    { kind: "string", name: "headline", default: "City Bank Checking · ••4821", label: "Card title" },
    { kind: "string", name: "subtitle", default: "Primary salary & recurring utilities account", label: "Subtitle" },
    { kind: "string", name: "metric", default: "৳1,42,800", label: "Highlighted figure" },
    {
      kind: "string",
      name: "detail",
      default: "Last reconciled 14 mins ago · 4 pending DESCO & internet mandates.",
      label: "Footer note",
    },
    {
      kind: "select",
      name: "align",
      default: "left",
      label: "Alignment",
      options: [
        { value: "left", label: "Left" },
        { value: "right", label: "Right" },
      ],
    },
  ],
  defaultProps: {
    triggerLabel: "Inspect City Bank Checking",
    headline: "City Bank Checking · ••4821",
    subtitle: "Primary salary & recurring utilities account",
    metric: "৳1,42,800",
    detail: "Last reconciled 14 mins ago · 4 pending DESCO & internet mandates.",
    align: "left",
  },
  example: {
    triggerLabel: "Shwapno Monthly Trend",
    headline: "Shwapno Superstore · Dhanmondi",
    subtitle: "7 grocery trips this month",
    metric: "৳11,940",
    detail: "Averaging ৳1,705 per basket — 8% lower than last month.",
    align: "left",
  },
};
