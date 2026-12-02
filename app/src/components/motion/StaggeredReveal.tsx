"use client";

/**
 * Principle 3 — Staggering
 * Rule: "Bring things in one after another, not all at once."
 * Enforces 48 ms per-item stagger, total sequence capped at 400 ms (M5),
 * and caps staggered children at 12 (remaining children fade together cleanly).
 */

import { Children, type ReactNode } from "react";
import { motion } from "framer-motion";
import { INSTANT_TRANSITION, SPRINGS } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { usePrincipledMotion } from "./usePrincipledMotion";

export interface StaggeredRevealProps {
  principle?: "staggering";
  frequencyActionId?: string;
  staggerMs?: number;
  className?: string;
  itemClassName?: string;
  children: ReactNode;
}

const MAX_STAGGERED_ITEMS = 12;

export function StaggeredReveal({
  principle: principleKey = "staggering",
  frequencyActionId,
  staggerMs = 45,
  className,
  itemClassName,
  children,
}: StaggeredRevealProps) {
  const { active } = usePrincipledMotion(principleKey, frequencyActionId);
  const items = Children.toArray(children);

  // Respect M5: per-item <= 70ms, total sequence <= 400ms across max 12 staggered nodes
  const safePerItemSec = Math.min(0.07, Math.max(0.025, staggerMs / 1000));
  const cappedCount = Math.min(items.length, MAX_STAGGERED_ITEMS);
  const perItemDelaySec =
    cappedCount > 1 ? Math.min(safePerItemSec, 0.36 / cappedCount) : safePerItemSec;

  return (
    <div data-principle={principleKey} className={cn(className)}>
      {items.map((child, idx) => {
        const isCapped = idx >= MAX_STAGGERED_ITEMS;
        const delay = isCapped ? Math.min(0.36, MAX_STAGGERED_ITEMS * perItemDelaySec) : idx * perItemDelaySec;
        return (
          <motion.div
            key={idx}
            initial={active ? { opacity: 0, y: 10 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={
              active
                ? { ...SPRINGS.smooth, delay }
                : INSTANT_TRANSITION
            }
            className={cn(itemClassName)}
          >
            {child}
          </motion.div>
        );
      })}
    </div>
  );
}
