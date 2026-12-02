"use client";

import type { ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import {
  INSTANT_TRANSITION,
  MOTION,
  SPRINGS,
  tabBlurSlideVariants,
  useMotionSafe,
} from "@/lib/motion";

export type MotionListVariant = "fadeUp" | "fadeIn" | "scaleIn" | "slideLeft";

export interface MotionListProps<T = unknown> {
  /** Render explicit items with capped stagger, or pass custom children */
  items?: readonly T[];
  renderItem?: (item: T, index: number) => ReactNode;
  getKey?: (item: T, index: number) => string | number;
  children?: ReactNode;
  className?: string;
  /** Seconds between adjacent visible rows; defaults to 0.04s */
  stagger?: number;
  /** Cap index multiplier so long lists settle fast (defaults to 14 rows) */
  maxStaggerItems?: number;
  /** Base delay before first item enters */
  baseDelay?: number;
  variant?: MotionListVariant;
  /** Enable GPU transform layout transitions when items filter or reorder */
  layout?: boolean | "position";
  role?: string;
  "aria-label"?: string;
}

export interface MotionListItemProps {
  index?: number;
  stagger?: number;
  maxStaggerItems?: number;
  baseDelay?: number;
  variant?: MotionListVariant;
  layout?: boolean | "position";
  exitStyle?: "collapse" | "anticipation";
  className?: string;
  children: ReactNode;
}

function getHiddenOffset(variant: MotionListVariant) {
  switch (variant) {
    case "fadeIn":
      return { opacity: 0 };
    case "scaleIn":
      return { opacity: 0, scale: 0.96 };
    case "slideLeft":
      return { opacity: 0, x: -12 };
    case "fadeUp":
    default:
      return { opacity: 0, y: 12 };
  }
}

const VISIBLE_TARGET = { opacity: 1, x: 0, y: 0, scale: 1 };

export function MotionListItem({
  index = 0,
  stagger = MOTION.stagger.fast,
  maxStaggerItems = MOTION.stagger.maxRowStagger,
  baseDelay = MOTION.stagger.delayChildren,
  variant = "fadeUp",
  layout = false,
  exitStyle = "collapse",
  className,
  children,
}: MotionListItemProps) {
  const { enabled } = useMotionSafe();
  const cappedIndex = Math.min(Math.max(index, 0), maxStaggerItems);
  const delay = baseDelay + cappedIndex * stagger;

  return (
    <motion.div
      layout={enabled && layout ? layout : false}
      initial={enabled ? getHiddenOffset(variant) : false}
      animate={VISIBLE_TARGET}
      exit={
        enabled
          ? exitStyle === "anticipation"
            ? {
                opacity: 0,
                x: [0, 5, -22],
                scale: [1, 1.01, 0.96],
                transition: {
                  duration: 0.24,
                  times: [0, 0.26, 1],
                  ease: MOTION.easings.smoothOut,
                },
              }
            : {
                opacity: 0,
                scaleY: 0.9,
                transition: {
                  duration: MOTION.durations.collapse,
                  ease: MOTION.easings.emphasized,
                },
              }
          : { opacity: 0, transition: INSTANT_TRANSITION }
      }
      transition={
        enabled
          ? { ...SPRINGS.smooth, delay }
          : INSTANT_TRANSITION
      }
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Capped-stagger GPU list/grid entrance container used across accounts,
 * budgets, debts, goals, notifications, reports, and tables.
 */
export function MotionList<T = unknown>({
  items,
  renderItem,
  getKey,
  children,
  className,
  stagger = MOTION.stagger.fast,
  maxStaggerItems = MOTION.stagger.maxRowStagger,
  baseDelay = MOTION.stagger.delayChildren,
  variant = "fadeUp",
  layout = false,
  role,
  "aria-label": ariaLabel,
}: MotionListProps<T>) {
  if (items && renderItem) {
    return (
      <div className={className} role={role} aria-label={ariaLabel}>
        {items.map((item, idx) => (
          <MotionListItem
            key={getKey ? getKey(item, idx) : idx}
            index={idx}
            stagger={stagger}
            maxStaggerItems={maxStaggerItems}
            baseDelay={baseDelay}
            variant={variant}
            layout={layout}
          >
            {renderItem(item, idx)}
          </MotionListItem>
        ))}
      </div>
    );
  }

  return (
    <div className={className} role={role} aria-label={ariaLabel}>
      {children}
    </div>
  );
}

/**
 * Shared directional morph panel (CSS-grid overlap + 240ms GPU slide ±8px, zero reflow).
 * Scopes `LayoutGroup inherit={false}` so tab switches never invalidate sibling projections.
 */
export function MotionTabPanel({
  panelKey,
  direction = 1,
  className,
  children,
}: {
  panelKey: string | number;
  direction?: 1 | -1 | number;
  className?: string;
  children?: ReactNode;
}) {
  const { enabled } = useMotionSafe();

  return (
    <div className={cn("relative", className)}>
      <AnimatePresence mode="popLayout" custom={direction} initial={false}>
        <motion.div
          key={panelKey}
          custom={direction}
          variants={
            enabled
              ? tabBlurSlideVariants
              : {
                enter: { opacity: 0 },
                center: {
                  opacity: 1,
                  transition: { duration: MOTION.durations.feedback, ease: MOTION.easings.standard },
                },
                exit: { opacity: 0, transition: INSTANT_TRANSITION },
              }
          }
          initial="enter"
          animate="center"
          exit="exit"
          className="min-w-0 will-change-[transform,opacity,filter]"
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
