"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MOTION } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface TabItem<T extends string = string> {
  id: T;
  label: string;
  icon?: ReactNode;
  badge?: string | number;
  disabled?: boolean;
}

export interface TabsProps<T extends string = string> {
  items: ReadonlyArray<TabItem<T>>;
  value: T;
  onChange: (value: T) => void;
  layoutId?: string;
  className?: string;
}

export function Tabs<T extends string = string>({
  items,
  value,
  onChange,
  layoutId = "ea-active-tab",
  className,
}: TabsProps<T>) {
  const reduced = useReducedMotion();

  return (
    <div
      role="tablist"
      className={cn(
        "inline-flex max-w-full flex-wrap items-center gap-1 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-1",
        className
      )}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <motion.button
            key={item.id}
            role="tab"
            type="button"
            disabled={item.disabled}
            aria-selected={active}
            whileTap={reduced || item.disabled ? undefined : { scale: 0.97 }}
            transition={MOTION.springs.snappy}
            onClick={() => onChange(item.id)}
            className={cn(
              "relative whitespace-nowrap inline-flex items-center gap-2 rounded-[var(--radius-control)] px-3.5 py-2 text-xs font-semibold cursor-pointer min-h-10 transition-colors duration-150",
              "focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]",
              "disabled:opacity-45 disabled:cursor-not-allowed disabled:pointer-events-none",
              active
                ? "text-[var(--ea-ink)]"
                : "text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink-secondary)]"
            )}
          >
            {active ? (
              <motion.span
                layoutId={reduced ? undefined : layoutId}
                transition={MOTION.springs.snappy}
                className="absolute inset-0 rounded-[var(--radius-control)] bg-[var(--ea-surface-2)] border border-[var(--ea-border-strong)] shadow-[var(--ea-elev-3)]"
              />
            ) : null}
            {item.icon ? <span className="relative z-10 flex items-center">{item.icon}</span> : null}
            <span className="relative z-10">{item.label}</span>
            {item.badge !== undefined ? (
              <span
                className={cn(
                  "relative z-10 rounded-[var(--radius-pill)] px-1.5 py-0.5 text-[10px] tabular-nums border",
                  active
                    ? "bg-primary/10 text-[var(--ea-primary-text)] border-primary/25"
                    : "bg-[var(--ea-surface-2)] text-[var(--ea-ink-muted)] border-[var(--ea-border)]"
                )}
              >
                {item.badge}
              </span>
            ) : null}
          </motion.button>
        );
      })}
    </div>
  );
}
