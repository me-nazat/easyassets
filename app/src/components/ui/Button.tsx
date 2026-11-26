"use client";

import { forwardRef, type ReactNode } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type HTMLMotionProps,
} from "framer-motion";
import { MOTION } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { MaterialIcon } from "./Icon";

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
    "border border-transparent shadow-sm",
    "hover:brightness-110 hover:shadow-[var(--ea-primary-glow)]",
  ].join(" "),
  secondary: [
    "bg-[var(--ea-surface-2)] text-[var(--ea-ink)] border border-[var(--ea-border)]",
    "hover:bg-[var(--ea-surface-hover)] hover:border-[var(--ea-border-strong)]",
  ].join(" "),
  outline: [
    "bg-transparent text-[var(--ea-ink)] border border-[var(--ea-border-strong)]",
    "hover:bg-[var(--ea-surface-hover)] hover:border-[var(--ea-border-interactive)]",
  ].join(" "),
  ghost: [
    "bg-transparent text-[var(--ea-ink-secondary)] border border-transparent",
    "hover:text-[var(--ea-ink)] hover:bg-[var(--ea-surface-hover)]",
  ].join(" "),
  danger: [
    "bg-accent-rose text-white border border-transparent",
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
  const reduced = useReducedMotion();
  const isDisabled = Boolean(disabled || loading || success);
  const replaceRightSlot = loading && !leftIcon && Boolean(rightIcon);
  const showLeadingSpinner = loading && !replaceRightSlot;
  const stateKey = success ? "success" : loading ? "loading" : "idle";

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      whileTap={reduced || isDisabled ? undefined : { scale: 0.97 }}
      transition={MOTION.springs.snappy}
      className={cn(
        "group inline-flex items-center justify-center font-semibold tracking-tight cursor-pointer select-none",
        "transition-[opacity,background-color,border-color,box-shadow,filter] duration-150",
        "disabled:opacity-45 disabled:cursor-not-allowed disabled:pointer-events-none",
        "focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]",
        sheen && variant === "primary" && "ea-btn-sheen",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className
      )}
      {...rest}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {stateKey === "success" ? (
          <motion.span
            key="success"
            initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.88 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.88 }}
            transition={{ duration: MOTION.durations.feedback, ease: MOTION.easings.emphasized }}
            className="inline-flex items-center gap-1.5"
          >
            <MaterialIcon name="check" size={20} />
            <span>{successLabel}</span>
          </motion.span>
        ) : (
          <motion.span
            key={loading ? "loading" : "idle"}
            initial={reduced ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: MOTION.durations.feedback, ease: MOTION.easings.standard }}
            className="inline-flex items-center justify-center gap-inherit"
            style={{ gap: "inherit" }}
          >
            {showLeadingSpinner ? (
              <InlineSpinner />
            ) : leftIcon ? (
              <span className="inline-flex shrink-0 transition-transform duration-200 group-hover:translate-x-0.5">
                {leftIcon}
              </span>
            ) : null}
            {children}
            {replaceRightSlot ? (
              <InlineSpinner />
            ) : !loading && rightIcon ? (
              <span className="inline-flex shrink-0 transition-transform duration-200 group-hover:translate-x-0.5">
                {rightIcon}
              </span>
            ) : null}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
});
