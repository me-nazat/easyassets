"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ChartFrame, ChartTooltipCard, useChartTheme } from "@/components/charts/kit";
import { INSTANT_TRANSITION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface BarDatum {
  label: string;
  value: number;
}

export interface ChartBarActiveBlockProps {
  title?: string;
  subtitle?: string;
  bars?: ReadonlyArray<BarDatum>;
  defaultActiveIndex?: number;
  unitPrefix?: string;
  loading?: boolean;
  error?: string;
  className?: string;
  onSelectBar?: (bar: BarDatum, idx: number) => void;
}

const DEFAULT_BARS: BarDatum[] = [
  { label: "Housing", value: 28000 },
  { label: "Grocery", value: 18400 },
  { label: "Utilities", value: 7450 },
  { label: "Dining", value: 9200 },
  { label: "Transport", value: 5600 },
  { label: "Health", value: 4200 },
];

export function ChartBarActiveBlock({
  title = "Top Spending Categories",
  subtitle = "Click or hover any bar to focus a category cap",
  bars = DEFAULT_BARS,
  defaultActiveIndex = 1,
  unitPrefix = "৳",
  loading = false,
  error,
  className,
  onSelectBar,
}: ChartBarActiveBlockProps) {
  const { enabled } = useMotionSafe();
  const theme = useChartTheme();
  const [activeIdx, setActiveIdx] = useState(
    Math.min(Math.max(0, defaultActiveIndex), Math.max(0, bars.length - 1))
  );

  const valid = bars.length > 0;
  const maxVal = valid ? Math.max(...bars.map((b) => b.value), 1) : 1;
  const activeBar = bars[activeIdx];

  return (
    <ChartFrame
      title={title}
      subtitle={subtitle}
      size="sm"
      loading={loading}
      error={error}
      isEmpty={!valid}
      ariaLabel={title}
      className={className}
    >
      <div className="flex h-full flex-col justify-between gap-3">
        {activeBar ? (
          <div className="flex items-center justify-between">
            <ChartTooltipCard
              header={activeBar.label}
              rows={[
                {
                  key: activeBar.label,
                  label: "Monthly Spend",
                  value: `${unitPrefix}${activeBar.value.toLocaleString()}`,
                  color: theme.primary,
                },
              ]}
              className="!min-w-0 !py-1.5"
            />
          </div>
        ) : null}

        <div className="flex h-36 items-end gap-2 pt-2">
          {bars.map((bar, idx) => {
            const pct = Math.max(8, Math.round((bar.value / maxVal) * 100));
            const isActive = idx === activeIdx;
            return (
              <button
                key={bar.label}
                type="button"
                aria-pressed={isActive}
                onClick={() => {
                  setActiveIdx(idx);
                  onSelectBar?.(bar, idx);
                }}
                onMouseEnter={() => setActiveIdx(idx)}
                className="ea-focus-outline group flex flex-1 flex-col items-center justify-end gap-1.5 h-full cursor-pointer"
              >
                <div className="flex w-full flex-1 items-end justify-center">
                  <motion.div
                    animate={{ height: `${pct}%` }}
                    transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                    className={cn(
                      "w-full max-w-9 rounded-t-[var(--ea-radius-sm)] transition-colors",
                      isActive
                        ? "bg-primary shadow-[var(--ea-primary-glow)]"
                        : "bg-[var(--ea-border-strong)] group-hover:bg-primary/55"
                    )}
                  />
                </div>
                <span
                  className={cn(
                    "truncate text-[length:var(--text-caption)] font-medium",
                    isActive ? "font-bold text-[var(--ea-ink)]" : "text-[var(--ea-ink-muted)]"
                  )}
                >
                  {bar.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </ChartFrame>
  );
}
