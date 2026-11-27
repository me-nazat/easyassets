"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  EmptyIllustration,
  type EmptyIllustrationKind,
} from "@/components/illustrations";
import { MaterialIcon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";

export type ChartSize = "sm" | "md" | "lg";
export type ChartSkeletonKind =
  | "area"
  | "bar"
  | "donut"
  | "gauge"
  | "heatmap"
  | "sankey"
  | "waterfall"
  | "radar"
  | "polar"
  | "grid";

export const CHART_HEIGHTS: Record<ChartSize, number> = {
  sm: 180,
  md: 240,
  lg: 320,
};

export function ChartEmptyState({
  title,
  hint,
  illustration = "networth",
  action,
  actionLabel,
  actionHref,
  onAction,
  size = "md",
  className,
}: {
  title: string;
  hint: string;
  illustration?: EmptyIllustrationKind;
  action?: ReactNode;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  size?: ChartSize;
  className?: string;
}) {
  return (
    <div
      data-chart-state="empty"
      style={{ minHeight: CHART_HEIGHTS[size] }}
      className={cn(
        "flex w-full flex-col items-center justify-center rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/30 px-6 py-6 text-center",
        className
      )}
    >
      <div className="mb-2 flex items-center justify-center">
        <EmptyIllustration kind={illustration} size="sm" />
      </div>
      <p className="text-sm font-semibold text-[var(--ea-ink)]">{title}</p>
      <p className="mt-1 max-w-xs text-xs leading-relaxed text-[var(--ea-ink-muted)] text-pretty">
        {hint}
      </p>
      {action ? (
        <div className="mt-3.5">{action}</div>
      ) : actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-3.5 h-8 rounded-[var(--radius-control)] border border-[var(--ea-border-strong)] bg-[var(--ea-surface)] px-3 text-xs font-semibold text-[var(--ea-ink)] hover:border-primary/40 hover:text-[var(--ea-primary-text)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer transition-colors"
        >
          {actionLabel}
        </button>
      ) : actionLabel && actionHref ? (
        <Link
          href={actionHref}
          className="mt-3.5 inline-flex h-8 items-center rounded-[var(--radius-control)] border border-[var(--ea-border-strong)] bg-[var(--ea-surface)] px-3 text-xs font-semibold text-[var(--ea-ink)] hover:border-primary/40 hover:text-[var(--ea-primary-text)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] transition-colors"
        >
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}

export function ChartErrorState({
  message = "Unable to load chart telemetry.",
  onRetry,
  size = "md",
  className,
}: {
  message?: string;
  onRetry?: () => void;
  size?: ChartSize;
  className?: string;
}) {
  return (
    <div
      data-chart-state="error"
      role="alert"
      style={{ minHeight: CHART_HEIGHTS[size] }}
      className={cn(
        "flex w-full flex-col items-center justify-center rounded-[var(--ea-radius-md)] border border-accent-rose/30 bg-accent-rose/5 px-6 py-6 text-center",
        className
      )}
    >
      <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] border border-accent-rose/25 bg-accent-rose/10 text-[var(--ea-rose-text)]">
        <MaterialIcon name="warning" size={20} />
      </div>
      <p className="text-sm font-semibold text-[var(--ea-ink)]">{message}</p>
      <p className="mt-1 text-xs text-[var(--ea-ink-muted)]">
        Check your connection or retry fetching period aggregates.
      </p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3.5 inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-control)] bg-primary px-3.5 text-xs font-semibold text-white hover:brightness-110 focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] cursor-pointer"
        >
          <MaterialIcon name="refresh" size={20} className="!text-[16px] !w-4 !h-4" />
          Retry
        </button>
      ) : null}
    </div>
  );
}

