"use client";

import { forwardRef, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, type HTMLMotionProps } from "framer-motion";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { Tooltip } from "./Tooltip";
import {
  AnimatedFocusRing,
  ICON_GLYPH_HOVER,
  ICON_GLYPH_REST,
  MicroBurst,
  useTactileProps,
} from "./motion-primitives";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "outline";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  success?: boolean;
  successLabel?: string;
  sheen?: boolean;
  tooltip?: ReactNode;
  tooltipSide?: "top" | "bottom";
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  children?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: [
    "bg-[linear-gradient(180deg,var(--ea-primary-top),var(--color-primary))] text-white",
    "border border-[var(--ea-gold-border)] shadow-[inset_0_1px_0_rgba(255,244,210,0.42),var(--shadow-soft)]",
    "hover:shadow-[inset_0_1px_0_rgba(255,244,210,0.52),var(--ea-primary-glow)]",
  ].join(" "),
  secondary: [
    "bg-[var(--ea-surface-2)] text-[var(--ea-ink)] border border-[var(--ea-border-strong)]",
    "shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] dark:shadow-[inset_0_1px_0_rgba(255,236,184,0.06)]",
    "hover:bg-[var(--ea-surface-hover)] hover:border-[var(--ea-border-interactive)] hover:shadow-[var(--ea-elev-1)]",
  ].join(" "),
  outline: [
    "bg-transparent text-[var(--ea-ink)] border border-[var(--ea-border-strong)]",
    "hover:bg-[var(--ea-gold-soft)] hover:border-[var(--ea-border-interactive)]",
  ].join(" "),
  ghost: [
    "bg-transparent text-[var(--ea-ink-secondary)] border border-transparent",
    "hover:text-[var(--ea-ink)] hover:bg-[var(--ea-surface-hover)]/80",
  ].join(" "),
  danger: [
    "bg-[#BA173F] text-white border border-transparent shadow-[var(--shadow-soft)]",
    "hover:shadow-[var(--ea-rose-glow)]",
  ].join(" "),
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-10 px-3.5 text-xs rounded-[var(--radius-control)] gap-1.5",
  md: "h-11 px-4.5 text-sm rounded-[var(--radius-control)] gap-2",
  lg: "h-[52px] px-6 text-sm rounded-[var(--radius-control)] gap-2.5",
  icon: "h-11 w-11 rounded-[var(--radius-control)] justify-center p-0",
};

