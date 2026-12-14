"use client";

import { forwardRef, useId, type ReactNode, type SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { MaterialIcon } from "./Icon";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helperText?: string;
  error?: string;
  loading?: boolean;
  leftAdornment?: ReactNode;
  options: SelectOption[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, helperText, error, loading = false, leftAdornment, options, className, id, disabled, ...rest },
  ref
) {
  const autoId = useId();
  const selectId = id ?? autoId;
  const descId = error ? `${selectId}-err` : helperText ? `${selectId}-help` : undefined;
  const isDisabled = Boolean(disabled || loading);

  return (
    <div className="group space-y-1.5 w-full">
      {label ? (
        <label
          htmlFor={selectId}
          className={cn(
            "block text-xs font-semibold tracking-wide transition-colors duration-[var(--duration-hover)]",
            error
              ? "text-[var(--ea-rose-text)]"
              : "text-[var(--ea-ink-secondary)] group-focus-within:text-[var(--ea-primary-text)]"
          )}
        >
          {label}
          {rest.required ? <span className="ml-0.5 text-[var(--ea-rose-text)]">*</span> : null}
        </label>
      ) : null}
      <div
        aria-busy={loading || undefined}
        className={cn(
          "ea-input-ring relative rounded-[var(--radius-control)] border bg-[var(--ea-surface)]",
          isDisabled
            ? "opacity-55 cursor-not-allowed bg-[var(--ea-surface-sunken)]"
            : "hover:border-[var(--ea-border-strong)] active:border-[var(--ea-border-interactive)]",
          error
            ? "border-accent-rose focus-within:border-accent-rose focus-within:!shadow-[0_0_0_3px_var(--ea-error-ring)]"
            : "border-[var(--ea-border)] focus-within:border-[var(--ea-border-interactive)]"
        )}
      >
        {leftAdornment ? (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center text-[var(--ea-ink-muted)] group-focus-within:text-[var(--ea-primary-text)] transition-colors duration-[var(--duration-hover)]">
            {leftAdornment}
          </span>
        ) : null}
        <select
          ref={ref}
          id={selectId}
          disabled={isDisabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={descId}
          className={cn(
            "w-full appearance-none rounded-[var(--radius-control)] bg-transparent pr-10 h-12",
            leftAdornment ? "pl-10" : "pl-3.5",
            "text-sm text-[var(--ea-ink)] cursor-pointer focus:outline-none disabled:cursor-not-allowed",
            className
          )}
          {...rest}
        >
          {options.map((opt) => (
            <option
              key={opt.value}
              value={opt.value}
              disabled={opt.disabled}
              className="bg-[var(--ea-surface)] text-[var(--ea-ink)]"
            >
              {opt.label}
            </option>
          ))}
        </select>
        {loading ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin rounded-full border-2 border-[var(--ea-border-strong)] border-t-[var(--ea-primary-text)]"
          />
        ) : (
          <MaterialIcon
            name="expand_more"
            size={20}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ea-ink-muted)]"
          />
        )}
      </div>
      {error ? (
        <p id={`${selectId}-err`} role="alert" className="text-xs font-medium text-[var(--ea-rose-text)] pt-0.5">
          {error}
        </p>
      ) : helperText ? (
        <p id={`${selectId}-help`} className="text-xs text-[var(--ea-ink-muted)] pt-0.5">
          {helperText}
        </p>
      ) : null}
    </div>
  );
});
