"use client";

import { LayoutGroup, motion } from "framer-motion";
import { INSTANT_TRANSITION, SPRINGS, useMotionSafe } from "@/lib/motion";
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
  className?: string;
}

export function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  layoutId = "ea-segment-pill",
  className,
}: SegmentedControlProps<T>) {
  const { enabled } = useMotionSafe();
  const chipMotion = useTactileProps("chip");

  return (
    <LayoutGroup id={`seg-${layoutId}`}>
      <div
        role="radiogroup"
        className={cn(
          "inline-flex min-h-10 max-w-full flex-nowrap items-center overflow-x-auto rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-[3px] gap-0.5",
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
              data-active={selected ? "true" : "false"}
              whileTap={opt.disabled ? undefined : chipMotion.whileTap}
              transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
              onClick={() => onChange(opt.value)}
              className={cn(
                "ea-focus-outline relative whitespace-nowrap inline-flex items-center justify-center rounded-[var(--ea-radius-sm)] px-3 h-8 text-xs font-semibold cursor-pointer transition-colors duration-[var(--duration-hover)] shrink-0",
                "disabled:opacity-45 disabled:cursor-not-allowed disabled:pointer-events-none",
                selected
                  ? "text-white font-bold"
                  : "text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)]"
              )}
            >
              {selected ? (
                <motion.span
                  layoutId={enabled ? layoutId : undefined}
                  transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                  className="absolute inset-0 rounded-[var(--ea-radius-sm)] bg-primary border border-primary-hover shadow-[var(--shadow-soft)]"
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
