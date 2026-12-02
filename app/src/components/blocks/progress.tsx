"use client";

import { cn } from "@/lib/utils";
import { ProgressBar } from "@/components/ui/ProgressBar";

export interface ProgressBlockProps {
  label?: string;
  value?: number;
  max?: number;
  tone?: "auto" | "primary" | "emerald" | "amber" | "rose";
  showLabel?: boolean;
  pulseNearLimit?: boolean;
  className?: string;
}

export function ProgressBlock({
  label = "Groceries & Bazar budget",
  value = 18400,
  max = 25000,
  tone = "auto",
  showLabel = true,
  pulseNearLimit = false,
  className,
}: ProgressBlockProps) {
  return (
    <div className={cn("space-y-2", className)}>
      {label ? (
        <div className="flex items-center justify-between text-xs font-medium text-[var(--ea-ink-secondary)]">
          <span>{label}</span>
          <span className="font-mono text-[var(--ea-ink-muted)]">
            ৳{value.toLocaleString()} / ৳{max.toLocaleString()}
          </span>
        </div>
      ) : null}
      <ProgressBar
        value={value}
        max={max}
        tone={tone}
        showLabel={showLabel}
        pulseNearLimit={pulseNearLimit}
      />
    </div>
  );
}
