import type { BlockMeta } from "@/blocks/types";
import type { GatherBlockProps } from "./gather";

const DEFAULT_SOURCES = [
  { label: "City Bank Checking", amount: "৳1,42,800" },
  { label: "bKash Wallet", amount: "৳18,450" },
  { label: "Nagad Everyday", amount: "৳9,200" },
];

export const gatherMeta: BlockMeta<GatherBlockProps> = {
  id: "gather",
  name: "Gather",
  category: "layout",
  summary: "Converging source-to-summary collector aggregating wallets and checking accounts into net readiness.",
  status: "live",
  frame: "panel",
  since: "1.0.0",
  keywords: ["gather", "aggregate", "liquidity", "rollup", "summary"],
  props: [
    { kind: "string", name: "title", default: "Consolidated Liquidity Inputs", label: "Heading" },
    { kind: "json", name: "sources", default: DEFAULT_SOURCES, label: "Input accounts JSON" },
    { kind: "string", name: "totalLabel", default: "Total Liquid Ready", label: "Output label" },
    { kind: "string", name: "totalValue", default: "৳1,70,450", label: "Output amount" },
  ],
  defaultProps: {
    title: "Consolidated Liquidity Inputs",
    sources: DEFAULT_SOURCES,
    totalLabel: "Total Liquid Ready",
    totalValue: "৳1,70,450",
  },
  example: {
    title: "Savings Pool Contributors",
    sources: [
      { label: "Tariq Monthly Transfer", amount: "৳22,000" },
      { label: "Nadia Monthly Transfer", amount: "৳18,000" },
      { label: "Quarter Interest Yield", amount: "৳3,450" },
    ],
    totalLabel: "Pooled Flat Fund",
    totalValue: "৳43,450",
  },
};
