import type { BlockMeta } from "@/blocks/types";
import type { CornersBlockProps } from "./corners";

export const cornersMeta: BlockMeta<CornersBlockProps> = {
  id: "corners",
  name: "Corners",
  category: "layout",
  summary: "Precision corner-bracketed callout frame for guarantees, audits, and key insights.",
  status: "live",
  frame: "card",
  since: "1.0.0",
  keywords: ["corners", "frame", "callout", "brackets", "highlight"],
  props: [
    { kind: "string", name: "eyebrow", default: "Verified Benchmark", label: "Eyebrow" },
    { kind: "string", name: "title", default: "Zero External Data Brokers", label: "Heading" },
    { kind: "string", name: "metric", default: "100%", label: "Corner Metric" },
    {
      kind: "string",
      name: "body",
      default: "Ledger entries remain encrypted in your workspace with opt-in snapshots only.",
      label: "Description",
    },
  ],
  defaultProps: {
    eyebrow: "Verified Benchmark",
    title: "Zero External Data Brokers",
    metric: "100%",
    body: "Ledger entries remain encrypted in your workspace with opt-in snapshots only.",
  },
  example: {
    eyebrow: "Dhaka Utility Rule",
    title: "DESCO & ISP Bills Covered Early",
    metric: "৳7,450",
    body: "Every recurring monthly utility obligation has reserved cash before discretionary spend.",
  },
};
