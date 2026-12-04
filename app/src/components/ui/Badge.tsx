import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BadgeTone = "neutral" | "primary" | "ink" | "emerald" | "amber" | "rose";

const TONE_MAP: Record<BadgeTone, string> = {
  neutral:
    "bg-[var(--ea-surface-2)] text-[var(--ea-ink-secondary)] border-[var(--ea-border)]",
  primary:
    "bg-[var(--ea-champagne-soft)] text-[var(--ea-primary-text)] border-[var(--ea-champagne-border)] shadow-[inset_0_1px_0_rgba(255,255,255,0.38)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]",
  ink:
    "bg-[#16181D] text-[#FAF8F4] border-black/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] dark:bg-[#F5F2EB] dark:text-[#111214] dark:border-white/50 dark:shadow-[inset_0_1px_0_#ffffff]",
  emerald:
    "bg-accent-emerald/12 text-[var(--ea-emerald-text)] border-accent-emerald/30",
  amber:
    "bg-accent-amber/10 text-[var(--ea-amber-text)] border-accent-amber/28 dark:bg-[#D4AE6A]/10 dark:border-[#D4AE6A]/25",
  rose:
    "bg-accent-rose/12 text-[var(--ea-rose-text)] border-accent-rose/30",
};

const INDICATOR_MAP: Record<BadgeTone, { color: string; shape: string }> = {
  neutral: { color: "bg-[var(--ea-ink-muted)]", shape: "rounded-full" },
  primary: { color: "bg-[var(--ea-primary-text)]", shape: "rounded-full" },
  ink: { color: "bg-accent-emerald", shape: "rounded-full" },
  emerald: { color: "bg-accent-emerald", shape: "rounded-full" },
  amber: { color: "bg-accent-amber", shape: "rotate-45 rounded-[2px]" },
  rose: { color: "bg-accent-rose", shape: "rounded-[2px]" },
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  dot?: boolean;
  icon?: ReactNode;
  interactive?: boolean;
  disabled?: boolean;
  loading?: boolean;
  children: ReactNode;
}

export function Badge({
  tone = "neutral",
  dot,
  icon,
  interactive = false,
  disabled = false,
  loading = false,
  className,
  children,
  ...rest
}: BadgeProps) {
  const showShape = !loading && !icon && (dot ?? (tone === "amber" || tone === "rose"));
  const indicator = INDICATOR_MAP[tone];

  return (
    <span
      tabIndex={interactive && !disabled ? 0 : rest.tabIndex}
      aria-disabled={disabled || undefined}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide whitespace-nowrap transition-[border-color,background-color,transform,box-shadow] duration-[var(--duration-hover)]",
        TONE_MAP[tone],
        interactive &&
          !disabled &&
          "ea-focus-outline cursor-pointer hover:border-[var(--ea-border-interactive)] hover:shadow-[var(--ea-elev-1)] active:scale-[0.97]",
        disabled && "opacity-45 pointer-events-none select-none",
        className
      )}
      {...rest}
    >
      {loading ? (
        <span
          aria-hidden="true"
          className="h-2.5 w-2.5 shrink-0 animate-spin rounded-full border-[1.5px] border-current border-t-transparent opacity-80"
        />
      ) : icon ? (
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
