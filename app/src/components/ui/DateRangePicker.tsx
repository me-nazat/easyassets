"use client";

import { cn } from "@/lib/utils";
import { MaterialIcon } from "./Icon";
import { Input } from "./Input";

export interface DateRangeValue {
  start: string;
  end: string;
}

export interface DateRangePickerProps {
  value: DateRangeValue;
  onChange: (next: DateRangeValue) => void;
  disabled?: boolean;
  error?: string;
  autoFocusStart?: boolean;
  className?: string;
}

export function DateRangePicker({
  value,
  onChange,
  disabled,
  error,
  autoFocusStart = false,
  className,
}: DateRangePickerProps) {
  return (
    <div className={cn("grid grid-cols-1 gap-3 sm:grid-cols-2", className)}>
      <Input
        type="date"
        label="From"
        autoFocus={autoFocusStart}
        disabled={disabled}
        error={error}
        leftAdornment={<MaterialIcon name="calendar_today" size={20} className="!text-[18px]" />}
        value={value.start}
        max={value.end || undefined}
        onChange={(e) => onChange({ ...value, start: e.target.value })}
      />
      <Input
        type="date"
        label="To"
        disabled={disabled}
        leftAdornment={<MaterialIcon name="event" size={20} className="!text-[18px]" />}
        value={value.end}
        min={value.start || undefined}
        onChange={(e) => onChange({ ...value, end: e.target.value })}
      />
    </div>
  );
}
