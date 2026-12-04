"use client";

import { useCallback, type PointerEvent as ReactPointerEvent } from "react";
import { useMotionValue, useSpring } from "framer-motion";
import { SPRINGS, useMotionSafe } from "@/lib/motion";
import { useCoarsePointer } from "./useCoarsePointer";

/**
 * Spring-driven magnetic pointer attraction for primary CTAs (`maxPx <= 8`),
 * outputting GPU transform `x`/`y` MotionValues cleanly disabled on coarse
 * pointers and reduced/off motion modes.
 */
export function useMagnetic(options?: { maxPx?: number; strength?: number; disabled?: boolean }) {
  const { enabled } = useMotionSafe();
  const coarse = useCoarsePointer();
  const maxPx = Math.min(8, Math.max(0, options?.maxPx ?? 8));
  const strength = options?.strength ?? 0.28;
  const active = enabled && !options?.disabled && !coarse && maxPx > 0;

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, SPRINGS.cursor);
  const y = useSpring(rawY, SPRINGS.cursor);

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (!active || e.pointerType === "touch") return;
      const rect = e.currentTarget.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
      rawX.set(Math.max(-maxPx, Math.min(maxPx, dx)));
      rawY.set(Math.max(-maxPx, Math.min(maxPx, dy)));
    },
    [active, maxPx, rawX, rawY, strength]
  );

  const reset = useCallback(() => {
    rawX.set(0);
    rawY.set(0);
  }, [rawX, rawY]);

  return {
    active,
    x,
    y,
    style: active ? { x, y } : undefined,
    handlers: active
      ? {
          onPointerMove,
          onPointerLeave: reset,
          onPointerCancel: reset,
        }
      : {},
  };
}
