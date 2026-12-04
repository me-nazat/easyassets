"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { useMotionSafe } from "@/lib/motion";
import { useInViewOnce } from "@/components/motion/useInViewOnce";
import { cn } from "@/lib/utils";

export function Marquee({
  items,
  speedSeconds = 24,
  className,
}: {
  items: ReadonlyArray<ReactNode>;
  speedSeconds?: number;
  className?: string;
}) {
  const { enabled } = useMotionSafe();
  const { ref, inView } = useInViewOnce();

  if (!enabled) {
    return (
      <div className={cn("flex flex-wrap items-center gap-3", className)}>
        {items.map((item, idx) => (
          <div key={idx} className="shrink-0">
            {item}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div ref={ref} className={cn("relative overflow-hidden select-none", className)}>
      <motion.div
        animate={inView ? { x: ["0%", "-50%"] } : undefined}
        transition={{ duration: speedSeconds, ease: [0.25, 0.25, 0.75, 0.75], repeat: Infinity }}
        className={cn("flex w-max items-center gap-3", inView && "will-change-transform")}
      >
        {[...items, ...items].map((item, idx) => (
          <div
            key={idx}
            aria-hidden={idx >= items.length ? true : undefined}
            className="shrink-0"
          >
            {item}
          </div>
        ))}
      </motion.div>
    </div>
  );
}
