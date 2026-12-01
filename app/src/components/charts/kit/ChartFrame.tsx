"use client";

import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { EmptyIllustrationKind } from "@/components/illustrations";
import { MaterialIcon } from "@/components/ui/Icon";
import {
  CHART_HEIGHTS,
  ChartEmptyState,
  ChartErrorState,
  ChartSkeleton,
  type ChartSize,
  type ChartSkeletonKind,
} from "./states";

export interface ChartDataTableFallback {
  caption: string;
  headers: ReadonlyArray<string>;
  rows: ReadonlyArray<ReadonlyArray<string | number>>;
}

export interface ChartFrameProps {
  size?: ChartSize;
  height?: number;
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  legend?: ReactNode;
  loading?: boolean;
  error?: string;
  isEmpty?: boolean;
  onRetry?: () => void;
  skeletonKind?: ChartSkeletonKind;
  emptyIllustration?: EmptyIllustrationKind;
  emptyTitle?: string;
  emptyHint?: string;
  emptyAction?: ReactNode;
  emptyActionLabel?: string;
  emptyActionHref?: string;
  onEmptyAction?: () => void;
  ariaLabel?: string;
  dataTable?: ChartDataTableFallback;
  children: ReactNode;
  className?: string;
}

/**
 * Uniform container for all charts & SVG diagrams enforcing the 4-state contract:
 * `loading | empty | error | ready`, consistent responsive heights (sm 180 / md 240 / lg 320),
 * accessible summary labelling, and optional toggleable/SR data-table fallback.
 */
export function ChartFrame({
  size = "md",
  height,
  title,
  subtitle,
  actions,
  legend,
  loading = false,
  error,
  isEmpty = false,
  onRetry,
  skeletonKind = "area",
  emptyIllustration = "networth",
  emptyTitle = "No chart telemetry yet",
  emptyHint = "Record activity in the selected window to populate this visualization.",
  emptyAction,
  emptyActionLabel,
  emptyActionHref,
  onEmptyAction,
  ariaLabel,
  dataTable,
  children,
  className,
}: ChartFrameProps) {
  const [showTable, setShowTable] = useState(false);
  const tableId = useId();
  const plotHeight = height ?? CHART_HEIGHTS[size];

  const status: "loading" | "error" | "empty" | "ready" = loading
    ? "loading"
    : error
      ? "error"
      : isEmpty
        ? "empty"
        : "ready";

  const showHeader = Boolean(title || subtitle || actions || (dataTable && status === "ready"));

  return (
    <figure
      className={cn("w-full min-w-0 max-w-full space-y-3", className)}
      aria-label={ariaLabel || title || "Financial visualization"}
      data-chart-state={status}
    >
      {showHeader ? (
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            {title ? (
              <figcaption className="font-heading text-sm font-semibold text-[var(--ea-ink)]">
                {title}
              </figcaption>
            ) : null}
            {subtitle ? (
              <p className="text-xs text-[var(--ea-ink-muted)] mt-0.5">{subtitle}</p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {actions}
            {dataTable && status === "ready" ? (
              <button
                type="button"
                onClick={() => setShowTable((prev) => !prev)}
                aria-expanded={showTable}
                className="ea-focus-outline inline-flex h-7 items-center gap-1 rounded-[var(--radius-pill)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/70 px-2.5 text-[11px] font-semibold text-[var(--ea-ink-secondary)] hover:border-[var(--ea-border-interactive)] hover:text-[var(--ea-ink)] cursor-pointer transition-colors duration-[var(--duration-hover)]"
              >
                <MaterialIcon name="table_chart" size={20} className="!text-[14px] !w-3.5 !h-3.5" />
                <span>{showTable ? "Chart view" : "Table"}</span>
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {status === "ready" && legend ? <div>{legend}</div> : null}

      {status === "loading" ? (
        <ChartSkeleton kind={skeletonKind} size={size} />
      ) : status === "error" ? (
        <ChartErrorState message={error} onRetry={onRetry} size={size} />
      ) : status === "empty" ? (
        <ChartEmptyState
          illustration={emptyIllustration}
          title={emptyTitle}
          hint={emptyHint}
          action={emptyAction}
          actionLabel={emptyActionLabel}
          actionHref={emptyActionHref}
          onAction={onEmptyAction}
          size={size}
        />
      ) : showTable && dataTable ? (
        <div className="overflow-x-auto rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/35">
          <table className="w-full border-collapse text-left text-xs">
            <caption className="sr-only">{dataTable.caption}</caption>
            <thead className="border-b border-[var(--ea-border)] bg-[var(--ea-surface-2)]/75 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ea-ink-muted)]">
              <tr>
                {dataTable.headers.map((h) => (
                  <th key={h} scope="col" className="px-3 py-2 whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ea-divider)] tabular-nums text-[var(--ea-ink)]">
              {dataTable.rows.map((row, idx) => (
                <tr key={idx}>
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-3 py-2 whitespace-nowrap">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          role="img"
          aria-label={ariaLabel || title || "Financial visualization"}
          aria-details={dataTable ? tableId : undefined}
          tabIndex={0}
          className="w-full min-w-0 rounded-[var(--ea-radius-md)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]"
          style={{ minHeight: plotHeight }}
        >
          {children}
        </div>
      )}

      {/* Always keep screen-reader accessible table fallback inside a block sr-only wrapper so display:table never widens mobile layout */}
      {status === "ready" && !showTable && dataTable ? (
        <div id={tableId} className="sr-only">
          <table>
            <caption>{dataTable.caption}</caption>
            <thead>
              <tr>
                {dataTable.headers.map((h) => (
                  <th key={h} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dataTable.rows.map((row, idx) => (
                <tr key={idx}>
                  {row.map((cell, cIdx) => (
                    <td key={cIdx}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </figure>
  );
}
