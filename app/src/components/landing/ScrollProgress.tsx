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
      className="fixed inset-x-0 top-0 z-50 h-[3px] bg-gradient-to-r from-primary via-gradient-mid to-accent-emerald pointer-events-none"
    />
  );
}
