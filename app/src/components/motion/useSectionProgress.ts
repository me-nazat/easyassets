"use client";

import { useRef, type RefObject } from "react";
import { useScroll, type MotionValue } from "framer-motion";
import { useMotionSafe } from "@/lib/motion";

type ScrollOffsetEdge =
  | "start"
  | "center"
  | "end"
  | `${number} ${number}`
  | `${number} start`
  | `${number} center`
  | `${number} end`
  | `start ${number}`
  | `start start`
  | `start center`
  | `start end`
  | `center ${number}`
  | `center start`
  | `center center`
  | `center end`
  | `end ${number}`
  | `end start`
  | `end center`
  | `end end`;

export type SectionScrollOffset = [ScrollOffsetEdge, ScrollOffsetEdge];

/**
 * Direct compositor-friendly section scroll progress without stacked `useSpring` lag.
 */
export function useSectionProgress<T extends HTMLElement = HTMLElement>(options?: {
  targetRef?: RefObject<T | null>;
  offset?: SectionScrollOffset;
}): {
  ref: RefObject<T | null>;
  scrollYProgress: MotionValue<number>;
  active: boolean;
} {
  const { enabled } = useMotionSafe();
  const internalRef = useRef<T | null>(null);
  const resolvedRef = options?.targetRef ?? internalRef;

  const { scrollYProgress } = useScroll({
    target: resolvedRef,
    offset: options?.offset ?? ["start end", "end start"],
  });

  return {
    ref: resolvedRef,
    scrollYProgress,
    active: enabled,
  };
}
