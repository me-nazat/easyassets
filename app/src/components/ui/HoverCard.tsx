"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { popoverOriginVariants, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

export function HoverCard({
  trigger,
  content,
  align = "left",
  className,
}: {
  trigger: ReactNode;
  content: ReactNode;
  align?: "left" | "right";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const { enabled, variants } = useMotionSafe();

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
      className={cn("relative inline-block", className)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
    >
      <div>{trigger}</div>
      <AnimatePresence mode="popLayout">
        {open ? (
          <motion.div
            role="dialog"
            variants={variants(popoverOriginVariants)}
            initial={enabled ? "hidden" : false}
            animate={enabled ? "visible" : { opacity: 1, scale: 1 }}
            exit={enabled ? "exit" : undefined}
            style={{ transformOrigin: align === "right" ? "top right" : "top left" }}
            className={cn(
              "absolute z-40 mt-2 w-72 rounded-[var(--ea-radius-lg)] ea-surface-elevated p-4 text-xs shadow-[var(--ea-elev-3)]",
              align === "right" ? "right-0" : "left-0"
            )}
          >
            {content}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
