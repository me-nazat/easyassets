"use client";

import {
  forwardRef,
  useId,
  useState,
  type FocusEvent,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";
import { AppIcon } from "./Icon";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leftAdornment?: ReactNode;
  rightAdornment?: ReactNode;
  clearable?: boolean;
  onClear?: () => void;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    helperText,
    error,
    leftAdornment,
    rightAdornment,
    clearable,
    onClear,
    className,
    id,
    type,
    disabled,
    value,
    defaultValue,
    placeholder,
    onFocus,
    onBlur,
    ...rest
  },
  ref
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const descId = error ? `${inputId}-err` : helperText ? `${inputId}-help` : undefined;
  const isNumeric = type === "number" || type === "date";
  const [focused, setFocused] = useState(false);

  const hasControlledValue =
    value !== undefined
      ? typeof value === "string"
        ? value.length > 0
        : typeof value === "number"
      : undefined;
  const hasValue =
    hasControlledValue !== undefined
      ? hasControlledValue
      : typeof defaultValue === "string"
        ? defaultValue.length > 0
        : typeof defaultValue === "number";

  const showClear = !disabled && Boolean(onClear || clearable) && hasValue;
  const supportsFloating =
    Boolean(label) && !leftAdornment && type !== "date" && type !== "time" && type !== "datetime-local";
  const isFloated = focused || hasValue;

  return (
    <div className={cn("group w-full", supportsFloating ? "pt-1.5 space-y-1" : "space-y-1.5")}>
      {label && !supportsFloating ? (
        <label
          htmlFor={inputId}
          className={cn(
            "block text-[length:var(--text-small)] font-semibold tracking-wide transition-[color,transform] duration-150",
            error
              ? "text-[var(--ea-rose-text)]"
              : "text-[var(--ea-ink-secondary)] group-focus-within:text-[var(--ea-primary-text)] group-focus-within:-translate-y-px"
          )}
        >
          {label}
          {rest.required ? <span className="ml-0.5 text-[var(--ea-rose-text)]">*</span> : null}
        </label>
      ) : null}

      <div
        className={cn(
          "relative flex items-center gap-2.5 rounded-[var(--radius-control)] border bg-[var(--ea-surface)] px-3.5 h-12",
          "transition-[border-color,box-shadow,background-color] duration-150",
          disabled
            ? "opacity-55 cursor-not-allowed bg-[var(--ea-surface-2)]"
            : "hover:border-[var(--ea-border-strong)]",
          error
            ? "border-accent-rose focus-within:border-accent-rose focus-within:shadow-[0_0_0_2px_var(--ea-bg),0_0_0_4px_rgba(255,42,95,0.45)]"
            : "border-[var(--ea-border)] focus-within:border-primary focus-within:shadow-[var(--ea-focus-ring)]"
        )}
      >
        {supportsFloating && label ? (
          <label
            htmlFor={inputId}
            className={cn(
              "pointer-events-none absolute left-3 transition-all duration-150 ease-out rounded px-1",
              isFloated
                ? "-top-2 text-[11px] font-semibold bg-[var(--ea-surface)] leading-none"
                : "top-1/2 -translate-y-1/2 text-sm font-medium bg-transparent",
              error
                ? "text-[var(--ea-rose-text)]"
                : focused
                  ? "text-[var(--ea-primary-text)]"
                  : "text-[var(--ea-ink-muted)]"
            )}
          >
            {label}
            {rest.required ? <span className="ml-0.5 text-[var(--ea-rose-text)]">*</span> : null}
          </label>
        ) : null}

        {leftAdornment ? (
          <span className="shrink-0 flex items-center text-[var(--ea-ink-muted)] transition-colors duration-150 group-focus-within:text-[var(--ea-primary-text)]">
            {leftAdornment}
          </span>
        ) : null}

        <input
          ref={ref}
          id={inputId}
          type={type}
          disabled={disabled}
          value={value}
          defaultValue={defaultValue}
          placeholder={placeholder}
          onFocus={(e: FocusEvent<HTMLInputElement>) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e: FocusEvent<HTMLInputElement>) => {
            setFocused(false);
            onBlur?.(e);
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={descId}
          className={cn(
            "w-full bg-transparent py-2 text-sm text-[var(--ea-ink)] placeholder:text-[var(--ea-ink-muted)]",
            supportsFloating && !isFloated && "placeholder:opacity-0 focus:placeholder:opacity-100",
            "focus:outline-none disabled:cursor-not-allowed",
            isNumeric && "tabular-nums",
            className
          )}
          {...rest}
        />

        {showClear ? (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear input"
            className="shrink-0 flex h-6 w-6 items-center justify-center rounded-full text-[var(--ea-ink-muted)] hover:bg-[var(--ea-surface-hover)] hover:text-[var(--ea-ink)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] transition-colors cursor-pointer"
          >
            <AppIcon name="close" size={16} />
          </button>
        ) : null}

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
