import type { BlockMeta } from "@/blocks/types";
import type { AccordionBlockProps } from "./accordion";

const DEFAULT_ITEMS = [
  {
    id: "bdt",
    title: "Why keep everything BDT-first instead of USD templates?",
    body: "Bangladeshi salaries, utility billing cycles, bKash/Nagad transfers, and Eid/annual bonus spikes do not behave like US checking averages. EasyAssets models ৳ inflows, mobile wallets, and monthly rollover natively.",
  },
  {
    id: "privacy",
    title: "Can I hide live balances when someone walks past my desk?",
    body: "Yes. Press the top-bar eye icon or enable Privacy Mask to blur or redact sensitive figures while keeping trend percentages clear.",
  },
  {
    id: "offline",
    title: "How fast does bank statement CSV import reconcile?",
    body: "Statements from City Bank, BRAC Bank, Eastern Bank, and bKash map into categorised BDT rows in a single batch preview before committing.",
  },
];

export const accordionMeta: BlockMeta<AccordionBlockProps> = {
  id: "accordion",
  name: "Accordion",
  category: "content",
  summary: "Height-animated collapsible FAQ and breakdown sections with full keyboard disclosure.",
  status: "live",
  frame: "flow",
  since: "1.0.0",
  keywords: ["accordion", "faq", "collapse", "disclosure", "sections"],
  props: [
    { kind: "json", name: "items", default: DEFAULT_ITEMS, label: "Items JSON" },
    { kind: "string", name: "defaultOpenId", default: "bdt", label: "Initial open item ID" },
    { kind: "boolean", name: "allowMultiple", default: false, label: "Allow multiple open" },
  ],
  defaultProps: {
    items: DEFAULT_ITEMS,
    defaultOpenId: "bdt",
    allowMultiple: false,
  },
  example: {
    items: DEFAULT_ITEMS,
    defaultOpenId: "privacy",
    allowMultiple: true,
  },
};
