"use client";

/**
 * Principle 2 — Origin awareness
 * Rule: "Stuff should grow out of whatever you tapped, not pop in from nowhere."
 */

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { INSTANT_TRANSITION, SPRINGS } from "@/lib/motion";
import { computePanelTransformOrigin, getRecentInteractionOrigin } from "@/lib/origin-tracker";
import { cn } from "@/lib/utils";
import { usePrincipledMotion } from "./usePrincipledMotion";

export interface OriginRevealProps {
  open: boolean;
  principle?: "origin-awareness";
  frequencyActionId?: string;
  triggerRect?: DOMRect | null;
  fallbackOrigin?: string;
  className?: string;
  children: ReactNode;
}

export function OriginReveal({
  open,
  principle: principleKey = "origin-awareness",
  frequencyActionId,
  triggerRect,
  fallbackOrigin = "top right",
  className,
  children,
}: OriginRevealProps) {
  const { active } = usePrincipledMotion(principleKey, frequencyActionId);
  const panelRef = useRef<HTMLDivElement>(null);
  const [origin, setOrigin] = useState(fallbackOrigin);

  useLayoutEffect(() => {
    if (!open || !panelRef.current) return;
    const panelRect = panelRef.current.getBoundingClientRect();
    if (triggerRect) {
      const originPoint = {
        x: triggerRect.left + triggerRect.width / 2,
        y: triggerRect.top + triggerRect.height / 2,
        width: triggerRect.width,
        height: triggerRect.height,
        timestamp: Date.now(),
      };
      setOrigin(computePanelTransformOrigin(panelRect, originPoint, fallbackOrigin));
      return;
    }
    const recent = getRecentInteractionOrigin(700);
    setOrigin(computePanelTransformOrigin(panelRect, recent, fallbackOrigin));
  }, [open, triggerRect, fallbackOrigin]);

  return (
    <AnimatePresence mode="popLayout">
      {open ? (
        <motion.div
          ref={panelRef}
          data-principle={principleKey}
          initial={active ? { opacity: 0, scale: 0.88 } : false}
          animate={{ opacity: 1, scale: 1 }}
          exit={active ? { opacity: 0, scale: 0.9 } : undefined}
          transition={active ? SPRINGS.snappy : INSTANT_TRANSITION}
          style={{ transformOrigin: origin }}
          className={cn(className)}
        >
          {children}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
