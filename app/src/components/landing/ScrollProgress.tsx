"use client";

import { motion, useScroll, useSpring } from "framer-motion";
import { MOTION, useHydrated, useMotionSafe } from "@/lib/motion";

export function ScrollProgress() {
  const { enabled } = useMotionSafe();
  const mounted = useHydrated();

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    ...MOTION.springs.parallax,
    restDelta: 0.001,
  });

  if (!mounted || !enabled) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: "left center" }}
      className="fixed inset-x-0 top-0 z-50 h-[2.5px] bg-gradient-to-r from-[var(--color-primary)] via-[var(--ea-gold-bright)] to-[var(--color-accent-emerald)] pointer-events-none"
    />
  );
}