export function ChartSkeleton({
  kind = "area",
  size = "md",
  className,
}: {
  kind?: ChartSkeletonKind;
  size?: ChartSize;
  className?: string;
}) {
  const height = CHART_HEIGHTS[size];

  if (kind === "donut" || kind === "polar") {
    return (
      <div
        data-chart-state="loading"
        style={{ minHeight: height }}
        className={cn(
          "flex flex-col sm:flex-row items-center justify-center gap-6 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/25 p-4",
          className
        )}
      >
        <div className="relative h-36 w-36 shrink-0 rounded-full border-[14px] border-[var(--ea-surface-2)] animate-pulse flex items-center justify-center">
          <div className="h-8 w-16 rounded bg-[var(--ea-surface-2)]" />
        </div>
        <div className="w-full max-w-[200px] space-y-2.5">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="space-y-1">
              <div className="flex justify-between">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-3 w-10" />
              </div>
              <Skeleton className="h-1.5 w-full rounded-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (kind === "gauge") {
    return (
      <div
        data-chart-state="loading"
        style={{ minHeight: height }}
        className={cn(
          "flex flex-col items-center justify-center gap-4 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/25 p-4",
          className
        )}
      >
        <div className="h-28 w-28 rounded-full border-[10px] border-b-transparent border-[var(--ea-surface-2)] animate-pulse" />
        <div className="w-full space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-7 w-full rounded-[var(--radius-control)]" />
          ))}
        </div>
      </div>
    );
  }

  if (kind === "radar") {
    return (
      <div
        data-chart-state="loading"
        style={{ minHeight: height }}
        className={cn(
          "flex items-center justify-center rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/25 p-4",
          className
        )}
      >
        <svg viewBox="0 0 180 180" className="h-44 w-44 animate-pulse" aria-hidden="true">
          <polygon
            points="90,16 160,67 133,150 47,150 20,67"
            fill="none"
            stroke="var(--ea-border-strong)"
            strokeWidth="1.5"
          />
          <polygon
            points="90,44 134,76 118,128 62,128 46,76"
            fill="var(--ea-surface-2)"
            stroke="var(--ea-border)"
            strokeWidth="1.2"
          />
        </svg>
      </div>
    );
  }

  if (kind === "sankey") {
    return (
      <div
        data-chart-state="loading"
        style={{ minHeight: height }}
        className={cn(
          "flex items-center justify-between gap-6 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/25 p-5",
          className
        )}
      >
        <div className="space-y-4 w-20">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-8 w-full" />
        </div>
        <div className="flex-1 flex flex-col gap-4">
          <Skeleton className="h-3 w-full rounded-full" />
          <Skeleton className="h-3 w-full rounded-full" />
          <Skeleton className="h-3 w-full rounded-full" />
        </div>
        <div className="space-y-3 w-24">
          <Skeleton className="h-7 w-full" />
          <Skeleton className="h-7 w-full" />
          <Skeleton className="h-7 w-full" />
        </div>
      </div>
    );
  }

  if (kind === "bar" || kind === "waterfall") {
    return (
      <div
        data-chart-state="loading"
        style={{ minHeight: height }}
        className={cn(
          "relative flex flex-col justify-between rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/25 p-4",
          className
        )}
      >
        <div className="pointer-events-none absolute inset-4 flex flex-col justify-between opacity-50">
          {[0, 1, 2, 3].map((g) => (
            <div key={g} className="h-px w-full bg-[var(--ea-grid-line)]" />
          ))}
        </div>
        <div className="relative z-10 mt-auto flex items-end gap-3 h-[78%] pt-4 pl-8">
          {[62, 42, 78, 54, 48, 68].map((hPct, idx) => (
            <div
              key={idx}
              style={{ height: `${hPct}%` }}
              className="flex-1 rounded-t-[6px] bg-[var(--ea-surface-2)] animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  // Default: area or heatmap axis-hairline skeleton
  return (
    <div
      data-chart-state="loading"
      style={{ minHeight: height }}
      className={cn(
        "relative flex flex-col justify-between overflow-hidden rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/25 p-4",
        className
      )}
    >
      <div className="pointer-events-none absolute inset-4 left-12 flex flex-col justify-between">
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="h-px w-full bg-[var(--ea-grid-line)]" />
        ))}
      </div>
      <div className="relative z-10 flex h-full w-full items-center pl-10">
        <div className="h-[64%] w-full rounded-[var(--ea-radius-sm)] bg-[linear-gradient(180deg,var(--ea-surface-2),transparent)] animate-pulse" />
      </div>
    </div>
  );
}
