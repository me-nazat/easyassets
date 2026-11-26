"use client";

import { motion, useReducedMotion } from "framer-motion";
import { INSTANT_TRANSITION, MOTION } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface ChartLegendItem {
  key: string;
  label: string;
  color: string;
  active: boolean;
  valueLabel?: string;
}

export function ChartLegend({
  items,
  onToggle,
  className,
}: {
  items: ReadonlyArray<ChartLegendItem>;
  onToggle?: (key: string) => void;
  className?: string;
}) {
  const reduced = useReducedMotion();
  if (items.length === 0) return null;

  return (
    <div
      className={cn("flex flex-wrap items-center gap-2", className)}
      role="group"
      aria-label="Chart series legend"
    >
      {items.map((item) => {
        const interactive = Boolean(onToggle);
        const Comp = interactive ? motion.button : "div";

        return (
          <Comp
            key={item.key}
            {...(interactive
              ? {
                  type: "button" as const,
                  onClick: () => onToggle?.(item.key),
                  "aria-pressed": item.active,
                  whileTap: reduced ? undefined : { scale: 0.96 },
                  transition: reduced ? INSTANT_TRANSITION : MOTION.springs.snappy,
                }
              : {})}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border px-2.5 py-1 text-xs font-semibold transition-all duration-200",
              interactive
                ? "cursor-pointer focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]"
                : "",
              item.active
                ? "border-[var(--ea-border-strong)] bg-[var(--ea-surface-2)]/80 text-[var(--ea-ink)]"
                : "border-[var(--ea-border)] bg-[var(--ea-surface)] text-[var(--ea-ink-muted)] opacity-55 line-through"
            )}
          >
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{
                backgroundColor: item.color,
                opacity: item.active ? 1 : 0.45,
              }}
              aria-hidden="true"
            />
            <span>{item.label}</span>
            {item.valueLabel ? (
              <span className="ml-0.5 text-[11px] font-medium tabular-nums text-[var(--ea-ink-muted)]">
                {item.valueLabel}
              </span>
            ) : null}
          </Comp>
        );
      })}
    </div>
  );
}
