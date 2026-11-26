"use client";

import { motion, useReducedMotion } from "framer-motion";
import { MOTION } from "@/lib/motion";
import { cn } from "@/lib/utils";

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
  className?: string;
}

export function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  layoutId = "ea-segment-pill",
  className,
}: SegmentedControlProps<T>) {
  const reduced = useReducedMotion();

  return (
    <div
      role="radiogroup"
      className={cn(
        "inline-flex max-w-full flex-wrap items-center rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-1 gap-0.5",
        className
      )}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <motion.button
            key={opt.value}
            type="button"
            role="radio"
            disabled={opt.disabled}
            aria-checked={selected}
            whileTap={reduced || opt.disabled ? undefined : { scale: 0.97 }}
            transition={MOTION.springs.snappy}
            onClick={() => onChange(opt.value)}
            className={cn(
              "relative whitespace-nowrap rounded-[var(--ea-radius-sm)] px-3 py-1.5 text-xs font-semibold cursor-pointer min-h-[34px] transition-colors duration-150",
              "focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]",
              "disabled:opacity-45 disabled:cursor-not-allowed disabled:pointer-events-none",
              selected
                ? "text-[var(--ea-ink)]"
                : "text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink-secondary)]"
            )}
          >
            {selected ? (
              <motion.span
                layoutId={reduced ? undefined : layoutId}
                transition={MOTION.springs.snappy}
                className="absolute inset-0 rounded-[var(--ea-radius-sm)] bg-[var(--ea-surface-2)] border border-[var(--ea-border-strong)] shadow-[var(--ea-elev-3)]"
              />
            ) : null}
            <span className="relative z-10">{opt.label}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
