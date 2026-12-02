import type { BlockMeta } from "@/blocks/types";
import type { ReadingTrailBlockProps } from "./reading-trail";

const DEFAULT_STEPS = [
  { id: "capture", label: "1. Capture", anchorHref: "#how-it-works" },
  { id: "categorise", label: "2. Categorise", anchorHref: "#capabilities" },
  { id: "budget", label: "3. Cap & Track", anchorHref: "#interactive-tour" },
  { id: "forecast", label: "4. Compound", anchorHref: "#faq" },
];

export const readingTrailMeta: BlockMeta<ReadingTrailBlockProps> = {
  id: "reading-trail",
  name: "Reading trail",
  category: "navigation",
  summary: "Stepwise section trail and anchor jumper showing progress through multi-band flows.",
  status: "live",
  frame: "flow",
  since: "1.0.0",
  keywords: ["reading trail", "progress", "steps", "anchors", "wayfinding"],
  props: [
    { kind: "json", name: "steps", default: DEFAULT_STEPS, label: "Trail steps JSON" },
    { kind: "string", name: "activeStepId", default: "capture", label: "Active Step ID" },
  ],
  defaultProps: {
    steps: DEFAULT_STEPS,
    activeStepId: "capture",
  },
  example: {
    steps: DEFAULT_STEPS,
    activeStepId: "budget",
  },
};
