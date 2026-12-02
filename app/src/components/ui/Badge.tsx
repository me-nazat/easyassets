import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BadgeTone = "neutral" | "primary" | "emerald" | "amber" | "rose";

const TONE_MAP: Record<BadgeTone, string> = {
  neutral:
    "bg-[var(--ea-surface-2)] text-[var(--ea-ink-secondary)] border-[var(--ea-border)]",
  primary:
    "bg-[var(--ea-gold-soft)] text-[var(--ea-primary-text)] border-[var(--ea-gold-border)]",
  emerald:
    "bg-accent-emerald/12 text-[var(--ea-emerald-text)] border-accent-emerald/30",
  amber:
    "bg-accent-amber/12 text-[var(--ea-amber-text)] border-accent-amber/35",
  rose:
    "bg-accent-rose/12 text-[var(--ea-rose-text)] border-accent-rose/30",
};

const INDICATOR_MAP: Record<BadgeTone, { color: string; shape: string }> = {
  neutral: { color: "bg-[var(--ea-ink-muted)]", shape: "rounded-full" },
  primary: { color: "bg-[var(--ea-gold)]", shape: "rounded-full" },
  emerald: { color: "bg-accent-emerald", shape: "rounded-full" },
  amber: { color: "bg-accent-amber", shape: "rotate-45 rounded-[2px]" },
  rose: { color: "bg-accent-rose", shape: "rounded-[2px]" },
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  dot?: boolean;
  icon?: ReactNode;
  children: ReactNode;
}

export function Badge({
  tone = "neutral",
  dot,
  icon,
  className,
  children,
  ...rest
}: BadgeProps) {
  const showShape = !icon && (dot ?? (tone === "amber" || tone === "rose"));
  const indicator = INDICATOR_MAP[tone];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide whitespace-nowrap",
        TONE_MAP[tone],
        className
      )}
      {...rest}
    >
      {icon ? (
        <span aria-hidden="true" className="inline-flex shrink-0 items-center">
          {icon}
        </span>
      ) : showShape ? (
        <span
          aria-hidden="true"
          className={cn("h-1.5 w-1.5 shrink-0", indicator.color, indicator.shape)}
        />
      ) : null}
      {children}
    </span>
  );
}
