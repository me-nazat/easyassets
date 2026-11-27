"use client";

import { forwardRef, type ReactNode } from "react";
import { AnimatePresence, motion, type HTMLMotionProps } from "framer-motion";
import { INSTANT_TRANSITION, MOTION, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { AppIcon } from "./Icon";
import { useTactileProps } from "./motion-primitives";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "outline";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  success?: boolean;
  successLabel?: string;
  sheen?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  children?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: [
    "bg-[linear-gradient(180deg,var(--ea-primary-top),var(--color-primary))] text-white",
    "border border-transparent shadow-[var(--shadow-soft)]",
    "hover:brightness-110 hover:shadow-[var(--ea-primary-glow)]",
  ].join(" "),
  secondary: [
    "bg-[var(--ea-surface-2)] text-[var(--ea-ink)] border border-[var(--ea-border)]",
    "hover:bg-[var(--ea-surface-hover)] hover:border-[var(--ea-border-strong)] hover:shadow-[var(--shadow-soft)]",
  ].join(" "),
  outline: [
    "bg-transparent text-[var(--ea-ink)] border border-[var(--ea-border-strong)]",
    "hover:bg-[var(--ea-surface-hover)] hover:border-[var(--ea-border-interactive)] hover:shadow-[var(--shadow-soft)]",
  ].join(" "),
  ghost: [
    "bg-transparent text-[var(--ea-ink-secondary)] border border-transparent",
    "hover:text-[var(--ea-ink)] hover:bg-[var(--ea-surface-hover)]",
  ].join(" "),
  danger: [
    "bg-[#C81442] text-white border border-transparent shadow-[var(--shadow-soft)]",
    "hover:brightness-110 hover:shadow-[var(--ea-rose-glow)]",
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
    sheen = false,
    leftIcon,
    rightIcon,
    disabled,
    className,
    children,
    type = "button",
    ...rest
  },
  ref
) {
  const { enabled } = useMotionSafe();
  const isDisabled = Boolean(disabled || loading || success);
  const tactileKind =
    size === "icon"
      ? "iconButton"
      : variant === "primary" || variant === "danger"
        ? "primaryButton"
        : "button";
  const tactileProps = useTactileProps(tactileKind, isDisabled);

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      {...tactileProps}
      className={cn(
        "group relative inline-flex items-center justify-center font-semibold tracking-tight cursor-pointer select-none",
        "transition-[opacity,background-color,border-color,box-shadow,filter,transform] duration-150",
        "disabled:cursor-not-allowed disabled:pointer-events-none disabled:bg-[var(--ea-surface-2)] disabled:bg-none disabled:text-[var(--ea-ink-muted)] disabled:border-[var(--ea-border)] disabled:shadow-none disabled:opacity-65",
        "focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]",
        sheen && variant === "primary" && !isDisabled && "ea-btn-sheen",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className
      )}
      {...rest}
    >
      {/* Width-locking label slot: stays in flow (invisible when loading/success) so width never shifts */}
      <span
        className={cn(
          "inline-flex items-center justify-center",
          (loading || success) && "invisible"
        )}
        style={{ gap: "inherit" }}
        aria-hidden={loading || success ? "true" : undefined}
      >
        {leftIcon ? (
          <span className="inline-flex shrink-0 transition-transform duration-200 group-hover:translate-x-0.5">
            {leftIcon}
          </span>
        ) : null}
        {children}
        {rightIcon ? (
          <span className="inline-flex shrink-0 transition-transform duration-200 group-hover:translate-x-0.5">
            {rightIcon}
          </span>
        ) : null}
      </span>

      <AnimatePresence mode="popLayout" initial={false}>
        {success ? (
          <motion.span
            key="success"
            initial={enabled ? { opacity: 0, scale: 0.88 } : false}
            animate={{ opacity: 1, scale: 1 }}
            exit={enabled ? { opacity: 0, scale: 0.88 } : undefined}
            transition={
              enabled
                ? { duration: MOTION.durations.feedback, ease: MOTION.easings.emphasized }
                : INSTANT_TRANSITION
            }
            className="absolute inset-0 inline-flex items-center justify-center gap-1.5"
          >
            <AppIcon name="check" size={16} />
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
            className="absolute inset-0 inline-flex items-center justify-center"
          >
            <InlineSpinner />
            <span className="sr-only">Loading</span>
          </motion.span>
        ) : null}
      </AnimatePresence>
    </motion.button>
  );
});
