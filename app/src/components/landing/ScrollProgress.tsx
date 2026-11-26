"use client";

import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { MOTION } from "@/lib/motion";

export function ScrollProgress() {
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    ...MOTION.springs.parallax,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={reduced ? { scaleX: 1 } : { scaleX, transformOrigin: "left center" }}
      className="fixed inset-x-0 top-0 z-50 h-[3px] bg-gradient-to-r from-primary via-gradient-mid to-accent-emerald pointer-events-none motion-reduce:hidden"
    />
  );
}
