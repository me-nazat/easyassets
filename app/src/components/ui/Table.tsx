"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { INSTANT_TRANSITION, MOTION, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { MaterialIcon } from "./Icon";
import { PRESSABLE_TARGET, ROW_HOVER_TARGET } from "./motion-primitives";

export interface TableColumn<T> {
  key: string;
  header: string;
  align?: "left" | "right";
  render: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number;
  className?: string;
  isAction?: boolean;
}

export interface TableProps<T> {
  columns: ReadonlyArray<TableColumn<T>>;
  rows: ReadonlyArray<T>;
  getRowKey: (row: T, index: number) => string | number;
  isRowSelected?: (row: T) => boolean;
  isRowDisabled?: (row: T) => boolean;
  highlightedRowKey?: string | number | null;
  onRowClick?: (row: T) => void;
  loading?: boolean;
  loadingRows?: number;
  footer?: ReactNode;
  className?: string;
}

function isCellValueEmpty(node: ReactNode): boolean {
  return node === null || node === undefined || node === false || node === "";
}

export function Table<T>({
  columns,
  rows,
  getRowKey,
  isRowSelected,
  isRowDisabled,
  highlightedRowKey,
  onRowClick,
  loading = false,
  loadingRows = 5,
  footer,
  className,
}: TableProps<T>) {
  const { enabled } = useMotionSafe();
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [firstPaintDone, setFirstPaintDone] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setFirstPaintDone(true);
    }, MOTION.durationsMs.hero);
    return () => window.clearTimeout(id);
  }, []);

  const visibleColumns = useMemo(() => {
    if (rows.length === 0)
      return columns.filter((col) => col.header.trim().length > 0 || col.isAction);
    return columns.filter((col) => {
      const hasAnyValue = rows.some((row) => !isCellValueEmpty(col.render(row)));
      return hasAnyValue;
    });
  }, [columns, rows]);

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows;
    const col = visibleColumns.find((c) => c.key === sortKey);
    if (!col?.sortValue) return rows;
    const extractor = col.sortValue;
    return [...rows].sort((a, b) => {
      const av = extractor(a);
      const bv = extractor(b);
      if (typeof av === "number" && typeof bv === "number") {
        return sortDir === "asc" ? av - bv : bv - av;
      }
      return sortDir === "asc"
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
  }, [rows, visibleColumns, sortKey, sortDir]);

  function handleSort(key: string) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  const enableLayout = enabled && sortedRows.length <= 40;

  return (
    <div
      aria-busy={loading || undefined}
      className={cn(
        "ea-paper ea-foil-border w-full max-w-full min-w-0 rounded-[var(--ea-radius-lg)] overflow-hidden",
        className
      )}
    >
      <div data-lenis-prevent className="overflow-x-auto max-h-[640px]">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="sticky top-0 z-10 bg-[var(--ea-surface-2)] border-b border-[var(--ea-gold-border)]/45">
            <tr>
              {visibleColumns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={cn(
                    "px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ea-ink-muted)] whitespace-nowrap",
                    col.align === "right" ? "text-right" : "text-left",
                    col.className
                  )}
                >
                  {col.sortValue ? (
                    <button
                      type="button"
                      onClick={() => handleSort(col.key)}
                      className={cn(
                        "ea-focus-outline inline-flex items-center gap-1 font-semibold uppercase tracking-[0.14em] rounded-[var(--ea-radius-sm)] px-1 -mx-1 py-0.5 transition-colors duration-[var(--duration-hover)] cursor-pointer",
                        "hover:text-[var(--ea-primary-text)] active:scale-[0.98]",
                        col.align === "right" ? "justify-end" : "justify-start"
                      )}
                    >
                      <span>{col.header}</span>
                      {sortKey === col.key ? (
                        <MaterialIcon
                          name={sortDir === "asc" ? "keyboard_arrow_up" : "keyboard_arrow_down"}
                          size={20}
                          className="!text-[16px] !w-4 !h-4 text-[var(--ea-primary-text)]"
                        />
                      ) : null}
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--ea-divider)]">
            {loading ? (
              Array.from({ length: loadingRows }, (_, rowIdx) => (
                <tr key={`skeleton-${rowIdx}`} aria-hidden="true">
                  {visibleColumns.map((col, colIdx) => (
                    <td
                      key={`${col.key}-${colIdx}`}
                      className={cn(
                        "px-4 py-3.5",
                        col.align === "right" ? "text-right" : "text-left",
                        col.className
                      )}
                    >
                      <div
                        className={cn(
                          "h-4 rounded-[var(--ea-radius-sm)] ea-skeleton",
                          col.align === "right" ? "ml-auto w-20" : colIdx === 0 ? "w-36" : "w-24"
                        )}
                      />
                    </td>
                  ))}
                </tr>
              ))
            ) : (
            <AnimatePresence initial={false}>
              {sortedRows.map((row, idx) => {
                const rowKey = getRowKey(row, idx);
                const selected = Boolean(isRowSelected?.(row));
                const rowDisabled = Boolean(isRowDisabled?.(row));
                const isFlashing = highlightedRowKey !== undefined && highlightedRowKey !== null && rowKey === highlightedRowKey;
                const shouldStagger =
                  enabled && !firstPaintDone && idx < MOTION.stagger.maxRowStagger;

                return (
                  <motion.tr
                    key={rowKey}
                    layout={enableLayout ? "position" : false}
                    data-selected={selected ? "true" : undefined}
                    data-flashing={isFlashing ? "true" : undefined}
                    aria-disabled={rowDisabled || undefined}
                    initial={shouldStagger ? { opacity: 0, y: 8 } : false}
                    animate={{
                      opacity: rowDisabled ? 0.5 : 1,
                      y: 0,
                      transition: shouldStagger
                        ? {
                          duration: MOTION.durations.small,
                          delay: idx * MOTION.stagger.fast,
                          ease: MOTION.easings.emphasized,
                        }
                        : INSTANT_TRANSITION,
                    }}
                    exit={
                      enabled
                        ? {
                          opacity: 0,
                          scaleY: 0.88,
                          transition: {
                            duration: MOTION.durations.collapse,
                            ease: MOTION.easings.emphasized,
                          },
                        }
                        : { opacity: 0, transition: INSTANT_TRANSITION }
                    }
                    whileHover={
                      enabled && onRowClick && !rowDisabled
                        ? ROW_HOVER_TARGET
                        : undefined
                    }
                    whileTap={
                      enabled && onRowClick && !rowDisabled
                        ? PRESSABLE_TARGET
                        : undefined
                    }
                    onClick={onRowClick && !rowDisabled ? () => onRowClick(row) : undefined}
                    tabIndex={onRowClick && !rowDisabled ? 0 : undefined}
                    onKeyDown={
                      onRowClick && !rowDisabled
                        ? (e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onRowClick(row);
                          }
                        }
                        : undefined
                    }
                    className={cn(
                      "group relative origin-top transition-colors duration-[var(--duration-hover)]",
                      rowDisabled
                        ? "opacity-50 pointer-events-none cursor-not-allowed"
                        : selected
                          ? "bg-[var(--ea-gold-soft)] hover:bg-[var(--ea-gold-soft)]"
                          : "even:bg-[var(--ea-surface-2)]/35 hover:bg-[var(--ea-gold-soft)]/55 active:bg-[var(--ea-gold-soft)]",
                      !rowDisabled &&
                        "focus-within:bg-[var(--ea-surface-hover)]/50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-focus)] focus-visible:bg-[var(--ea-gold-soft)]/50",
                      onRowClick && !rowDisabled && "cursor-pointer"
                    )}
                  >
                    {visibleColumns.map((col, colIdx) => {
                      const isActionsCol = col.isAction || col.key === "actions";
                      const isFirstCol = colIdx === 0;
                      const isLastCol = colIdx === visibleColumns.length - 1;
                      return (
                        <td
                          key={col.key}
                          className={cn(
                            "relative px-4 py-3.5 text-sm text-[var(--ea-ink)]",
                            col.align === "right" ? "text-right tabular-nums" : "text-left",
                            isActionsCol &&
                            "opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 transition-opacity duration-[var(--duration-hover)]",
                            col.className
                          )}
                        >
                          {isFlashing ? (
                            <span
                              aria-hidden="true"
                              className={cn(
                                "pointer-events-none absolute inset-0 border-y border-[var(--ea-gold)] ea-row-flash-bar",
                                isFirstCol && "border-l rounded-l-[var(--radius-control)]",
                                isLastCol && "border-r rounded-r-[var(--radius-control)]"
                              )}
                            />
                          ) : null}
                          {isFirstCol ? (
                            <span
                              aria-hidden="true"
                              className={cn(
                                "pointer-events-none absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[var(--ea-gold)] transition-opacity duration-[var(--duration-hover)]",
                                selected ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
                              )}
                            />
                          ) : null}
                          {col.render(row)}
                        </td>
                      );
                    })}
                  </motion.tr>
                );
              })}
            </AnimatePresence>
            )}
          </tbody>
        </table>
      </div>
      {footer ? (
        <div className="border-t border-[var(--ea-divider)] bg-[var(--ea-surface-sunken)]/75 px-4 py-2.5 text-xs text-[var(--ea-ink-muted)]">
          {footer}
        </div>
      ) : null}
    </div>
  );
}
