"use client";

import { motion } from "framer-motion";
import en from "@/locales/en.json";
import { INSTANT_TRANSITION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { useInViewOnce } from "@/components/motion/useInViewOnce";
import { cn } from "@/lib/utils";

export interface ReverbBlockProps {
  headline?: string;
  caption?: string;
  layers?: number;
  className?: string;
}

export function ReverbBlock({
  headline = en.blocks.reverbLabel,
  caption = "City Bank + bKash + Nagad balances stay aligned within a single session.",
  layers = 3,
  className,
}: ReverbBlockProps) {
  const { enabled } = useMotionSafe();
  const { ref, inView } = useInViewOnce();
  const count = Math.min(Math.max(layers, 1), 4);

  return (
    <div
      ref={ref}
      className={cn(
        "ea-surface rounded-[var(--ea-radius-lg)] p-6 space-y-2 overflow-hidden",
        className
      )}
    >
      <div className="space-y-1">
        {Array.from({ length: count }).map((_, idx) => {
          const isLead = idx === 0;
          return (
            <motion.p
              key={idx}
              aria-hidden={isLead ? undefined : true}
              initial={enabled ? { opacity: 0, x: -8 * (idx + 1) } : false}
              animate={
                !enabled
                  ? undefined
                  : inView
                    ? { opacity: isLead ? 1 : Math.max(0.14, 0.52 - idx * 0.16), x: 0 }
                    : undefined
              }
              transition={
                enabled
                  ? { ...SPRINGS.smooth, delay: idx * 0.06 }
                  : INSTANT_TRANSITION
              }
              className={cn(
                "font-heading font-bold tracking-tight leading-none",
                isLead
                  ? "text-2xl sm:text-3xl text-[var(--ea-ink)]"
                  : "text-xl sm:text-2xl text-[var(--ea-primary-text)] select-none"
              )}
            >
              {headline}
            </motion.p>
          );
        })}
      </div>
      {caption ? (
        <p className="pt-2 text-xs text-[var(--ea-ink-muted)] leading-relaxed">{caption}</p>
      ) : null}
    </div>
  );
}
