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
  loading?: boolean;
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
  loading = false,
  className,
}: SliderProps) {
  const id = useId();
  const isDisabled = disabled || loading;
  const pct = max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0;

  return (
    <div className={cn("space-y-2", isDisabled && "opacity-60", className)} aria-busy={loading || undefined}>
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
        <div className="h-2.5 w-full rounded-[var(--radius-pill)] bg-[var(--ea-surface-sunken)] border border-[var(--ea-border)] overflow-hidden shadow-[inset_0_1px_2px_rgba(0,0,0,0.08)]">
          {loading ? (
            <div className="h-full w-full ea-skeleton" />
          ) : (
            <div
              className="h-full bg-[image:var(--ea-foil-gradient)] transition-[width] duration-75"
              style={{ width: `${pct}%` }}
            />
          )}
        </div>
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={isDisabled}
          onChange={(e) => onChange(Number(e.target.value))}
          className="peer absolute inset-0 w-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
          aria-label={label ?? "Range slider"}
        />
        <span
          aria-hidden="true"
          style={{ left: `calc(${pct}% - 9px)` }}
          className={cn(
            "pointer-events-none absolute h-[18px] w-[18px] rounded-full border-2 border-[var(--ea-gold)] bg-[var(--ea-surface-3)] shadow-[var(--ea-elev-2)] transition-[transform,box-shadow,border-color] duration-[var(--duration-hover)]",
            !isDisabled &&
              "peer-hover:scale-110 peer-hover:border-[var(--ea-gold-bright)] peer-focus-visible:shadow-[var(--ea-focus-spread)] peer-active:scale-95 peer-active:shadow-[var(--ea-gold-glow)]"
          )}
        />
      </div>
    </div>
  );
}
