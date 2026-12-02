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
  leftAdornment?: ReactNode;
  options: SelectOption[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, helperText, error, leftAdornment, options, className, id, disabled, ...rest },
  ref
) {
  const autoId = useId();
  const selectId = id ?? autoId;
  const descId = error ? `${selectId}-err` : helperText ? `${selectId}-help` : undefined;

  return (
    <div className="space-y-1 w-full">
      {label ? (
        <label
          htmlFor={selectId}
          className="block text-xs font-semibold tracking-wide text-[var(--ea-ink-secondary)]"
        >
          {label}
          {rest.required ? <span className="ml-0.5 text-[var(--ea-rose-text)]">*</span> : null}
        </label>
      ) : null}
      <div className="ea-focus-outline relative rounded-[var(--radius-control)]">
        {leftAdornment ? (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center text-[var(--ea-ink-muted)]">
            {leftAdornment}
          </span>
        ) : null}
        <select
          ref={ref}
          id={selectId}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={descId}
          className={cn(
            "w-full appearance-none rounded-[var(--radius-control)] border bg-[var(--ea-surface)] pr-10 h-12",
            leftAdornment ? "pl-10" : "pl-3.5",
            "text-sm text-[var(--ea-ink)] transition-[border-color,background-color] duration-[var(--duration-hover)] cursor-pointer",
            "focus:outline-none",
            disabled
              ? "opacity-50 cursor-not-allowed bg-[var(--ea-surface-2)]"
              : "hover:border-[var(--ea-border-strong)]",
            error
              ? "border-accent-rose focus:border-accent-rose"
              : "border-[var(--ea-border)] focus:border-[var(--ea-border-interactive)]",
            className
          )}
          {...rest}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
        </select>
        <MaterialIcon
          name="expand_more"
          size={20}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ea-ink-muted)]"
        />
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