function InlineSpinner() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="h-4 w-4 shrink-0 animate-spin"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.2" />
      <path
        d="M10 2.5a7.5 7.5 0 0 1 7.5 7.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    loading = false,
    success = false,
    successLabel = "Saved",
    sheen = true,
    tooltip,
    tooltipSide = "top",
    leftIcon,
    rightIcon,
    disabled,
    className,
    children,
    type = "button",
    onHoverStart,
    onHoverEnd,
    onFocus,
    onBlur,
    ...rest
  },
  ref
) {
  const { enabled } = useMotionSafe();
  const [isHovered, setIsHovered] = useState(false);
  const [isFocusVisible, setIsFocusVisible] = useState(false);
  const [successBurstKey, setSuccessBurstKey] = useState(0);
  const prevSuccessRef = useRef(success);
  useEffect(() => {
    if (!prevSuccessRef.current && success) {
      setSuccessBurstKey((k) => k + 1);
    }
    prevSuccessRef.current = success;
  }, [success]);

  const isDisabled = Boolean(disabled || loading || success);
  const tactileKind =
    size === "icon"
      ? "iconButton"
      : variant === "primary" || variant === "danger"
        ? "primaryButton"
        : "button";
  const tactileProps = useTactileProps(tactileKind, isDisabled);

  const buttonNode = (
    <motion.button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      {...tactileProps}
      onHoverStart={(e, info) => {
        setIsHovered(true);
        onHoverStart?.(e, info);
      }}
      onHoverEnd={(e, info) => {
        setIsHovered(false);
        onHoverEnd?.(e, info);
      }}
      onFocus={(e) => {
        setIsFocusVisible(e.currentTarget.matches(":focus-visible"));
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setIsFocusVisible(false);
        onBlur?.(e);
      }}
      className={cn(
        "group relative inline-flex items-center justify-center font-semibold tracking-tight cursor-pointer select-none whitespace-nowrap",
        "transition-[opacity,background-color,border-color,color] duration-[var(--duration-hover)]",
        "disabled:cursor-not-allowed disabled:bg-[var(--ea-surface-2)] disabled:bg-none disabled:text-[var(--ea-ink-muted)] disabled:border-[var(--ea-border)] disabled:shadow-none disabled:opacity-40 disabled:hover:border-[var(--ea-border-strong)] disabled:hover:shadow-none",
        "focus-visible:outline-none",
        sheen && variant === "primary" && !isDisabled && "ea-btn-sheen",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className
      )}
      {...rest}
    >
      {sheen && variant === "primary" && !isDisabled ? (
        <span aria-hidden="true" className="ea-btn-sheen-layer" />
      ) : null}

      <AnimatedFocusRing visible={isFocusVisible} />

      {/* Width-locking label slot: stays in flow and crossfades over 120ms so button width is always reserved */}
      <motion.span
        animate={{ opacity: loading || success ? 0 : 1 }}
        transition={
          enabled
            ? { duration: MOTION.durations.feedback, ease: MOTION.easings.standard }
            : INSTANT_TRANSITION
        }
        className={cn(
          "relative z-10 inline-flex items-center justify-center",
          (loading || success) && "pointer-events-none select-none"
        )}
        style={{ gap: "inherit" }}
        aria-hidden={loading || success ? "true" : undefined}
      >
        {leftIcon ? (
          <motion.span
            className="inline-flex shrink-0"
            animate={enabled && !isDisabled && isHovered ? { x: 2 } : { x: 0 }}
            transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
          >
            {leftIcon}
          </motion.span>
        ) : null}
        {size === "icon" ? (
          <motion.span
            className="inline-flex shrink-0 items-center justify-center"
            animate={enabled && !isDisabled && isHovered ? ICON_GLYPH_HOVER : ICON_GLYPH_REST}
            transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
          >
            {children}
          </motion.span>
        ) : (
          children
        )}
        {rightIcon ? (
          <motion.span
            className="inline-flex shrink-0"
            animate={enabled && !isDisabled && isHovered ? { x: 2 } : { x: 0 }}
            transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
          >
            {rightIcon}
          </motion.span>
        ) : null}
      </motion.span>

      <AnimatePresence mode="popLayout" initial={false}>
        {success ? (
          <motion.span
            key="success"
            initial={enabled ? { opacity: 0, scale: 0.88 } : false}
            animate={{ opacity: 1, scale: 1 }}
            exit={enabled ? { opacity: 0, scale: 0.88 } : undefined}
            transition={
              enabled
                ? { duration: MOTION.durations.feedback, ease: MOTION.easings.smoothOut }
                : INSTANT_TRANSITION
            }
            className="absolute inset-0 z-10 inline-flex items-center justify-center gap-1.5"
          >
            <MicroBurst triggerKey={successBurstKey} tone="emerald" radius={20} />
            <svg
              viewBox="0 0 18 18"
              className="h-4 w-4 shrink-0"
              fill="none"
              aria-hidden="true"
            >
              <motion.path
                d="M3.75 9.5L7.25 13L14.25 5.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={enabled ? { pathLength: 0 } : false}
                animate={{ pathLength: 1 }}
                transition={
                  enabled
                    ? { duration: 0.28, ease: MOTION.easings.smoothOut }
                    : INSTANT_TRANSITION
                }
              />
            </svg>
            <span>{successLabel}</span>
          </motion.span>
        ) : loading ? (
          <motion.span
            key="loading"
            initial={enabled ? { opacity: 0, scale: 0.88 } : false}
            animate={{ opacity: 1, scale: 1 }}
            exit={enabled ? { opacity: 0 } : undefined}
            transition={
              enabled
                ? { duration: MOTION.durations.feedback, ease: MOTION.easings.standard }
                : INSTANT_TRANSITION
            }
            className="absolute inset-0 z-10 inline-flex items-center justify-center"
          >
            <InlineSpinner />
            <span className="sr-only">Loading</span>
          </motion.span>
        ) : null}
      </AnimatePresence>
    </motion.button>
  );

  if (tooltip) {
    return (
      <Tooltip content={tooltip} side={tooltipSide}>
        {buttonNode}
      </Tooltip>
    );
  }

  return buttonNode;
});

/** Convenience wrapper for accessible icon-only actions with 9° icon spring hover, Fitts's law hit-area padding, and optional tooltip fade-in. */
export const IconButton = forwardRef<
  HTMLButtonElement,
  Omit<ButtonProps, "size"> & { label: string }
>(function IconButton({ label, tooltip, variant = "ghost", className, ...rest }, ref) {
  return (
    <Button
      ref={ref}
      variant={variant}
      size="icon"
      aria-label={label}
      tooltip={tooltip ?? label}
      className={cn("ea-hit-expand", className)}
      {...rest}
    />
  );
});
