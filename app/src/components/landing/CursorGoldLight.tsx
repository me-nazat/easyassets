"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useMotionSafe } from "@/lib/motion";

const POINTER_QUERY = "(pointer: fine)";

function subscribePointerFine(callback: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const query = window.matchMedia(POINTER_QUERY);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function getPointerFine() {
  return typeof window !== "undefined" && window.matchMedia
    ? window.matchMedia(POINTER_QUERY).matches
    : false;
}

function getPointerFineServer() {
  return false;
}

/**
 * A single pseudo-element light that trails the pointer with rAF smoothing.
 * Transform-only, pointer-fine only, and completely absent under reduced motion.
 */
export function CursorGoldLight() {
  const lightRef = useRef<HTMLDivElement>(null);
  const { enabled } = useMotionSafe();
  const finePointer = useSyncExternalStore(
    subscribePointerFine,
    getPointerFine,
    getPointerFineServer
  );

  useEffect(() => {
    if (!enabled || !finePointer) return;
    const node = lightRef.current;
    if (!node) return;

    let frame = 0;
    let x = window.innerWidth * 0.5;
    let y = window.innerHeight * 0.26;
    let targetX = x;
    let targetY = y;

    const tick = () => {
      frame = 0;
      x += (targetX - x) * 0.12;
      y += (targetY - y) * 0.12;
      node.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (Math.abs(targetX - x) > 0.25 || Math.abs(targetY - y) > 0.25) {
        frame = window.requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      targetX = event.clientX;
      targetY = event.clientY;
      if (!frame) frame = window.requestAnimationFrame(tick);
    };

    node.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [enabled, finePointer]);

  if (!enabled || !finePointer) return null;

  return (
    <div
      ref={lightRef}
      aria-hidden="true"
      data-ambient="cursor-gold-light"
      className="pointer-events-none fixed left-0 top-0 z-[2] -ml-[230px] -mt-[230px] h-[460px] w-[460px] rounded-full opacity-80 will-change-transform"
      style={{
        background:
          "radial-gradient(circle, rgba(232,211,160,0.16) 0%, rgba(194,155,75,0.07) 38%, transparent 70%)",
      }}
    />
  );
}
