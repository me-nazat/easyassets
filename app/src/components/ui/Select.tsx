"use client";

import { forwardRef, useId, type SelectHTMLAttributes } from "react";
import { ChevronDownIcon } from "@heroicons/react/20/solid";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helperText?: string;
  error?: string;
  options: SelectOption[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, helperText, error, options, className, id, ...rest },
  ref
) {
  const autoId = useId();
  const selectId = id ?? autoId;

  return (
    <div className="space-y-1.5 w-full">
      {label ? (
        <label
          htmlFor={selectId}
          className="block text-xs font-semibold tracking-wide text-[var(--ea-ink-secondary)]"
        >
          {label}
        </label>
      ) : null}
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          aria-invalid={error ? true : undefined}
          className={cn(
            "w-full appearance-none rounded-[var(--radius-control)] border bg-[var(--ea-surface)] px-3.5 pr-10 min-h-[44px]",
            "text-sm text-[var(--ea-ink)] focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20",
            error ? "border-accent-rose" : "border-[var(--ea-border)]",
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
        <ChevronDownIcon
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ea-ink-muted)]"
        />
      </div>
      {error ? (
        <p role="alert" className="text-xs font-medium text-accent-rose">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-xs text-[var(--ea-ink-muted)]">{helperText}</p>
      ) : null}
    </div>
  );
});
