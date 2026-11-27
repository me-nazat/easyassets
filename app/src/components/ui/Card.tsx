"use client";

import { forwardRef, type ReactNode } from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";
import { useTactileProps } from "./motion-primitives";

export type CardTier = "hero" | "standard" | "sunken";
export type CardVariant = "default" | "elevated" | "glass" | "interactive" | "hero" | "sunken";

export interface CardProps extends HTMLMotionProps<"div"> {
  tier?: CardTier;
  variant?: CardVariant;
  interactive?: boolean;
  elevated?: boolean;
  nested?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
}

const PAD_MAP = {
  none: "p-0",
  sm: "p-[var(--space-4)]",
  md: "p-[var(--space-6)]",
  lg: "p-[var(--space-8)]",
};

const VARIANT_MAP: Record<CardVariant, string> = {
  default: "ea-surface",
  hero: "ea-surface-hero",
  sunken: "ea-surface-sunken",
  elevated: "ea-surface-hero",
  glass: "ea-glass",
  interactive:
    "ea-surface cursor-pointer transition-[border-color,background-color] duration-200 hover:border-[var(--ea-border-interactive)]",
};

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  {
    tier,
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
  const resolvedVariant: CardVariant =
    variant ??
    (tier === "hero"
      ? "hero"
      : tier === "sunken"
        ? "sunken"
        : interactive
          ? "interactive"
          : elevated
            ? "hero"
            : "default");
  const isInteractive = resolvedVariant === "interactive" || interactive;
  const tactileProps = useTactileProps(isInteractive ? "interactiveCard" : "staticCard");

  return (
    <motion.div
      ref={ref}
      {...tactileProps}
      className={cn(
        "min-w-0",
        resolvedVariant === "hero" || resolvedVariant === "elevated"
          ? "rounded-[var(--ea-radius-hero)]"
          : nested
            ? "rounded-[var(--ea-radius-md)]"
            : "rounded-[var(--radius-card)]",
        VARIANT_MAP[resolvedVariant],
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
    <div className={cn("flex flex-wrap items-start justify-between gap-[var(--space-3)] sm:gap-[var(--space-4)]", className)}>
      <div className="min-w-[180px] flex-1 space-y-1">
        {eyebrow ? (
          <p className="ea-eyebrow text-[var(--ea-ink-muted)]">
            {eyebrow}
          </p>
        ) : null}
        <h3 className="font-heading text-[length:var(--text-heading)] leading-[1.3] tracking-[-0.01em] font-semibold text-[var(--ea-ink)]">
          {title}
        </h3>
        {subtitle ? (
          <p className="text-[length:var(--text-small)] text-[var(--ea-ink-secondary)] leading-relaxed">{subtitle}</p>
        ) : null}
      </div>
      {action ? <div className="min-w-0 max-w-full shrink-0">{action}</div> : null}
    </div>
  );
}
