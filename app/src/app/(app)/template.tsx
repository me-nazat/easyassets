"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { pageTransitionVariants, useMotionSafe } from "@/lib/motion";
import { recordVisitFrequency } from "@/lib/visit-frequency";

export default function AppTemplate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const routeKey = `route:${pathname}`;
  const { enabled, skipEntrance, variants } = useMotionSafe({
    frequencyKey: routeKey,
    threshold: 12,
  });

  useEffect(() => {
    recordVisitFrequency(routeKey);
  }, [routeKey]);

  const animateEntrance = enabled && !skipEntrance;

  return (
    <motion.div
      key={pathname}
      variants={variants(pageTransitionVariants)}
      initial={animateEntrance ? "initial" : false}
      animate={animateEntrance ? "animate" : { opacity: 1, y: 0 }}
    >
      {children}
    </motion.div>
  );
}
