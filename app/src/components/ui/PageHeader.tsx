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
      data-page-header="true"
      className={cn(
        "flex flex-col gap-[var(--space-4)] border-b border-[var(--ea-divider)] pb-[var(--space-6)] lg:flex-row lg:items-end lg:justify-between",
        className
      )}
    >
      <div className="min-w-0 flex-1 space-y-1.5">
        {eyebrow ? (
          <p className="ea-eyebrow text-[var(--ea-primary-text)]">
            {eyebrow}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-heading text-[1.5rem] leading-[1.2] font-bold tracking-[-0.02em] text-[var(--ea-ink)]">
            {title}
          </h1>
          {badge}
        </div>
        {subtitle ? (
          <p className="text-[length:var(--text-body)] text-[var(--ea-ink-secondary)] leading-relaxed max-w-[70ch]">
            {subtitle}
          </p>
        ) : null}
      </div>

      {actions ? (
        <div
          data-page-header-actions="true"
          className="flex min-w-0 w-full lg:w-auto max-w-full flex-wrap lg:flex-nowrap items-center justify-start lg:justify-end gap-2.5 shrink-0 [&>*]:shrink-0 [&>*]:max-w-full [&>button]:h-10 [&>a>button]:h-10 [&>select]:h-10"
        >
          {actions}
        </div>
      ) : null}
    </header>
  );
}
