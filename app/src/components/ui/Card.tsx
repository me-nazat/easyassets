"use client";

import { forwardRef, useState, type ReactNode } from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import {
  AnimatedFocusRing,
  useCursorTilt,
  useSpotlight,
  useTactileProps,
} from "./motion-primitives";

export type CardTier = "hero" | "standard" | "sunken";
export type CardVariant =
  | "default"
  | "elevated"
  | "glass"
  | "interactive"
  | "hero"
  | "sunken"
  | "warmGold";

export interface CardProps extends Omit<HTMLMotionProps<"div">, "children"> {
  tier?: CardTier;
  variant?: CardVariant;
  interactive?: boolean;
  elevated?: boolean;
  nested?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
  /** Solid Drawing 3D pointer perspective tilt + light sheen. Defaults off. */
  tilt?: boolean;
  /** Pointer-tracked CSS variable spotlight (--mx / --my). Defaults on for paper cards. */
  spotlight?: boolean;
  disabled?: boolean;
  loading?: boolean;
  children?: ReactNode;
}

const PAD_MAP = {
  none: "p-0",
  sm: "p-[var(--space-4)]",
  md: "p-[var(--space-6)]",
  lg: "p-[var(--space-8)]",
};

const VARIANT_MAP: Record<CardVariant, string> = {
  default: "ea-paper ea-foil-border ea-interactive",
  hero: "ea-surface-hero ea-liquid-sheen",
  sunken: "ea-surface-sunken",
  elevated: "ea-surface-elevated ea-liquid-sheen",
  warmGold: "ea-card-warm-gold ea-interactive",
  /** Maps to elevated foil-rimmed paper so general cards never add a blurred layer */
  glass: "ea-paper ea-foil-border ea-interactive",
  interactive:
    "ea-paper ea-foil-border ea-interactive cursor-pointer hover:bg-[var(--ea-surface-3)]/85 active:scale-[0.992]",
};

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  {
    tier,
    variant,
    interactive = false,
    elevated = false,
    nested = false,
    padding = "md",
    tilt = false,
    spotlight = true,
    disabled = false,
    loading = false,
    className,
    style,
    onPointerMove,
    onPointerLeave,
    onFocus,
    onBlur,
    children,
    ...rest
  },
  ref
) {
  const { enabled } = useMotionSafe();
  const [isFocusVisible, setIsFocusVisible] = useState(false);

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
  const isInteractive = (resolvedVariant === "interactive" || interactive) && !disabled && !loading;
  const isHeroOrElevated = resolvedVariant === "hero" || resolvedVariant === "elevated";
  const shouldTilt = Boolean(tilt) && !disabled && !loading;
  const useSpotlightGlow = spotlight && resolvedVariant !== "sunken" && !disabled && !loading;

  const tactileProps = useTactileProps(isInteractive ? "interactiveCard" : "staticCard", disabled || loading);
  const tiltCtrl = useCursorTilt({ maxDeg: 6, disabled: !shouldTilt || !enabled });
  const spotlightCtrl = useSpotlight({ disabled: !useSpotlightGlow });

  return (
    <motion.div
      ref={ref}
      aria-disabled={disabled || undefined}
      aria-busy={loading || undefined}
      {...tactileProps}
      onPointerMove={(e) => {
        spotlightCtrl.handlers.onPointerMove?.(e);
        tiltCtrl.handlers.onPointerMove?.(e);
        onPointerMove?.(e);
      }}
      onPointerLeave={(e) => {
        spotlightCtrl.handlers.onPointerLeave?.(e);
        tiltCtrl.handlers.onPointerLeave?.();
        onPointerLeave?.(e);
      }}
      onFocus={(e) => {
        if (isInteractive) {
          setIsFocusVisible(e.currentTarget.matches(":focus-visible"));
        }
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setIsFocusVisible(false);
        onBlur?.(e);
      }}
      style={shouldTilt && enabled ? { ...tiltCtrl.tiltStyle, ...style } : style}
      className={cn(
        "relative min-w-0",
        isHeroOrElevated
          ? "rounded-[var(--ea-radius-hero)]"
          : nested
            ? "rounded-[var(--ea-radius-md)]"
            : "rounded-[var(--radius-card)]",
        VARIANT_MAP[resolvedVariant],
        useSpotlightGlow && "ea-spotlight",
        isInteractive && "focus-visible:outline-none",
        disabled && "opacity-50 pointer-events-none select-none",
        PAD_MAP[padding],
        className
      )}
      {...rest}
    >
      {isHeroOrElevated ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 z-10 h-[1.5px] rounded-full bg-gradient-to-r from-transparent via-[var(--ea-gold)]/55 to-transparent"
        />
      ) : null}
      {shouldTilt && enabled ? (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit]"
          style={{ background: tiltCtrl.glareBackground }}
        />
      ) : null}
      {isInteractive ? <AnimatedFocusRing visible={isFocusVisible} /> : null}
      {loading ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] bg-[var(--ea-surface)] p-5 flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="ea-skeleton h-3 w-24 rounded-[var(--ea-radius-sm)]" />
            <div className="ea-skeleton h-5 w-12 rounded-[var(--radius-pill)]" />
          </div>
          <div className="ea-skeleton h-8 w-44 rounded-[var(--ea-radius-sm)]" />
          <div className="ea-skeleton h-3 w-3/4 rounded-[var(--ea-radius-sm)]" />
        </div>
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
