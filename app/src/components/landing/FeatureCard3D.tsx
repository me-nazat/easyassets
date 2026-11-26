"use client";

import type { MouseEvent, ReactNode } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { MOTION, resolveMotionVariant, riseIn } from "@/lib/motion";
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
  const reduced = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);

  const sx = useSpring(mx, MOTION.springs.gentle);
  const sy = useSpring(my, MOTION.springs.gentle);
  const rotateX = useTransform(sy, [-0.5, 0.5], ["4deg", "-4deg"]);
  const rotateY = useTransform(sx, [-0.5, 0.5], ["-4deg", "4deg"]);

  function handleMove(e: MouseEvent<HTMLDivElement>) {
    if (reduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - rect.left) / rect.width - 0.5);
    my.set((e.clientY - rect.top) / rect.height - 0.5);
  }

  function handleLeave() {
    mx.set(0);
    my.set(0);
  }

  const entryVariant = resolveMotionVariant(riseIn, reduced, "opacity");

  return (
    <motion.div
      variants={entryVariant}
      initial="hidden"
      whileInView="visible"
      viewport={MOTION.viewport.standard}
      transition={{
        duration: MOTION.durations.standard,
        delay: reduced ? 0 : delay,
        ease: MOTION.easings.emphasized,
      }}
      whileHover={reduced ? undefined : { y: -2 }}
      style={reduced ? undefined : { rotateX, rotateY, transformPerspective: 960 }}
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
