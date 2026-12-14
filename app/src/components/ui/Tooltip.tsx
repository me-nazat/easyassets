"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface TooltipProps {
  content: ReactNode;
  children: ReactNode;
  side?: "top" | "bottom";
  disabled?: boolean;
  loading?: boolean;
  className?: string;
}

export function Tooltip({
  content,
  children,
  side = "top",
  disabled = false,
  loading = false,
  className,
}: TooltipProps) {
  const [open, setOpen] = useState(false);
  const { enabled } = useMotionSafe();

  return (
    <span
      className={cn("relative inline-flex items-center", className)}
      onMouseEnter={() => {
        if (!disabled) setOpen(true);
      }}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => {
        if (!disabled) setOpen(true);
      }}
      onBlur={() => setOpen(false)}
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      {children}
      <AnimatePresence>
        {open && !disabled ? (
          <motion.span
            role="tooltip"
            aria-busy={loading || undefined}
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
              "pointer-events-none absolute left-1/2 z-40 -translate-x-1/2 w-max max-w-[16rem] whitespace-normal text-center rounded-[var(--ea-radius-sm)] px-2.5 py-1.5 text-[11px] font-medium",
              "ea-surface-elevated text-[var(--ea-ink)]",
              side === "top" ? "bottom-full mb-2" : "top-full mt-2"
            )}
          >
            {loading ? (
              <span className="inline-block h-3 w-16 ea-skeleton rounded-[var(--ea-radius-sm)] align-middle" />
            ) : (
              content
            )}
          </motion.span>
        ) : null}
      </AnimatePresence>
    </span>
  );
}
