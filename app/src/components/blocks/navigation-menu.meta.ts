import type { BlockMeta } from "@/blocks/types";
import type { NavigationMenuBlockProps } from "./navigation-menu";

const DEFAULT_MENU = [
  { id: "how", label: "Workflow", href: "#how-it-works" },
  {
    id: "workspace",
    label: "Workspaces",
    children: [
      { label: "Dashboard", href: "/dashboard", description: "Live liquidity & monthly pace" },
      { label: "Monthly Envelopes", href: "/my-month", description: "Category caps with rollover" },
      { label: "Shared Tours", href: "/tours", description: "Equal & custom group settlement" },
    ],
  },
  { id: "blocks", label: "Blocks", href: "/blocks" },
  { id: "faq", label: "FAQ", href: "#faq" },
];

export const navigationMenuMeta: BlockMeta<NavigationMenuBlockProps> = {
  id: "navigation-menu",
  name: "Navigation Menu",
  category: "navigation-chrome",
  summary: "Accessible multi-item navigation bar with Escape-dismissible dropdown panels.",
  status: "live",
  frame: "flow",
  since: "1.0.0",
  keywords: ["navigation", "navbar", "menu", "dropdown", "header"],
  props: [
    { kind: "json", name: "items", default: DEFAULT_MENU, label: "Menu items JSON" },
  ],
  defaultProps: {
    items: DEFAULT_MENU,
  },
  example: {
    items: DEFAULT_MENU,
  },
};
