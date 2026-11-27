"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface TooltipProps {
  content: ReactNode;
  children: ReactNode;
  side?: "top" | "bottom";
  className?: string;
}

export function Tooltip({ content, children, side = "top", className }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const { enabled } = useMotionSafe();

  return (
    <span
      className={cn("relative inline-flex items-center", className)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}
      <AnimatePresence>
        {open ? (
          <motion.span
            role="tooltip"
            initial={
              enabled
                ? { opacity: 0, scale: 0.94, y: side === "top" ? 4 : -4 }
                : false
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              enabled
                ? { opacity: 0, scale: 0.94, y: side === "top" ? 3 : -3 }
                : { opacity: 0, transition: INSTANT_TRANSITION }
            }
            transition={
              enabled
                ? { ...SPRINGS.snappy, opacity: { duration: MOTION.durations.feedback } }
                : INSTANT_TRANSITION
            }
            style={{ transformOrigin: side === "top" ? "bottom center" : "top center" }}
            className={cn(
              "pointer-events-none absolute left-1/2 z-40 -translate-x-1/2 whitespace-nowrap rounded-[var(--ea-radius-sm)] px-2.5 py-1.5 text-[11px] font-medium",
              "ea-surface-elevated text-[var(--ea-ink)]",
              side === "top" ? "bottom-full mb-2" : "top-full mt-2"
            )}
          >
            {content}
          </motion.span>
        ) : null}
      </AnimatePresence>
    </span>
  );
}
