"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useCursorTilt } from "@/components/ui/motion-primitives";

export function FeatureCard3D({
  children,
  delay = 0,
  elevated = false,
  className,
}: {
  children: ReactNode;
  delay?: number;
  elevated?: boolean;
  className?: string;
}) {
  const { enabled } = useMotionSafe();
  const tilt = useCursorTilt({ maxDeg: 6, disabled: !enabled });

  return (
    <motion.div
      initial={enabled ? { opacity: 0, y: 16 } : false}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={MOTION.viewport.standard}
      transition={
        enabled
          ? {
            ...SPRINGS.smooth,
            delay,
          }
          : INSTANT_TRANSITION
      }
      whileHover={
        enabled
          ? {
            y: -2,
            transition: SPRINGS.snappy,
          }
          : undefined
      }
      whileTap={enabled ? { scale: 0.99, transition: SPRINGS.snappy } : undefined}
      {...tilt.handlers}
      style={tilt.tiltStyle}
      className={cn(
        elevated ? "ea-surface-hero" : "ea-surface ea-interactive",
        "ea-liquid-sheen relative rounded-[var(--ea-radius-lg)] p-6 sm:p-7 hover:border-[var(--ea-border-interactive)] hover:shadow-[var(--ea-elev-3)] transition-colors duration-[var(--duration-hover)]",
        className
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-8 top-0 h-[1.5px] rounded-full bg-gradient-to-r from-transparent via-[var(--ea-gold)]/60 to-transparent"
      />
      {enabled ? (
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
