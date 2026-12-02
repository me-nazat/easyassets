"use client";

import { Fragment } from "react";
import { motion } from "framer-motion";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { useInViewOnce } from "@/components/motion/useInViewOnce";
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
 * Observes the outer unclipped heading wrapper so words inside `overflow-hidden` spans
 * never stall at `opacity: 0` during fast scrolls.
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
  const { ref, hasEntered } = useInViewOnce<HTMLSpanElement>({
    once: true,
    threshold: 0.01,
    rootMargin: "60px 0px",
  });
  const Tag = as;
  const revealed = !enabled || immediate || hasEntered;

  const segments = lines
    ? lines.map((line, lineIndex) => ({ lineIndex, words: line.split(/\s+/) }))
    : [{ lineIndex: 0, words: (text ?? "").split(/\s+/).filter(Boolean) }];

  let wordCounter = 0;

  return (
    <Tag className={cn(className)}>
      <span ref={ref} className="inline">
        {segments.map((seg, sIdx) => (
          <span key={seg.lineIndex} className={lines ? "block" : undefined}>
            {seg.words.map((word, wIdx) => {
              const idx = wordCounter++;
              const stepDelay = delay + Math.min(idx, 12) * 0.028;
              const isLastInLine = wIdx === seg.words.length - 1;
              return (
                <Fragment key={`${sIdx}-${wIdx}-${word}`}>
                  <span className="inline-block overflow-hidden align-bottom">
                    <motion.span
                      className="inline-block will-change-transform"
                      initial={enabled && !immediate ? { y: "105%", opacity: 0 } : false}
                      animate={
                        revealed
                          ? { y: "0%", opacity: 1 }
                          : { y: "105%", opacity: 0 }
                      }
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
      </span>
    </Tag>
  );
}
