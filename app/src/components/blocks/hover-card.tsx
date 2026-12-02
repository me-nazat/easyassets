"use client";

import type { ReactNode } from "react";
import { HoverCard } from "@/components/ui/HoverCard";
import { cn } from "@/lib/utils";

export interface HoverCardBlockProps {
  triggerLabel?: string;
  headline?: string;
  subtitle?: string;
  metric?: string;
  detail?: string;
  align?: "left" | "right";
  className?: string;
  customTrigger?: ReactNode;
  customContent?: ReactNode;
}

export function HoverCardBlock({
  triggerLabel = "Inspect City Bank Checking",
  headline = "City Bank Checking · ••4821",
  subtitle = "Primary salary & recurring utilities account",
  metric = "৳1,42,800",
  detail = "Last reconciled 14 mins ago · 4 pending DESCO & internet mandates.",
  align = "left",
  className,
  customTrigger,
  customContent,
}: HoverCardBlockProps) {
  return (
    <HoverCard
      align={align}
      className={className}
      trigger={
        customTrigger ?? (
          <button
            type="button"
            className="ea-focus-outline inline-flex items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--ea-border-strong)] bg-[var(--ea-surface-2)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ea-ink)] hover:border-[var(--ea-border-interactive)]"
          >
            <span className="h-2 w-2 rounded-full bg-accent-emerald" aria-hidden="true" />
            {triggerLabel}
          </button>
        )
      }
      content={
        customContent ?? (
          <div className={cn("space-y-2")}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-semibold text-[var(--ea-ink)]">{headline}</p>
                <p className="text-[var(--ea-ink-muted)]">{subtitle}</p>
              </div>
              <span className="shrink-0 font-mono text-sm font-bold text-[var(--ea-emerald-text)]">
                {metric}
              </span>
            </div>
            <p className="border-t border-[var(--ea-divider)] pt-2 text-[var(--ea-ink-secondary)] leading-relaxed">
              {detail}
            </p>
          </div>
        )
      }
    />
  );
}
