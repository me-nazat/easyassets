import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BadgeTone = "neutral" | "primary" | "emerald" | "amber" | "rose";

const TONE_MAP: Record<BadgeTone, string> = {
  neutral:
    "bg-[var(--ea-surface-2)] text-[var(--ea-ink-secondary)] border-[var(--ea-border)]",
  primary:
    "bg-primary/10 text-[var(--ea-primary-text)] border-primary/25",
  emerald:
    "bg-accent-emerald/10 text-[var(--ea-emerald-text)] border-accent-emerald/25",
  amber:
    "bg-accent-amber/10 text-[var(--ea-amber-text)] border-accent-amber/30",
  rose:
    "bg-accent-rose/10 text-[var(--ea-rose-text)] border-accent-rose/25",
};

const DOT_MAP: Record<BadgeTone, string> = {
  neutral: "bg-[var(--ea-ink-muted)]",
  primary: "bg-primary",
  emerald: "bg-accent-emerald",
  amber: "bg-accent-amber",
  rose: "bg-accent-rose",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  dot?: boolean;
  children: ReactNode;
}

export function Badge({ tone = "neutral", dot = false, className, children, ...rest }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide whitespace-nowrap",
        TONE_MAP[tone],
        className
      )}
      {...rest}
    >
      {dot ? (
        <span aria-hidden="true" className={cn("h-1.5 w-1.5 rounded-full shrink-0", DOT_MAP[tone])} />
      ) : null}
      {children}
    </span>
  );
}
