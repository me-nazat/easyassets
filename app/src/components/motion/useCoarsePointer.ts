"use client";

import { useEffect, useState } from "react";
import { useMotionLabOverrides } from "./MotionLabContext";

/**
 * SSR-safe coarse pointer detector (`(pointer: coarse)`), used to disable
 * desktop hover-only tilt/sheen affordances on touch screens (M4 & Principle 17).
 */
export function useCoarsePointer(): boolean {
  const lab = useMotionLabOverrides();
  const [coarse, setCoarse] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(pointer: coarse)");
    const sync = () => setCoarse(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  return Boolean(lab?.forceCoarsePointer) || coarse;
}
