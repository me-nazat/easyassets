"use client";

import { useMotionSafe } from "@/lib/motion";
import { useActionFrequency } from "@/lib/motion/frequency";
import { PRINCIPLE_SUPPRESSION_BY_KEY } from "@/lib/motion/suppression";
import { useCoarsePointer } from "./useCoarsePointer";
import { useMotionLabOverrides } from "./MotionLabContext";

/**
 * Shared guard combining global reduced-motion (`useMotionSafe`),
 * 7-day frequency downgrade (Principle 18), pointer coarse check (M4),
 * and live MotionLab overrides without importing full prose metadata.
 */
export function usePrincipledMotion(
  principleKey: string,
  frequencyActionId?: string
): {
  active: boolean;
  coarse: boolean;
  highFrequency: boolean;
} {
  const { enabled } = useMotionSafe();
  const coarse = useCoarsePointer();
  const lab = useMotionLabOverrides();
  const { isHighFrequency } = useActionFrequency(frequencyActionId);

  const forbidden = PRINCIPLE_SUPPRESSION_BY_KEY[principleKey];
  if (!forbidden) {
    throw new Error(`Unknown motion principle key: "${principleKey}"`);
  }

  const disabledInLab = Boolean(lab?.disabledPrinciples?.has(principleKey));
  const forcedReduced = Boolean(lab?.forceReducedMotion);
  const effectiveHighFreq = Boolean(lab?.forceHighFrequency) || isHighFrequency;

  const suppressedByFreq =
    effectiveHighFreq && forbidden.includes("high-frequency-action");
  const suppressedByCoarse =
    coarse && forbidden.includes("pointer-coarse");

  return {
    active: enabled && !forcedReduced && !disabledInLab && !suppressedByFreq && !suppressedByCoarse,
    coarse,
    highFrequency: effectiveHighFreq,
  };
}
