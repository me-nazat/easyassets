"use client";

import { forwardRef, type ReactNode } from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useCursorTilt, useTactileProps } from "./motion-primitives";

export type CardTier = "hero" | "standard" | "sunken";
export type CardVariant = "default" | "elevated" | "glass" | "interactive" | "hero" | "sunken";

export interface CardProps extends Omit<HTMLMotionProps<"div">, "children"> {
  tier?: CardTier;
  variant?: CardVariant;
  interactive?: boolean;
  elevated?: boolean;
  nested?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
  /** Solid Drawing 3D pointer perspective tilt + light sheen. Defaults on hero/elevated cards. */
  tilt?: boolean;
  children?: ReactNode;
}

const PAD_MAP = {
  none: "p-0",
  sm: "p-[var(--space-4)]",
  md: "p-[var(--space-6)]",
  lg: "p-[var(--space-8)]",
};

const VARIANT_MAP: Record<CardVariant, string> = {
  default: "ea-surface ea-interactive",
  hero: "ea-surface-hero ea-liquid-sheen",
  sunken: "ea-surface-sunken",
  elevated: "ea-surface-hero ea-liquid-sheen",
  glass: "ea-glass",
  interactive:
    "ea-surface ea-interactive ea-liquid-sheen cursor-pointer ea-focus-outline hover:bg-[var(--ea-surface-2)]/65",
};

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  {
    tier,
    variant,
    interactive = false,
    elevated = false,
    nested = false,
    padding = "md",
    tilt,
    className,
    style,
    onPointerMove,
    onPointerLeave,
    children,
    ...rest
  },
  ref
) {
  const { enabled } = useMotionSafe();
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
  const isHeroOrElevated = resolvedVariant === "hero" || resolvedVariant === "elevated";
  const shouldTilt = tilt ?? isHeroOrElevated;
  const tactileProps = useTactileProps(isInteractive ? "interactiveCard" : "staticCard");
  const tiltCtrl = useCursorTilt({ maxDeg: 2.4, disabled: !shouldTilt || !enabled });

  return (
    <motion.div
      ref={ref}
      {...tactileProps}
      onPointerMove={(e) => {
        tiltCtrl.handlers.onPointerMove?.(e);
        onPointerMove?.(e);
      }}
      onPointerLeave={(e) => {
        tiltCtrl.handlers.onPointerLeave?.();
        onPointerLeave?.(e);
      }}
      style={shouldTilt && enabled ? { ...tiltCtrl.tiltStyle, ...style } : style}
      className={cn(
        "min-w-0",
        (shouldTilt || isHeroOrElevated) && "relative",
        isHeroOrElevated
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
      {isHeroOrElevated ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-[1.5px] rounded-full bg-gradient-to-r from-transparent via-[var(--ea-gold)]/70 to-transparent"
        />
      ) : null}
      {shouldTilt && enabled ? (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit]"
          style={{ background: tiltCtrl.glareBackground }}
        />
      ) : null}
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
        <h3 className="font-heading text-[length:var(--text-subheading)] leading-[1.35] tracking-[-0.01em] font-semibold text-[var(--ea-ink)]">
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
