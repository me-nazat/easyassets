"use client";

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "outline";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-white hover:bg-primary-hover shadow-sm border border-transparent",
  secondary:
    "bg-[var(--ea-surface-2)] text-[var(--ea-ink)] hover:bg-[var(--ea-surface-hover)] border border-[var(--ea-border)]",
  outline:
    "bg-transparent text-[var(--ea-ink)] hover:bg-[var(--ea-surface-hover)] border border-[var(--ea-border-strong)]",
  ghost:
    "bg-transparent text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] hover:bg-[var(--ea-surface-hover)] border border-transparent",
  danger:
    "bg-accent-rose text-white hover:opacity-90 border border-transparent",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-xs rounded-[var(--radius-control)] gap-1.5",
  md: "h-11 px-4.5 text-sm rounded-[var(--radius-control)] gap-2",
  lg: "h-12 px-6 text-sm rounded-xl gap-2.5",
  icon: "h-11 w-11 rounded-[var(--radius-control)] justify-center p-0",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    loading = false,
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
  const isDisabled = Boolean(disabled || loading);
  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      className={cn(
        "inline-flex items-center justify-center font-semibold tracking-tight cursor-pointer select-none",
        "transition-[transform,opacity,background-color,border-color] duration-150",
        "active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className
      )}
      {...rest}
    >
      {loading ? (
        <span
          aria-hidden="true"
          className="h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin"
        />
      ) : (
        leftIcon
      )}
      {children}
      {!loading && rightIcon}
    </button>
  );
});
