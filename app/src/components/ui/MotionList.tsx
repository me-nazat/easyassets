"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { SPRINGS, useMotionSafe } from "@/lib/motion";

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
  stagger = 0.04,
  maxStaggerItems = 14,
  baseDelay = 0.02,
  variant = "fadeUp",
  layout = false,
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
      transition={
        enabled
          ? { ...SPRINGS.smooth, delay }
          : { duration: 0 }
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
  stagger = 0.04,
  maxStaggerItems = 14,
  baseDelay = 0.02,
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
