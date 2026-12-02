"use client";

/**
 * Principle 17 — Solid drawing
 * Rule: "Give flat UI some depth. The cover tilts toward your cursor."
 * Degrades cleanly to a flat panel under reduced motion and `pointer: coarse`.
 */

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useCursorTilt } from "@/components/ui/motion-primitives";
import { usePrincipledMotion } from "./usePrincipledMotion";

export interface SolidSurfaceProps {
  principle?: "solid-drawing";
  maxDeg?: number;
  elevated?: boolean;
  className?: string;
  children: ReactNode;
}

export function SolidSurface({
  principle: principleKey = "solid-drawing",
  maxDeg = 3.5,
  elevated = false,
  className,
  children,
}: SolidSurfaceProps) {
  const { active } = usePrincipledMotion(principleKey);
  const clampedDeg = Math.min(4, Math.max(0, maxDeg));
  const tilt = useCursorTilt({ maxDeg: clampedDeg, disabled: !active });

  return (
    <motion.div
      data-principle={principleKey}
      {...tilt.handlers}
      style={active ? tilt.tiltStyle : undefined}
      className={cn(
        elevated ? "ea-surface-elevated" : "ea-surface",
        "relative rounded-[var(--ea-radius-lg)] transition-shadow duration-[var(--duration-hover)]",
        tilt.hovered && active && "shadow-[var(--ea-elev-3)]",
        className
      )}
    >
      {active ? (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit]"
          style={{ background: tilt.glareBackground }}
        />
      ) : null}
      {children}
    </motion.div>
  );
}
