"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CHART_DURATIONS, resolveRechartsAnimation } from "@/lib/chart-motion";
import { MOTION } from "@/lib/motion";

/**
 * Coordinates first-paint SVG `pathLength` draw-in (0 -> 1 over 900ms emphasized) for Recharts
 * area/line charts once the chart scrolls into view (`once: true`), letting CSS `.ea-chart-drawing`
 * fade area fills 400ms after the stroke lands. After entrance settles, subsequent range/slider
 * updates morph smoothly via `resolveRechartsAnimation` (`320ms`) instead of re-drawing.
 */
export function useRechartsPathDraw(
  enabled: boolean,
  options?: { morphDurationMs?: number; immediate?: boolean }
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const startedRef = useRef(false);
  const [entered, setEntered] = useState(false);
  const [drawDone, setDrawDone] = useState(false);

  const markEntered = useCallback(() => {
    setEntered(true);
  }, []);

  useEffect(() => {
    if (!enabled) {
      startedRef.current = false;
      return;
    }
    if (!entered || drawDone || startedRef.current) return;
    const container = containerRef.current;
    if (!container) return;

    const animateCurves = () => {
      const curves = container.querySelectorAll<SVGPathElement>(
        ".recharts-area-curve, .recharts-line-curve"
      );
      if (curves.length === 0) return false;
      curves.forEach((path) => {
        if (path.dataset.eaDrawn === "1") return;
        path.dataset.eaDrawn = "1";
        if (path.getAttribute("stroke-dasharray")) return;
        path.setAttribute("pathLength", "1");
        path.style.strokeDasharray = "1";
        path.style.strokeDashoffset = "1";
        const anim = path.animate(
          [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
          {
            duration: CHART_DURATIONS.areaDrawMs,
            easing: "cubic-bezier(0.2, 0, 0, 1)",
            fill: "forwards",
          }
        );
        anim.onfinish = () => {
          path.removeAttribute("pathLength");
          path.style.strokeDasharray = "";
          path.style.strokeDashoffset = "";
          anim.cancel();
        };
      });
      return true;
    };

    const foundNow = animateCurves();
    let observer: MutationObserver | null = null;
    if (!foundNow && typeof MutationObserver !== "undefined") {
      observer = new MutationObserver(() => {
        if (animateCurves()) {
          observer?.disconnect();
        }
      });
      observer.observe(container, { childList: true, subtree: true });
    }

    startedRef.current = true;
    const timer = window.setTimeout(() => {
      observer?.disconnect();
      setDrawDone(true);
    }, MOTION.durationsMs.draw + MOTION.durationsMs.counterReroll + 40);

    return () => {
      observer?.disconnect();
      window.clearTimeout(timer);
    };
  }, [enabled, entered, drawDone]);

  const isDrawing = enabled && entered && !drawDone;
  const shouldMorph = enabled && drawDone && !options?.immediate;
  const areaAnimProps = resolveRechartsAnimation(
    shouldMorph,
    options?.morphDurationMs ?? MOTION.durationsMs.chartMorph
  );

  return {
    containerRef,
    markEntered,
    entered,
    drawDone,
    isDrawing,
    areaAnimProps,
  };
}
