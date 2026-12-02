"use client";

import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import { motion } from "framer-motion";
import { errorShakeVariants, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { AppIcon } from "./Icon";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  compact?: boolean;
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
    compact = false,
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
  const { enabled } = useMotionSafe();
  const [focused, setFocused] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const prevErrorRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (error && error !== prevErrorRef.current) {
      setIsShaking(true);
      const timer = window.setTimeout(() => setIsShaking(false), 460);
      prevErrorRef.current = error;
      return () => window.clearTimeout(timer);
    }
    if (!error) {
      prevErrorRef.current = undefined;
      setIsShaking(false);
    }
  }, [error]);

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
            "block text-[length:var(--text-small)] font-semibold tracking-wide transition-[color,transform] duration-[var(--duration-hover)]",
            error
              ? "text-[var(--ea-rose-text)]"
              : "text-[var(--ea-ink-secondary)] group-focus-within:text-[var(--ea-primary-text)] group-focus-within:-translate-y-px"
          )}
        >
          {label}
          {rest.required ? <span className="ml-0.5 text-[var(--ea-rose-text)]">*</span> : null}
        </label>
      ) : null}

      <motion.div
        variants={errorShakeVariants}
        animate={enabled && isShaking ? "shake" : "idle"}
        className={cn(
          "ea-focus-outline relative flex items-center gap-2.5 rounded-[var(--radius-control)] border bg-[var(--ea-surface)] px-3.5",
          compact ? "h-10" : "h-12",
          "transition-[border-color,background-color] duration-[var(--duration-hover)]",
          disabled
            ? "opacity-55 cursor-not-allowed bg-[var(--ea-surface-2)]"
            : "hover:border-[var(--ea-border-strong)]",
          error
            ? "border-accent-rose focus-within:border-accent-rose"
            : "border-[var(--ea-border)] focus-within:border-[var(--ea-border-interactive)] focus-within:shadow-[var(--ea-elev-1)]"
        )}
      >
        {supportsFloating && label ? (
          <label
            htmlFor={inputId}
            className={cn(
              "pointer-events-none absolute left-3 top-1/2 origin-left transition-[transform,color,background-color] duration-[var(--duration-hover)] ease-[var(--ease-smooth-out)] rounded px-1",
              isFloated
                ? "-translate-y-[1.85rem] scale-[0.82] font-semibold bg-[var(--ea-surface)] leading-none"
                : "-translate-y-1/2 scale-100 text-sm font-medium bg-transparent",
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
          <span className="shrink-0 flex items-center text-[var(--ea-ink-muted)] transition-colors duration-[var(--duration-hover)] group-focus-within:text-[var(--ea-primary-text)]">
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
            className="ea-focus-outline ea-hit-expand shrink-0 flex h-8 w-8 items-center justify-center rounded-full text-[var(--ea-ink-muted)] hover:bg-[var(--ea-surface-hover)] hover:text-[var(--ea-ink)] transition-colors duration-[var(--duration-hover)] cursor-pointer"
          >
            <AppIcon name="close" size={16} />
          </button>
        ) : null}

        {rightAdornment ? (
          <span className="shrink-0 flex items-center text-[var(--ea-ink-muted)]">{rightAdornment}</span>
        ) : null}
      </motion.div>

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
