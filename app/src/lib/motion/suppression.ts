export type MotionSuppressionFlag =
  | "reduced-motion"
  | "pointer-coarse"
  | "high-frequency-action"
  | "off-screen"
  | "during-scroll"
  | "low-end-device";

/**
 * Compact suppression matrix mirrored from `PRINCIPLES` (`src/lib/motion/principles.ts`)
 * so lightweight UI primitives avoid importing the full prose specification registry.
 */
export const PRINCIPLE_SUPPRESSION_BY_KEY: Record<string, readonly MotionSuppressionFlag[]> = {
  exaggeration: ["reduced-motion", "high-frequency-action"],
  "origin-awareness": ["reduced-motion", "high-frequency-action"],
  staggering: ["reduced-motion", "high-frequency-action", "off-screen"],
  "squash-and-stretch": ["reduced-motion", "high-frequency-action"],
  "rubber-banding": ["reduced-motion", "low-end-device"],
  "doherty-threshold": ["off-screen"],
  anticipation: ["reduced-motion", "high-frequency-action"],
  "fittss-law": ["during-scroll"],
  "slow-in-slow-out": ["reduced-motion"],
  "hicks-law": ["off-screen"],
  "follow-through": ["reduced-motion", "high-frequency-action", "during-scroll"],
  arcs: ["reduced-motion", "pointer-coarse"],
  "von-restorff-effect": ["off-screen"],
  timing: ["off-screen"],
  "interruptible-motion": ["reduced-motion"],
  "secondary-action": ["reduced-motion", "high-frequency-action"],
  "solid-drawing": ["reduced-motion", "pointer-coarse", "during-scroll"],
  "frequency-of-use": ["low-end-device"],
  "peak-end-rule": ["reduced-motion", "high-frequency-action"],
};
