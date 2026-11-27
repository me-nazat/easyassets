"use client";

import { Fragment } from "react";
import { motion } from "framer-motion";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface SplitRevealHeadingProps {
  as?: "h1" | "h2" | "h3" | "span";
  text?: string;
  lines?: ReadonlyArray<string>;
  immediate?: boolean;
  delay?: number;
  className?: string;
}

/**
 * Masked word-by-word / line-by-line typographic reveal for landing section headings.
 * Guarantees full visibility statically during SSR and under reduced / off motion modes.
 */
export function SplitRevealHeading({
  as = "h2",
  text,
  lines,
  immediate = false,
  delay = 0,
  className,
}: SplitRevealHeadingProps) {
  const { enabled } = useMotionSafe();
  const Tag = as;

  const segments = lines
    ? lines.map((line, lineIndex) => ({ lineIndex, words: line.split(/\s+/) }))
    : [{ lineIndex: 0, words: (text ?? "").split(/\s+/).filter(Boolean) }];

  let wordCounter = 0;

  return (
    <Tag className={cn(className)}>
      {segments.map((seg, sIdx) => (
        <span key={seg.lineIndex} className={lines ? "block" : undefined}>
          {seg.words.map((word, wIdx) => {
            const idx = wordCounter++;
            const stepDelay = delay + Math.min(idx, 12) * 0.032;
            const isLastInLine = wIdx === seg.words.length - 1;
            return (
              <Fragment key={`${sIdx}-${wIdx}-${word}`}>
                <span className="inline-block overflow-hidden align-bottom">
                  <motion.span
                    className="inline-block will-change-transform"
                    initial={enabled ? { y: "105%", opacity: 0 } : false}
                    {...(immediate
                      ? { animate: { y: "0%", opacity: 1 } }
                      : {
                          whileInView: { y: "0%", opacity: 1 },
                          viewport: MOTION.viewport.standard,
                        })}
                    transition={
                      enabled
                        ? {
                            y: { ...SPRINGS.smooth, delay: stepDelay },
                            opacity: {
                              duration: MOTION.durations.small,
                              delay: stepDelay,
                              ease: MOTION.easings.emphasized,
                            },
                          }
                        : INSTANT_TRANSITION
                    }
                  >
                    {word}
                  </motion.span>
                </span>
                {!isLastInLine ? " " : null}
              </Fragment>
            );
          })}
        </span>
      ))}
    </Tag>
  );
}
