import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface CornersBlockProps {
  eyebrow?: string;
  title?: string;
  metric?: string;
  body?: string;
  className?: string;
  children?: ReactNode;
}

export function CornersBlock({
  eyebrow = "Verified Benchmark",
  title = "Zero External Data Brokers",
  metric = "100%",
  body = "Ledger entries remain encrypted in your workspace with opt-in snapshots only.",
  className,
  children,
}: CornersBlockProps) {
  return (
    <div
      className={cn(
        "relative rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] p-6",
        className
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 h-3 w-3 border-t-2 border-l-2 border-primary"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 h-3 w-3 border-t-2 border-r-2 border-primary"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 h-3 w-3 border-b-2 border-l-2 border-primary"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 h-3 w-3 border-b-2 border-r-2 border-primary"
      />
      {children ?? (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[length:var(--text-caption)] font-bold uppercase tracking-widest text-[var(--ea-primary-text)]">
              {eyebrow}
            </span>
            {metric ? (
              <span className="font-mono text-sm font-bold text-[var(--ea-emerald-text)]">
                {metric}
              </span>
            ) : null}
          </div>
          <h3 className="font-heading text-lg font-bold text-[var(--ea-ink)]">{title}</h3>
          <p className="text-xs sm:text-sm text-[var(--ea-ink-secondary)] leading-relaxed">
            {body}
          </p>
        </div>
      )}
    </div>
  );
}
