"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

export function HoverCard({
  trigger,
  content,
  align = "left",
  disabled = false,
  loading = false,
  className,
}: {
  trigger: ReactNode;
  content: ReactNode;
  align?: "left" | "right";
  disabled?: boolean;
  loading?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const { enabled } = useMotionSafe();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div
      className={cn("relative inline-block", disabled && "opacity-55 pointer-events-none", className)}
      onMouseEnter={() => {
        if (!disabled) setOpen(true);
      }}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => {
        if (!disabled) setOpen(true);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
    >
      <div>{trigger}</div>
      <AnimatePresence mode="popLayout">
        {open && !disabled ? (
          <motion.div
            role="dialog"
            aria-busy={loading || undefined}
            initial={
              enabled
                ? { opacity: 0, scale: 0.93, filter: "blur(6px)" }
                : false
            }
            animate={
              enabled
                ? { opacity: 1, scale: 1, filter: "blur(0px)" }
                : { opacity: 1, scale: 1 }
            }
            exit={
              enabled
                ? {
                    opacity: 0,
                    scale: 0.95,
                    filter: "blur(4px)",
                    transition: { duration: MOTION.durations.exitSmall, ease: MOTION.easings.standard },
                  }
                : { opacity: 0, transition: INSTANT_TRANSITION }
            }
            transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
            style={{ transformOrigin: align === "right" ? "top right" : "top left" }}
            className={cn(
              "ea-glass ea-foil-border absolute z-40 mt-2 w-72 rounded-[var(--ea-radius-lg)] p-4 text-xs shadow-[var(--ea-elev-3)] will-change-[transform,opacity,filter]",
              align === "right" ? "right-0" : "left-0"
            )}
          >
            {loading ? (
              <div className="space-y-2.5">
                <div className="ea-skeleton h-3.5 w-32 rounded-[var(--ea-radius-sm)]" />
                <div className="ea-skeleton h-3 w-full rounded-[var(--ea-radius-sm)]" />
                <div className="ea-skeleton h-3 w-4/5 rounded-[var(--ea-radius-sm)]" />
              </div>
            ) : (
              content
            )}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
