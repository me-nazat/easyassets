"use client";

import { useState } from "react";
import en from "@/locales/en.json";
import { cn } from "@/lib/utils";
import { DateRangePicker, type DateRangeValue } from "@/components/ui/DateRangePicker";

export interface CalendarBlockProps {
  title?: string;
  defaultRange?: DateRangeValue;
  activeDays?: ReadonlyArray<number>;
  className?: string;
  onChange?: (range: DateRangeValue) => void;
}

const DEFAULT_RANGE: DateRangeValue = {
  start: "2026-12-01",
  end: "2026-12-31",
};

const DEFAULT_ACTIVE_DAYS = [1, 2, 4, 7, 10, 14, 18, 22, 27];
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export function CalendarBlock({
  title = en.blocks.calendarLabel,
  defaultRange = DEFAULT_RANGE,
  activeDays = DEFAULT_ACTIVE_DAYS,
  className,
  onChange,
}: CalendarBlockProps) {
  const [range, setRange] = useState<DateRangeValue>(defaultRange);
  const [selectedDay, setSelectedDay] = useState<number>(10);

  return (
    <div className={cn("ea-surface rounded-[var(--ea-radius-lg)] p-5 space-y-4", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-[var(--ea-ink)]">{title}</p>
        <span className="font-mono text-xs text-[var(--ea-primary-text)]">
          Selected day: Dec {String(selectedDay).padStart(2, "0")}
        </span>
      </div>

      <DateRangePicker
        value={range}
        onChange={(next) => {
          setRange(next);
          onChange?.(next);
        }}
      />

      <div className="space-y-1.5">
        <div className="grid grid-cols-7 gap-1 text-center text-[length:var(--text-caption)] font-semibold text-[var(--ea-ink-muted)]">
          {WEEKDAYS.map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: 28 }, (_, i) => i + 1).map((day) => {
            const hasActivity = activeDays.includes(day);
            const isPicked = selectedDay === day;
            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                aria-pressed={isPicked}
                className={cn(
                  "ea-focus-outline relative flex h-8 items-center justify-center rounded-[var(--ea-radius-sm)] font-mono text-xs transition-colors cursor-pointer",
                  isPicked
                    ? "bg-[var(--ea-gold)] text-[var(--ea-accent-ink)] font-bold"
                    : hasActivity
                      ? "bg-primary/10 text-[var(--ea-primary-text)] font-semibold hover:bg-primary/20"
                      : "text-[var(--ea-ink-secondary)] hover:bg-[var(--ea-surface-hover)]"
                )}
              >
                <span>{day}</span>
                {hasActivity && !isPicked ? (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1 h-1 w-1 rounded-full bg-accent-emerald"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
