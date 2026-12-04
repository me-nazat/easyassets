"use client";

import type { RefObject } from "react";
import { useTransform, type MotionStyle, type MotionValue } from "framer-motion";
import { useSectionProgress, type SectionScrollOffset } from "./useSectionProgress";

/**
 * Transform-only scroll parallax driven directly from `useScroll` -> `useTransform`
 * (zero `useSpring` stacking), automatically disabled under reduced/off motion modes.
 */
export function useParallax<T extends HTMLElement = HTMLElement>(options?: {
  targetRef?: RefObject<T | null>;
  offset?: SectionScrollOffset;
  range?: [number, number];
  scaleRange?: [number, number];
}): {
  ref: RefObject<T | null>;
  y: MotionValue<number>;
  scale: MotionValue<number>;
  style: MotionStyle | undefined;
  active: boolean;
  progress: MotionValue<number>;
} {
  const { ref, scrollYProgress, active } = useSectionProgress<T>({
    targetRef: options?.targetRef,
    offset: options?.offset,
  });

  const y = useTransform(scrollYProgress, [0, 1], options?.range ?? [16, -24]);
  const scale = useTransform(scrollYProgress, [0, 1], options?.scaleRange ?? [1, 1]);

  const style: MotionStyle | undefined = active
    ? options?.scaleRange
      ? { y, scale }
      : { y }
    : undefined;

  return {
    ref,
    y,
    scale,
    style,
    active,
    progress: scrollYProgress,
  };
}
