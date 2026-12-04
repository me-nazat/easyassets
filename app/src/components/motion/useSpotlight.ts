"use client";

import { useCallback, useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";
import { useMotionSafe } from "@/lib/motion";
import { useCoarsePointer } from "./useCoarsePointer";

/**
 * Pointer-tracked CSS variable spotlight (`--mx`, `--my`) batched via `requestAnimationFrame`
 * so rapid pointer movement never triggers synchronous layout/style thrashing or React re-renders.
 * Automatically disabled under reduced/off motion and coarse pointers.
 */
export function useSpotlight(options?: { disabled?: boolean }) {
  const { enabled } = useMotionSafe();
  const coarse = useCoarsePointer();
  const active = enabled && !options?.disabled && !coarse;

  const rafIdRef = useRef<number | null>(null);
  const pendingCoordsRef = useRef<{ el: HTMLElement; clientX: number; clientY: number } | null>(null);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null && typeof window !== "undefined") {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      pendingCoordsRef.current = null;
    };
  }, []);

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (!active || e.pointerType === "touch") return;
      pendingCoordsRef.current = {
        el: e.currentTarget,
        clientX: e.clientX,
        clientY: e.clientY,
      };
      if (rafIdRef.current !== null || typeof window === "undefined") return;
      rafIdRef.current = window.requestAnimationFrame(() => {
        rafIdRef.current = null;
        const pending = pendingCoordsRef.current;
        if (!pending) return;
        const rect = pending.el.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        pending.el.style.setProperty("--mx", `${Math.round(pending.clientX - rect.left)}px`);
        pending.el.style.setProperty("--my", `${Math.round(pending.clientY - rect.top)}px`);
        pending.el.setAttribute("data-spotlight-active", "true");
      });
    },
    [active]
  );

  const onPointerLeave = useCallback((e: ReactPointerEvent<HTMLElement>) => {
    if (rafIdRef.current !== null && typeof window !== "undefined") {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    pendingCoordsRef.current = null;
    e.currentTarget.removeAttribute("data-spotlight-active");
  }, []);

  return {
    active,
    handlers: active ? { onPointerMove, onPointerLeave } : {},
  };
}
