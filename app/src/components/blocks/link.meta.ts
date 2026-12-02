import en from "@/locales/en.json";
import type { BlockMeta } from "@/blocks/types";
import type { LinkBlockProps } from "./link";

export const linkMeta: BlockMeta<LinkBlockProps> = {
  id: "link",
  name: "Link",
  category: "navigation",
  summary: "Inline, pill, and surface-card navigation link with subtle arrow cue.",
  status: "live",
  frame: "flow",
  since: "1.0.0",
  keywords: ["link", "anchor", "route", "cta", "navigation"],
  props: [
    { kind: "string", name: "label", default: en.blocks.linkLabel, label: "Link label" },
    { kind: "string", name: "href", default: "/transactions", label: "Destination href" },
    { kind: "string", name: "description", default: "Filter every BDT & bKash entry across accounts.", label: "Card description" },
    {
      kind: "select",
      name: "variant",
      default: "pill",
      label: "Variant",
      options: [
        { value: "inline", label: "Inline text" },
        { value: "pill", label: "Pill button" },
        { value: "card", label: "Surface row card" },
      ],
    },
    { kind: "boolean", name: "external", default: false, label: "Open external tab" },
  ],
  defaultProps: {
    label: en.blocks.linkLabel,
    href: "/transactions",
    description: "Filter every BDT & bKash entry across accounts.",
    variant: "pill",
    external: false,
  },
  example: {
    label: "Explore 30-day shared snapshot report",
    href: "/reports",
    description: "Export a crisp snapshot for family or co-founder review.",
    variant: "card",
    external: false,
  },
};
