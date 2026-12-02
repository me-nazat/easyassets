"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface PageHeaderProps {
  eyebrow?: string;
  title: ReactNode;
  badge?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

/**
 * Standardized header pattern across every authenticated workspace route:
 * 24px title + muted single-line subtitle + right-aligned action cluster
 * anchored on an animated gilded hairline bottom divider with 24px bottom padding.
 */
export function PageHeader({
  eyebrow,
  title,
  badge,
  subtitle,
  actions,
  className,
}: PageHeaderProps) {
  const { enabled } = useMotionSafe();

  return (
    <header
      data-page-header="true"
      className={cn(
        "relative flex flex-col gap-[var(--space-4)] pb-[var(--space-6)] lg:flex-row lg:items-end lg:justify-between",
        className
      )}
    >
      <div className="min-w-0 flex-1 space-y-1.5">
        {eyebrow ? (
          <motion.p
            initial={enabled ? { opacity: 0, x: -8 } : false}
            animate={{ opacity: 1, x: 0 }}
            transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
            className="ea-eyebrow inline-flex items-center gap-2 text-[var(--ea-primary-text)]"
          >
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--ea-gold)]" />
            <span>{eyebrow}</span>
          </motion.p>
        ) : null}
        <motion.div
          initial={enabled ? { opacity: 0, y: 6 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={enabled ? SPRINGS.smooth : INSTANT_TRANSITION}
          className="flex flex-wrap items-center gap-2.5"
        >
          <h1 className="font-heading text-[1.5rem] leading-[1.2] font-bold tracking-[-0.02em] text-[var(--ea-ink)]">
            {title}
          </h1>
          {badge}
        </motion.div>
        {subtitle ? (
          <motion.p
            initial={enabled ? { opacity: 0, y: 4 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={
              enabled
                ? { duration: MOTION.durations.small, delay: 0.04, ease: MOTION.easings.smoothOut }
                : INSTANT_TRANSITION
            }
            className="text-[length:var(--text-body)] text-[var(--ea-ink-secondary)] leading-relaxed max-w-[70ch]"
          >
            {subtitle}
          </motion.p>
        ) : null}
      </div>

      {actions ? (
        <motion.div
          data-page-header-actions="true"
          initial={enabled ? { opacity: 0, y: 5 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={enabled ? { ...SPRINGS.smooth, delay: 0.05 } : INSTANT_TRANSITION}
          className="flex min-w-0 w-full lg:w-auto max-w-full flex-wrap lg:flex-nowrap items-center justify-start lg:justify-end gap-2.5 shrink-0 [&>*]:shrink-0 [&>*]:max-w-full [&>button]:h-10 [&>a>button]:h-10 [&>select]:h-10"
        >
          {actions}
        </motion.div>
      ) : null}

      <motion.span
        aria-hidden="true"
        initial={enabled ? { scaleX: 0, opacity: 0.3 } : false}
        animate={{ scaleX: 1, opacity: 1 }}
        transition={
          enabled
            ? { duration: MOTION.durations.standard, delay: 0.06, ease: MOTION.easings.smoothOut }
            : INSTANT_TRANSITION
        }
        style={{ transformOrigin: "left center" }}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-[var(--ea-gold-border)] via-[var(--ea-divider)] to-transparent"
      />
    </header>
  );
}
