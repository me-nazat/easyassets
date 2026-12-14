"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { INSTANT_TRANSITION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface ToggleGroupOption {
  id: string;
  label: string;
  badge?: string;
}

export interface ToggleGroupBlockProps {
  label?: string;
  options: ReadonlyArray<ToggleGroupOption>;
  selectionMode?: "single" | "multiple";
  defaultSelected?: ReadonlyArray<string>;
  selected?: ReadonlyArray<string>;
  className?: string;
  onChange?: (next: string[]) => void;
}

const DEFAULT_OPTIONS: ToggleGroupOption[] = [
  { id: "all", label: "All Entries", badge: "24" },
  { id: "expense", label: "Expenses", badge: "19" },
  { id: "income", label: "Income", badge: "4" },
  { id: "transfer", label: "Transfers", badge: "1" },
];

export function ToggleGroupBlock({
  label = "Entry filter",
  options = DEFAULT_OPTIONS,
  selectionMode = "single",
  defaultSelected = ["all"],
  selected,
  className,
  onChange,
}: ToggleGroupBlockProps) {
  const { enabled } = useMotionSafe();
  const [internal, setInternal] = useState<string[]>([...defaultSelected]);
  const activeIds = selected ?? internal;

  const toggle = (id: string) => {
    let next: string[];
    if (selectionMode === "single") {
      next = [id];
    } else {
      next = activeIds.includes(id)
        ? activeIds.filter((entry) => entry !== id)
        : [...activeIds, id];
    }
    setInternal(next);
    onChange?.(next);
  };

  return (
    <div className={cn("space-y-1.5", className)}>
      {label ? (
        <span className="block text-[length:var(--text-caption)] font-semibold uppercase tracking-wider text-[var(--ea-ink-muted)]">
          {label}
        </span>
      ) : null}
      <div
        role="group"
        aria-label={label ?? "Toggle options"}
        className="inline-flex flex-wrap items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-1"
      >
        {options.map((opt) => {
          const isSelected = activeIds.includes(opt.id);
          return (
            <motion.button
              key={opt.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => toggle(opt.id)}
              whileHover={enabled ? { y: -1 } : undefined}
              whileTap={enabled ? { scale: 0.97 } : undefined}
              transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
              className={cn(
                "ea-focus-outline inline-flex items-center gap-1.5 rounded-[var(--ea-radius-sm)] px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                isSelected
                  ? "bg-[var(--ea-gold)] text-[var(--ea-accent-ink)] shadow-[var(--shadow-soft)]"
                  : "text-[var(--ea-ink-secondary)] hover:bg-[var(--ea-surface-hover)] hover:text-[var(--ea-ink)]"
              )}
            >
              <span>{opt.label}</span>
              {opt.badge ? (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[length:var(--text-caption)]",
                    isSelected
                      ? "bg-[var(--ea-accent-ink)]/14 text-[var(--ea-accent-ink)]"
                      : "bg-[var(--ea-surface-2)] text-[var(--ea-ink-muted)]"
                  )}
                >
                  {opt.badge}
                </span>
              ) : null}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
