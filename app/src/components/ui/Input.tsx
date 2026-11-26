"use client";

import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leftAdornment?: ReactNode;
  rightAdornment?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, helperText, error, leftAdornment, rightAdornment, className, id, type, disabled, ...rest },
  ref
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const descId = error ? `${inputId}-err` : helperText ? `${inputId}-help` : undefined;
  const isNumeric = type === "number" || type === "date";

  return (
    <div className="space-y-1 w-full">
      {label ? (
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold tracking-wide text-[var(--ea-ink-secondary)]"
        >
          {label}
          {rest.required ? <span className="ml-0.5 text-[var(--ea-rose-text)]">*</span> : null}
        </label>
      ) : null}
      <div
        className={cn(
          "flex items-center gap-2.5 rounded-[var(--radius-control)] border bg-[var(--ea-surface)] px-3.5 h-12",
          "transition-[border-color,box-shadow,background-color] duration-120",
          disabled
            ? "opacity-50 cursor-not-allowed bg-[var(--ea-surface-2)]"
            : "hover:border-[var(--ea-border-strong)]",
          error
            ? "border-accent-rose focus-within:border-accent-rose focus-within:shadow-[0_0_0_2px_var(--ea-bg),0_0_0_4px_rgba(255,42,95,0.45)]"
            : "border-[var(--ea-border)] focus-within:border-primary focus-within:shadow-[var(--ea-focus-ring)]"
        )}
      >
        {leftAdornment ? (
          <span className="shrink-0 flex items-center text-[var(--ea-ink-muted)]">{leftAdornment}</span>
        ) : null}
        <input
          ref={ref}
          id={inputId}
          type={type}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={descId}
          className={cn(
            "w-full bg-transparent py-2 text-sm text-[var(--ea-ink)] placeholder:text-[var(--ea-ink-muted)]",
            "focus:outline-none disabled:cursor-not-allowed",
            isNumeric && "tabular-nums",
            className
          )}
          {...rest}
        />
        {rightAdornment ? (
          <span className="shrink-0 flex items-center text-[var(--ea-ink-muted)]">{rightAdornment}</span>
        ) : null}
      </div>
      {error ? (
        <p id={`${inputId}-err`} role="alert" className="text-xs font-medium text-[var(--ea-rose-text)] pt-0.5">
          {error}
        </p>
      ) : helperText ? (
        <p id={`${inputId}-help`} className="text-xs text-[var(--ea-ink-muted)] pt-0.5">
          {helperText}
        </p>
      ) : null}
    </div>
  );
});
