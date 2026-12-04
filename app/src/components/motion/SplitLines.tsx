"use client";

import { Fragment } from "react";
import { motion } from "framer-motion";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface SplitLinesProps {
  lines: ReadonlyArray<string>;
  as?: "h1" | "h2" | "h3" | "p" | "div" | "span";
  once?: boolean;
  amount?: number | "some" | "all";
  staggerMs?: number;
  delay?: number;
  immediateCss?: boolean;
  baseIndex?: number;
  className?: string;
  lineClassName?: string;
}

/**
 * Line-by-line masked text reveal.
 * Supports first-paint CSS keyframe mode (`immediateCss`) keyed on `html[data-motion="full"]`
 * with `--i` index steps, or Framer viewport reveal (`once`, `amount`) for lower sections.
 */
export function SplitLines({
  lines,
  as = "div",
  once = true,
  amount = 0.15,
  staggerMs = 70,
  delay = 0,
  immediateCss = false,
  baseIndex = 0,
  className,
  lineClassName,
}: SplitLinesProps) {
  const { enabled } = useMotionSafe();
  const Tag = as;
  const safeStaggerSec = Math.min(0.09, Math.max(0.02, staggerMs / 1000));

  if (immediateCss) {
    return (
      <Tag className={cn(className)}>
        {lines.map((line, idx) => (
          <Fragment key={`${idx}-${line}`}>
            <span className={cn("block overflow-hidden align-bottom", lineClassName)}>
              <span
                className="ea-enter-mask inline-block"
                style={{ ["--i" as string]: baseIndex + idx }}
              >
                {line}
              </span>
            </span>
          </Fragment>
        ))}
      </Tag>
    );
  }

  return (
    <Tag className={cn(className)}>
      {lines.map((line, idx) => {
        const lineDelay = delay + Math.min(idx, 10) * safeStaggerSec;
        return (
          <span key={`${idx}-${line}`} className={cn("block overflow-hidden align-bottom", lineClassName)}>
            <motion.span
              className="inline-block"
              initial={enabled ? { y: "106%", opacity: 0 } : false}
              whileInView={enabled ? { y: "0%", opacity: 1 } : undefined}
              animate={enabled ? undefined : { y: "0%", opacity: 1 }}
              viewport={enabled ? { once, amount } : undefined}
              transition={
                enabled
                  ? {
                      y: { ...SPRINGS.smooth, delay: lineDelay },
                      opacity: {
                        duration: MOTION.durations.sectionReveal,
                        delay: lineDelay,
                        ease: MOTION.easings.smoothOut,
                      },
                    }
                  : INSTANT_TRANSITION
              }
            >
              {line}
            </motion.span>
          </span>
        );
      })}
    </Tag>
  );
}
