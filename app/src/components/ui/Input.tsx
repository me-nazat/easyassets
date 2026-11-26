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
  { label, helperText, error, leftAdornment, rightAdornment, className, id, ...rest },
  ref
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const descId = error ? `${inputId}-err` : helperText ? `${inputId}-help` : undefined;

  return (
    <div className="space-y-1.5 w-full">
      {label ? (
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold tracking-wide text-[var(--ea-ink-secondary)]"
        >
          {label}
          {rest.required ? <span className="ml-0.5 text-accent-rose">*</span> : null}
        </label>
      ) : null}
      <div
        className={cn(
          "flex items-center gap-2 rounded-[var(--radius-control)] border bg-[var(--ea-surface)] px-3.5 min-h-[44px]",
          "transition-[border-color,box-shadow] duration-150",
          "focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20",
          error ? "border-accent-rose focus-within:ring-accent-rose/20" : "border-[var(--ea-border)]"
        )}
      >
        {leftAdornment ? (
          <span className="shrink-0 text-[var(--ea-ink-muted)]">{leftAdornment}</span>
        ) : null}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={descId}
          className={cn(
            "w-full bg-transparent py-2 text-sm text-[var(--ea-ink)] placeholder:text-[var(--ea-ink-muted)]",
            "focus:outline-none disabled:opacity-50",
            className
          )}
          {...rest}
        />
        {rightAdornment ? (
          <span className="shrink-0 text-[var(--ea-ink-muted)]">{rightAdornment}</span>
        ) : null}
      </div>
      {error ? (
        <p id={`${inputId}-err`} role="alert" className="text-xs font-medium text-accent-rose">
          {error}
        </p>
      ) : helperText ? (
        <p id={`${inputId}-help`} className="text-xs text-[var(--ea-ink-muted)]">
          {helperText}
        </p>
      ) : null}
    </div>
  );
});
