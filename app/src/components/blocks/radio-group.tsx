"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { motion } from "framer-motion";
import { INSTANT_TRANSITION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface RadioGroupOption {
  id: string;
  label: string;
  description?: string;
  badge?: string;
}

export interface RadioGroupBlockProps {
  label?: string;
  options: ReadonlyArray<RadioGroupOption>;
  defaultValue?: string;
  value?: string;
  layout?: "horizontal" | "stacked";
  className?: string;
  onChange?: (nextId: string) => void;
}

const DEFAULT_OPTIONS: RadioGroupOption[] = [
  { id: "rollover", label: "Strict Monthly Reset", description: "Reset unused cap back to savings each 1st.", badge: "Recommended" },
  { id: "carry", label: "Rollover Balance", description: "Carry surplus Taka into next month's envelope." },
  { id: "flexible", label: "Soft Advisory", description: "Track velocity without blocking new entries." },
];

export function RadioGroupBlock({
  label = "Envelope cadence",
  options = DEFAULT_OPTIONS,
  defaultValue,
  value,
  layout = "stacked",
  className,
  onChange,
}: RadioGroupBlockProps) {
  const { enabled } = useMotionSafe();
  const [internal, setInternal] = useState(defaultValue ?? options[0]?.id ?? "");
  const current = value ?? internal;
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const select = (nextId: string) => {
    setInternal(nextId);
    onChange?.(nextId);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (options.length === 0) return;
    let nextIdx: number | null = null;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      nextIdx = (idx + 1) % options.length;
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      nextIdx = (idx - 1 + options.length) % options.length;
    }
    if (nextIdx !== null) {
      e.preventDefault();
      const target = options[nextIdx];
      if (target) {
        select(target.id);
        itemRefs.current[nextIdx]?.focus();
      }
    }
  };

  return (
    <div className={cn("space-y-2", className)}>
      {label ? (
        <span className="block text-[length:var(--text-small)] font-semibold text-[var(--ea-ink-secondary)]">
          {label}
        </span>
      ) : null}
      <div
        role="radiogroup"
        aria-label={label ?? "Selection options"}
        className={cn(
          layout === "horizontal" ? "grid gap-2.5 sm:grid-cols-3" : "space-y-2"
        )}
      >
        {options.map((opt, idx) => {
          const isChecked = opt.id === current;
          return (
            <motion.button
              key={opt.id}
              ref={(el) => {
                itemRefs.current[idx] = el;
              }}
              type="button"
              role="radio"
              aria-checked={isChecked}
              tabIndex={isChecked ? 0 : -1}
              onClick={() => select(opt.id)}
              onKeyDown={(e) => onKeyDown(e, idx)}
              whileHover={enabled ? { y: -1 } : undefined}
              whileTap={enabled ? { scale: 0.99 } : undefined}
              transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
              className={cn(
                "ea-focus-outline flex w-full items-start gap-3 rounded-[var(--ea-radius-md)] border p-3.5 text-left transition-colors cursor-pointer",
                isChecked
                  ? "border-[var(--ea-border-interactive)] bg-primary/5"
                  : "border-[var(--ea-border)] bg-[var(--ea-surface-2)] hover:border-[var(--ea-border-strong)]"
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                  isChecked ? "border-[var(--ea-gold)] bg-[var(--ea-gold)]" : "border-[var(--ea-border-strong)]"
                )}
              >
                {isChecked ? <span className="h-1.5 w-1.5 rounded-full bg-[var(--ea-accent-ink)]" /> : null}
              </span>
              <span className="min-w-0 flex-1 space-y-0.5">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-[var(--ea-ink)]">{opt.label}</span>
                  {opt.badge ? (
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[length:var(--text-caption)] font-semibold text-[var(--ea-primary-text)]">
                      {opt.badge}
                    </span>
                  ) : null}
                </span>
                {opt.description ? (
                  <span className="block text-xs text-[var(--ea-ink-muted)] leading-relaxed">
                    {opt.description}
                  </span>
                ) : null}
              </span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
