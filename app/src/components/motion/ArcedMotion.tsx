"use client";

/**
 * Principle 12 — Arcs
 * Rule: "Real things move in curves, not straight lines."
 * Implemented via quadratic Bézier curve projection (`useMotionValue` + `useTransform`).
 */

import { useEffect, type ReactNode } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { MOTION } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { usePrincipledMotion } from "./usePrincipledMotion";

export interface ArcedMotionProps {
  principle?: "arcs";
  active?: boolean;
  from?: { x: number; y: number };
  to?: { x: number; y: number };
  arcHeight?: number;
  className?: string;
  children: ReactNode;
}

export function ArcedMotion({
  principle: principleKey = "arcs",
  active: isTriggered = true,
  from = { x: 0, y: 0 },
  to = { x: 140, y: -36 },
  arcHeight = 44,
  className,
  children,
}: ArcedMotionProps) {
  const { active } = usePrincipledMotion(principleKey);
  const t = useMotionValue(isTriggered ? 1 : 0);

  const ctrlX = (from.x + to.x) / 2;
  const ctrlY = Math.min(from.y, to.y) - arcHeight;

  const x = useTransform(t, (v) => {
    const inv = 1 - v;
    return inv * inv * from.x + 2 * inv * v * ctrlX + v * v * to.x;
  });

  const y = useTransform(t, (v) => {
    const inv = 1 - v;
    return inv * inv * from.y + 2 * inv * v * ctrlY + v * v * to.y;
  });

  useEffect(() => {
    if (!active) {
      t.jump(isTriggered ? 1 : 0);
      return;
    }
    const ctrl = animate(t, isTriggered ? 1 : 0, {
      duration: 0.28,
      ease: MOTION.easings.smoothOut,
    });
    return () => ctrl.stop();
  }, [isTriggered, active, t]);

  return (
    <motion.div
      data-principle={principleKey}
      style={{ x, y }}
      className={cn("inline-flex", className)}
    >
      {children}
    </motion.div>
  );
}
