"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface SegmentOption<T extends string = string> {
  value: T;
  label: string;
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
        "inline-flex items-center rounded-xl border border-[var(--ea-border)] bg-[var(--ea-surface)] p-1 gap-0.5",
        className
      )}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(opt.value)}
            className={cn(
              "relative rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer min-h-[34px]",
              selected ? "text-white" : "text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)]"
            )}
          >
            {selected ? (
              <motion.span
                layoutId={reduced ? undefined : layoutId}
                transition={{ type: "spring", stiffness: 450, damping: 34 }}
                className="absolute inset-0 rounded-lg bg-primary"
              />
            ) : null}
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
