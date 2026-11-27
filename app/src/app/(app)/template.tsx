"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { pageTransitionVariants, useMotionSafe } from "@/lib/motion";

export default function AppTemplate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { enabled, variants } = useMotionSafe();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        variants={variants(pageTransitionVariants)}
        initial={enabled ? "initial" : false}
        animate={enabled ? "animate" : { opacity: 1, y: 0 }}
        exit={enabled ? "exit" : undefined}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
