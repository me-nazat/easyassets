"use client";

import type { MouseEvent, ReactNode } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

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
  const mx = useMotionValue(0);
  const my = useMotionValue(0);

  const sx = useSpring(mx, MOTION.springs.gentle);
  const sy = useSpring(my, MOTION.springs.gentle);
  const rotateX = useTransform(sy, [-0.5, 0.5], ["4deg", "-4deg"]);
  const rotateY = useTransform(sx, [-0.5, 0.5], ["-4deg", "4deg"]);

  function handleMove(e: MouseEvent<HTMLDivElement>) {
    if (!enabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - rect.left) / rect.width - 0.5);
    my.set((e.clientY - rect.top) / rect.height - 0.5);
  }

  function handleLeave() {
    mx.set(0);
    my.set(0);
  }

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
      whileHover={enabled ? { y: -2, transition: SPRINGS.snappy } : undefined}
      style={enabled ? { rotateX, rotateY, transformPerspective: 960 } : undefined}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={cn(
        elevated ? "ea-surface-elevated" : "ea-surface",
        "rounded-[var(--ea-radius-lg)] p-6 sm:p-7 transition-[border-color,box-shadow] duration-200 hover:border-[var(--ea-border-interactive)] hover:shadow-[var(--ea-elev-3)]",
        className
      )}
    >
      {children}
    </motion.div>
  );
}
