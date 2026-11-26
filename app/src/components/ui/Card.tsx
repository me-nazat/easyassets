"use client";

import { forwardRef, type ReactNode } from "react";
import { motion, useReducedMotion, type HTMLMotionProps } from "framer-motion";
import { MOTION } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type CardVariant = "default" | "elevated" | "glass" | "interactive";

export interface CardProps extends HTMLMotionProps<"div"> {
  variant?: CardVariant;
  interactive?: boolean;
  elevated?: boolean;
  nested?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
}

const PAD_MAP = {
  none: "p-0",
  sm: "p-4 sm:p-5",
  md: "p-5 sm:p-6",
  lg: "p-6 sm:p-7",
};

const VARIANT_MAP: Record<CardVariant, string> = {
  default: "ea-surface",
  elevated: "ea-surface-elevated",
  glass: "ea-glass",
  interactive: "ea-surface cursor-pointer transition-[border-color,box-shadow,background-color] duration-200 hover:border-[var(--ea-border-interactive)] hover:shadow-[var(--ea-elev-3)]",
};

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  {
    variant,
    interactive = false,
    elevated = false,
    nested = false,
    padding = "md",
    className,
    children,
    ...rest
  },
  ref
) {
  const reduced = useReducedMotion();
  const resolvedVariant: CardVariant =
    variant ?? (interactive ? "interactive" : elevated ? "elevated" : "default");
  const isInteractive = resolvedVariant === "interactive" || interactive;

  if (!isInteractive) {
    return (
      <motion.div
        ref={ref}
        className={cn(
          "min-w-0",
          nested ? "rounded-[var(--ea-radius-md)]" : "rounded-[var(--ea-radius-lg)]",
          VARIANT_MAP[resolvedVariant],
          PAD_MAP[padding],
          className
        )}
        {...rest}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      ref={ref}
      whileHover={reduced ? undefined : { y: -2 }}
      whileTap={reduced ? undefined : { y: 1, scale: 0.994 }}
      transition={MOTION.springs.snappy}
      className={cn(
        "min-w-0",
        nested ? "rounded-[var(--ea-radius-md)]" : "rounded-[var(--ea-radius-lg)]",
        VARIANT_MAP.interactive,
        PAD_MAP[padding],
        className
      )}
      {...rest}
    >
      {children}
    </motion.div>
  );
});

export function CardHeader({
  eyebrow,
  title,
  subtitle,
  action,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-3 sm:gap-4", className)}>
      <div className="min-w-[180px] flex-1 space-y-1">
        {eyebrow ? (
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)]">
            {eyebrow}
          </p>
        ) : null}
        <h3 className="font-heading text-base font-semibold tracking-tight text-[var(--ea-ink)]">
          {title}
        </h3>
        {subtitle ? (
          <p className="text-xs text-[var(--ea-ink-muted)] leading-relaxed">{subtitle}</p>
        ) : null}
      </div>
      {action ? <div className="min-w-0 max-w-full shrink-0">{action}</div> : null}
    </div>
  );
}
