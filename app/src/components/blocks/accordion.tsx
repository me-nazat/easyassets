"use client";

import { Accordion, type AccordionItemData } from "@/components/ui/Accordion";

export interface AccordionEntry {
  id: string;
  title: string;
  body: string;
}

export interface AccordionBlockProps {
  items: ReadonlyArray<AccordionEntry>;
  defaultOpenId?: string;
  allowMultiple?: boolean;
  className?: string;
}

const DEFAULT_ITEMS: AccordionEntry[] = [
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

export function AccordionBlock({
  items = DEFAULT_ITEMS,
  defaultOpenId = "bdt",
  allowMultiple = false,
  className,
}: AccordionBlockProps) {
  const mapped: AccordionItemData[] = items.map((item) => ({
    id: item.id,
    title: item.title,
    content: <p>{item.body}</p>,
  }));

  return (
    <Accordion
      items={mapped}
      defaultOpenId={defaultOpenId}
      allowMultiple={allowMultiple}
      className={className}
    />
  );
}
