"use client";

import { useEffect, useRef, useState } from "react";
import { LayoutGroup, motion } from "framer-motion";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useTactileProps } from "./motion-primitives";

export interface SegmentOption<T extends string = string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export interface SegmentedControlProps<T extends string = string> {
  options: ReadonlyArray<SegmentOption<T>>;
  value: T;
  onChange: (value: T) => void;
  layoutId?: string;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  className?: string;
}

export function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  layoutId = "ea-segment-pill",
  disabled = false,
  loading = false,
  fullWidth = false,
  className,
}: SegmentedControlProps<T>) {
  const { enabled } = useMotionSafe();
  const chipMotion = useTactileProps("chip", disabled || loading);
  const activeIdx = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );
  const prevIdxRef = useRef(activeIdx);
  const [stretchDelta, setStretchDelta] = useState(0);

  useEffect(() => {
    const delta = Math.abs(activeIdx - prevIdxRef.current);
    prevIdxRef.current = activeIdx;
    if (delta > 0) {
      setStretchDelta(delta);
    }
  }, [activeIdx]);

  const peakScaleX = 1 + Math.min(0.14, Math.max(0.05, stretchDelta * 0.055));

  return (
    <LayoutGroup id={`seg-${layoutId}`}>
      <div
        role="radiogroup"
        aria-busy={loading || undefined}
        aria-disabled={disabled || undefined}
        className={cn(
          "inline-flex min-h-10 max-w-full flex-wrap items-center rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-sunken)] p-[3px] gap-0.5",
          fullWidth && "w-full flex-nowrap",
          disabled && "opacity-55 pointer-events-none",
          className
        )}
      >
        {options.map((opt) => {
          const selected = opt.value === value;
          const optDisabled = Boolean(disabled || loading || opt.disabled);
          return (
            <motion.button
              key={opt.value}
              type="button"
              role="radio"
              disabled={optDisabled}
              aria-checked={selected}
              data-active={selected ? "true" : "false"}
              whileTap={optDisabled ? undefined : chipMotion.whileTap}
              transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
              onClick={() => onChange(opt.value)}
              className={cn(
                "ea-focus-outline relative whitespace-nowrap inline-flex items-center justify-center rounded-[var(--ea-radius-sm)] px-2.5 sm:px-3 h-8 text-xs font-semibold cursor-pointer transition-colors duration-[var(--duration-hover)]",
                fullWidth ? "flex-1 min-w-0" : "shrink-0",
                "disabled:opacity-45 disabled:cursor-not-allowed disabled:pointer-events-none",
                selected
                  ? "text-[var(--ea-pill-active-ink)] font-semibold"
                  : "text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)] hover:bg-[var(--ea-surface)]/50"
              )}
            >
              {selected ? (
                <motion.span
                  layoutId={enabled ? layoutId : undefined}
                  animate={
                    enabled && stretchDelta > 0
                      ? {
                        scaleX: [1, peakScaleX, 0.965, 1],
                        scaleY: [1, 0.91, 1.03, 1],
                      }
                      : undefined
                  }
                  transition={
                    enabled
                      ? {
                        layout: SPRINGS.snappy,
                        scaleX: { duration: MOTION.durations.small, ease: MOTION.easings.smoothOut },
                        scaleY: { duration: MOTION.durations.small, ease: MOTION.easings.smoothOut },
                      }
                      : INSTANT_TRANSITION
                  }
                  className={cn(
                    "ea-pill-active absolute inset-0 rounded-[var(--ea-radius-sm)]",
                    loading && "opacity-75"
                  )}
                />
              ) : null}
              <span className="relative z-10">{opt.label}</span>
            </motion.button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
