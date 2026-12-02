"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

export interface SliderProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  formatValue?: (value: number) => string;
  disabled?: boolean;
  className?: string;
}

export function Slider({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  label,
  formatValue,
  disabled = false,
  className,
}: SliderProps) {
  const id = useId();
  const pct = max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0;

  return (
    <div className={cn("space-y-2", className)}>
      {label || formatValue ? (
        <div className="flex items-center justify-between gap-2 text-xs">
          {label ? (
            <label htmlFor={id} className="font-semibold text-[var(--ea-ink-secondary)]">
              {label}
            </label>
          ) : (
            <span />
          )}
          <span className="font-semibold tabular-nums text-[var(--ea-primary-text)]">
            {formatValue ? formatValue(value) : value}
          </span>
        </div>
      ) : null}
      <div className="relative flex items-center h-6">
        <div className="h-2 w-full rounded-[var(--radius-pill)] bg-[var(--ea-surface-2)] border border-[var(--ea-border)] overflow-hidden">
          <div
            className="h-full bg-primary transition-[width] duration-75"
            style={{ width: `${pct}%` }}
          />
        </div>
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(Number(e.target.value))}
          className="ea-focus-outline absolute inset-0 w-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
          aria-label={label ?? "Range slider"}
        />
        <span
          aria-hidden="true"
          style={{ left: `calc(${pct}% - 9px)` }}
          className="pointer-events-none absolute h-[18px] w-[18px] rounded-full border-2 border-primary bg-white shadow-[var(--shadow-soft)]"
        />
      </div>
    </div>
  );
}
