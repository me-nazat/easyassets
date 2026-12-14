"use client";

import { motion, useScroll } from "framer-motion";
import { useMotionSafe } from "@/lib/motion";

export function ScrollProgress() {
  const { enabled } = useMotionSafe();
  const { scrollYProgress } = useScroll();

  if (!enabled) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX: scrollYProgress, transformOrigin: "left center" }}
      className="fixed inset-x-0 top-0 z-50 h-[2.5px] bg-gradient-to-r from-[var(--ea-primary-text)] via-[var(--ea-gold)] to-[var(--ea-gold-bright)] pointer-events-none"
    />
  );
}
