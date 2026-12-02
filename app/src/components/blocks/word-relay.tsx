"use client";

import { motion } from "framer-motion";
import en from "@/locales/en.json";
import { INSTANT_TRANSITION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { useInViewOnce } from "@/components/motion/useInViewOnce";
import { cn } from "@/lib/utils";

export interface WordRelayBlockProps {
  prefix?: string;
  accent?: string;
  words?: ReadonlyArray<string>;
  headingClassName?: string;
  className?: string;
}

const DEFAULT_WORDS = ["salary", "bKash", "rent", "grocery", "savings"];

export function WordRelayBlock({
  prefix = en.blocks.wordRelayPrefix,
  accent = en.blocks.wordRelayAccent,
  words = DEFAULT_WORDS,
  headingClassName,
  className,
}: WordRelayBlockProps) {
  const { enabled } = useMotionSafe();
  const { ref, inView } = useInViewOnce();

  return (
    <div ref={ref} className={cn("space-y-3", className)}>
      <h2
        className={cn(
          "font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ea-ink)]",
          headingClassName
        )}
      >
        {prefix}{" "}
        <span className="text-[var(--ea-primary-text)]">{accent}</span>
      </h2>
      <div className="flex flex-wrap items-center gap-2">
        {words.map((word, idx) => (
          <motion.span
            key={`${word}-${idx}`}
            initial={enabled ? { opacity: 0, y: 8 } : false}
            animate={
              !enabled
                ? undefined
                : inView
                  ? { opacity: 1, y: 0 }
                  : { opacity: 0, y: 8 }
            }
            transition={
              enabled
                ? { ...SPRINGS.snappy, delay: Math.min(idx * 0.045, 0.24) }
                : INSTANT_TRANSITION
            }
            className="inline-flex items-center rounded-[var(--radius-pill)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] px-3 py-1 text-xs font-semibold text-[var(--ea-ink-secondary)]"
          >
            {word}
          </motion.span>
        ))}
      </div>
    </div>
  );
}
