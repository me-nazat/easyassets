import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface PageHeaderProps {
  eyebrow?: string;
  title: ReactNode;
  badge?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

/**
 * Standardized header pattern across every authenticated workspace route:
 * 24px title + muted single-line subtitle + right-aligned action cluster
 * anchored on a 1px hairline bottom border with 24px bottom padding.
 */
export function PageHeader({
  eyebrow,
  title,
  badge,
  subtitle,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        "flex flex-wrap items-end justify-between gap-4 border-b border-[var(--ea-divider)] pb-6",
        className
      )}
    >
      <div className="min-w-0 space-y-1">
        {eyebrow ? (
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-primary-text)]">
            {eyebrow}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-heading text-2xl font-semibold tracking-[-0.02em] leading-tight text-[var(--ea-ink)]">
            {title}
          </h1>
          {badge}
        </div>
        {subtitle ? (
          <p className="text-sm text-[var(--ea-ink-muted)] leading-relaxed max-w-[70ch]">
            {subtitle}
          </p>
        ) : null}
      </div>

      {actions ? (
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2.5">{actions}</div>
      ) : null}
    </header>
  );
}
