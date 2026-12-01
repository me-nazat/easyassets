"use client";

import { motion } from "framer-motion";
import { LEGEND_DOT_HOVER, useTactileProps } from "@/components/ui/motion-primitives";
import { INSTANT_TRANSITION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface ChartLegendItem {
  key: string;
  label: string;
  color: string;
  active: boolean;
  valueLabel?: string;
  shape?: "dot" | "line" | "dashed" | "square" | "diamond";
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
  const { enabled } = useMotionSafe();
  const chipMotion = useTactileProps("chip");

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
                  whileHover: chipMotion.whileHover,
                  whileTap: chipMotion.whileTap,
                  transition: enabled ? SPRINGS.snappy : INSTANT_TRANSITION,
                }
              : {})}
            className={cn(
              "ea-focus-outline group inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border px-2.5 py-1 text-xs font-semibold transition-colors duration-[var(--duration-small)]",
              interactive
                ? "cursor-pointer"
                : "",
              item.active
                ? "border-[var(--ea-border-strong)] bg-[var(--ea-surface-2)]/80 text-[var(--ea-ink)]"
                : "border-[var(--ea-border)] bg-[var(--ea-surface)] text-[var(--ea-ink-muted)] opacity-55 line-through"
            )}
          >
            {item.shape === "line" ? (
              <motion.span
                whileHover={enabled ? LEGEND_DOT_HOVER : undefined}
                className="h-[2.5px] w-3.5 shrink-0 rounded-full"
                style={{
                  backgroundColor: item.color,
                  opacity: item.active ? 1 : 0.45,
                }}
                aria-hidden="true"
              />
            ) : item.shape === "dashed" ? (
              <motion.span
                whileHover={enabled ? LEGEND_DOT_HOVER : undefined}
                className="h-0 w-3.5 shrink-0 border-t-2 border-dashed"
                style={{
                  borderColor: item.color,
                  opacity: item.active ? 1 : 0.45,
                }}
                aria-hidden="true"
              />
            ) : item.shape === "square" ? (
              <motion.span
                whileHover={enabled ? LEGEND_DOT_HOVER : undefined}
                className="h-2 w-2 shrink-0 rounded-[2px]"
                style={{
                  backgroundColor: item.color,
                  opacity: item.active ? 1 : 0.45,
                }}
                aria-hidden="true"
              />
            ) : item.shape === "diamond" ? (
              <motion.span
                whileHover={enabled ? LEGEND_DOT_HOVER : undefined}
                className="h-2 w-2 shrink-0 rotate-45 rounded-[1px]"
                style={{
                  backgroundColor: item.color,
                  opacity: item.active ? 1 : 0.45,
                }}
                aria-hidden="true"
              />
            ) : (
              <motion.span
                whileHover={enabled ? LEGEND_DOT_HOVER : undefined}
                className="h-2 w-2 shrink-0 rounded-full"
                style={{
                  backgroundColor: item.color,
                  opacity: item.active ? 1 : 0.45,
                }}
                aria-hidden="true"
              />
            )}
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
