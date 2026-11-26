"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface TabItem<T extends string = string> {
  id: T;
  label: string;
  icon?: ReactNode;
  badge?: string | number;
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
        "inline-flex flex-wrap items-center gap-1 rounded-2xl border border-[var(--ea-border)] bg-[var(--ea-surface)] p-1",
        className
      )}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={cn(
              "relative inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer min-h-[38px]",
              "focus-visible:outline-2 focus-visible:outline-primary",
              active
                ? "text-white"
                : "text-[var(--ea-ink-secondary)] hover:text-[var(--ea-ink)]"
            )}
          >
            {active ? (
              <motion.span
                layoutId={reduced ? undefined : layoutId}
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-xl bg-primary shadow-sm"
              />
            ) : null}
            {item.icon ? <span className="relative z-10">{item.icon}</span> : null}
            <span className="relative z-10">{item.label}</span>
            {item.badge !== undefined ? (
              <span
                className={cn(
                  "relative z-10 rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                  active ? "bg-white/20 text-white" : "bg-[var(--ea-surface-2)] text-[var(--ea-ink-muted)]"
                )}
              >
                {item.badge}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
