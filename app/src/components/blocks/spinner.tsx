"use client";

import { useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface SpinnerBlockProps {
  label?: string;
  size?: "sm" | "md" | "lg";
  tone?: "primary" | "emerald" | "neutral";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<SpinnerBlockProps["size"]>, string> = {
  sm: "h-4 w-4 border-2",
  md: "h-6 w-6 border-2",
  lg: "h-8 w-8 border-2",
};

const TONE_CLASSES: Record<NonNullable<SpinnerBlockProps["tone"]>, string> = {
  primary: "border-primary/25 border-t-primary",
  emerald: "border-accent-emerald/25 border-t-accent-emerald",
  neutral: "border-[var(--ea-border-strong)] border-t-[var(--ea-ink)]",
};

export function SpinnerBlock({
  label = "Syncing ledger balances...",
  size = "md",
  tone = "primary",
  className,
}: SpinnerBlockProps) {
  const { enabled } = useMotionSafe();

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn("inline-flex items-center gap-2.5 text-sm text-[var(--ea-ink-secondary)]", className)}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-block shrink-0 rounded-full",
          SIZE_CLASSES[size],
          TONE_CLASSES[tone],
          enabled ? "motion-safe:animate-spin" : "opacity-80"
        )}
      />
      {label ? <span>{label}</span> : <span className="sr-only">Loading</span>}
    </div>
  );
}
