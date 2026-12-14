"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { LayoutGroup, motion } from "framer-motion";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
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
  disabled?: boolean;
  loading?: boolean;
  className?: string;
}

export function Tabs<T extends string = string>({
  items,
  value,
  onChange,
  layoutId = "ea-active-tab",
  disabled = false,
  loading = false,
  className,
}: TabsProps<T>) {
  const { enabled } = useMotionSafe();
  const tapProps = useTactileProps("button", disabled || loading);
  const activeIdx = Math.max(
    0,
    items.findIndex((i) => i.id === value)
  );
  const prevIdxRef = useRef(activeIdx);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [stretchDelta, setStretchDelta] = useState(0);

  function handleTabKeyDown(e: KeyboardEvent<HTMLButtonElement>, currentIndex: number) {
    if (disabled || loading) return;
    const enabledIndices = items
      .map((item, idx) => (item.disabled ? -1 : idx))
      .filter((idx) => idx !== -1);
    if (enabledIndices.length === 0) return;

    let nextIndex: number | undefined;
    if (e.key === "ArrowRight") {
      const pos = enabledIndices.indexOf(currentIndex);
      nextIndex = enabledIndices[(pos + 1) % enabledIndices.length];
    } else if (e.key === "ArrowLeft") {
      const pos = enabledIndices.indexOf(currentIndex);
      nextIndex = enabledIndices[(pos - 1 + enabledIndices.length) % enabledIndices.length];
    } else if (e.key === "Home") {
      nextIndex = enabledIndices[0];
    } else if (e.key === "End") {
      nextIndex = enabledIndices[enabledIndices.length - 1];
    }

    if (nextIndex !== undefined && items[nextIndex]) {
      e.preventDefault();
      onChange(items[nextIndex].id);
      tabRefs.current[nextIndex]?.focus();
    }
  }

  useEffect(() => {
    const delta = Math.abs(activeIdx - prevIdxRef.current);
    prevIdxRef.current = activeIdx;
    if (delta > 0) {
      setStretchDelta(delta);
    }
  }, [activeIdx]);

  const peakScaleX = 1 + Math.min(0.14, Math.max(0.05, stretchDelta * 0.055));

  return (
    <LayoutGroup id={`tabs-${layoutId}`}>
      <div
        role="tablist"
        aria-busy={loading || undefined}
        aria-disabled={disabled || undefined}
        className={cn(
          "inline-flex min-h-10 max-w-full flex-nowrap items-center overflow-x-auto gap-1 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-sunken)] p-[3px]",
          disabled && "opacity-55 pointer-events-none",
          className
        )}
      >
        {items.map((item, idx) => {
          const active = item.id === value;
          const itemDisabled = Boolean(disabled || loading || item.disabled);
          return (
            <motion.button
              key={item.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              role="tab"
              type="button"
              tabIndex={active ? 0 : -1}
              disabled={itemDisabled}
              aria-selected={active}
              whileTap={itemDisabled ? undefined : tapProps.whileTap}
              transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
              onClick={() => onChange(item.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={cn(
                "ea-focus-outline relative whitespace-nowrap inline-flex items-center gap-2 rounded-[var(--ea-radius-sm)] px-3.5 h-8 text-xs font-semibold cursor-pointer transition-colors duration-[var(--duration-hover)] shrink-0",
                "disabled:opacity-45 disabled:cursor-not-allowed disabled:pointer-events-none",
                active
                  ? "text-[var(--ea-ink)]"
                  : "text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)] hover:bg-[var(--ea-surface)]/45"
              )}
            >
              {active ? (
                <motion.span
                  layoutId={enabled ? layoutId : undefined}
                  animate={
                    enabled && stretchDelta > 0
                      ? {
                        scaleX: [1, peakScaleX, 0.97, 1],
                        scaleY: [1, 0.92, 1.03, 1],
                      }
                      : undefined
                  }
                  transition={
                    enabled
                      ? {
                        layout: SPRINGS.snappy,
                        scaleX: { duration: MOTION.durations.small, ease: MOTION.easings.smoothOut },
                        scaleY: { duration: MOTION.durations.small, ease: MOTION.easings.smoothOut },
                      }
                      : INSTANT_TRANSITION
                  }
                  className={cn(
                    "absolute inset-0 rounded-[var(--ea-radius-sm)] bg-[var(--ea-surface-3)] border border-[var(--ea-border-strong)] shadow-[var(--ea-elev-1)]",
                    loading && "ea-skeleton"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-3 bottom-0 h-[1.5px] rounded-full bg-[var(--ea-champagne-underline)]"
                  />
                </motion.span>
              ) : null}
              {item.icon ? (
                <span
                  className={cn(
                    "relative z-10 flex items-center",
                    active && "text-[var(--ea-ink)] dark:text-[var(--ea-primary-text)]"
                  )}
                >
                  {item.icon}
                </span>
              ) : null}
              <span className="relative z-10">{item.label}</span>
              {item.badge !== undefined ? (
                <span
                  className={cn(
                    "relative z-10 rounded-[var(--radius-pill)] px-1.5 py-0.5 text-[10px] tabular-nums border",
                    active
                      ? "bg-[var(--ea-champagne-soft)] text-[var(--ea-ink)] border-[var(--ea-champagne-border)]"
                      : "bg-[var(--ea-surface)]/75 text-[var(--ea-ink-muted)] border-[var(--ea-border)]"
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
