"use client";

import type { ReactNode } from "react";
import { LayoutGroup, motion } from "framer-motion";
import { INSTANT_TRANSITION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useTactileProps } from "./motion-primitives";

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
  const { enabled } = useMotionSafe();
  const tapProps = useTactileProps("button");

  return (
    <LayoutGroup id={`tabs-${layoutId}`}>
      <div
        role="tablist"
        className={cn(
          "inline-flex min-h-10 max-w-full flex-nowrap items-center overflow-x-auto gap-1 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-[3px]",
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
              whileTap={item.disabled ? undefined : tapProps.whileTap}
              transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
              onClick={() => onChange(item.id)}
              className={cn(
                "ea-focus-outline relative whitespace-nowrap inline-flex items-center gap-2 rounded-[var(--ea-radius-sm)] px-3.5 h-8 text-xs font-semibold cursor-pointer transition-colors duration-[var(--duration-hover)] shrink-0",
                "disabled:opacity-45 disabled:cursor-not-allowed disabled:pointer-events-none",
                active
                  ? "text-[var(--ea-ink)]"
                  : "text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink-secondary)]"
              )}
            >
              {active ? (
                <motion.span
                  layoutId={enabled ? layoutId : undefined}
                  transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                  className="absolute inset-0 rounded-[var(--radius-control)] bg-[var(--ea-surface-2)] border border-[var(--ea-border-strong)] shadow-[var(--shadow-soft)]"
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
    </LayoutGroup>
  );
}
