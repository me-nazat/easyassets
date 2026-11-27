"use client";

import { useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { MaterialIcon } from "./Icon";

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
  onRowClick?: (row: T) => void;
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
  onRowClick,
  footer,
  className,
}: TableProps<T>) {
  const { enabled } = useMotionSafe();
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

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
      className={cn(
        "ea-surface w-full max-w-full min-w-0 rounded-[var(--ea-radius-lg)] overflow-hidden",
        className
      )}
    >
      <div className="overflow-x-auto max-h-[640px]">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="sticky top-0 z-10 backdrop-blur-md bg-[var(--ea-surface-2)]/85 border-b border-[var(--ea-border)]">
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
                        "inline-flex items-center gap-1 font-semibold uppercase tracking-[0.14em] rounded-[var(--ea-radius-sm)] px-1 -mx-1 py-0.5 transition-colors duration-150 cursor-pointer",
                        "hover:text-[var(--ea-ink)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]",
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
            <AnimatePresence initial={false}>
              {sortedRows.map((row, idx) => {
                const rowKey = getRowKey(row, idx);
                const selected = Boolean(isRowSelected?.(row));
                const shouldStagger = enabled && idx < MOTION.stagger.maxRowStagger;

                return (
                  <motion.tr
                    key={rowKey}
                    layout={enableLayout ? "position" : false}
                    data-selected={selected ? "true" : undefined}
                    initial={shouldStagger ? { opacity: 0, y: 8 } : false}
                    animate={{
                      opacity: 1,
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
                            duration: MOTION.durations.exitStandard,
                            ease: MOTION.easings.standard,
                          },
                        }
                        : { opacity: 0, transition: INSTANT_TRANSITION }
                    }
                    whileTap={
                      enabled && onRowClick
                        ? { scale: 0.997, transition: SPRINGS.snappy }
                        : undefined
                    }
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    tabIndex={onRowClick ? 0 : undefined}
                    onKeyDown={
                      onRowClick
                        ? (e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onRowClick(row);
                          }
                        }
                        : undefined
                    }
                    className={cn(
                      "group relative transition-colors duration-150 origin-top",
                      selected
                        ? "bg-primary/[0.09] hover:bg-primary/[0.13]"
                        : "even:bg-[var(--ea-surface-2)]/30 hover:bg-[var(--ea-surface-hover)]/65 active:bg-primary/10",
                      "focus-within:bg-[var(--ea-surface-hover)]/50",
                      "focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]",
                      onRowClick && "cursor-pointer"
                    )}
                  >
                    {visibleColumns.map((col, colIdx) => {
                      const isActionsCol = col.isAction || col.key === "actions";
                      return (
                        <td
                          key={col.key}
                          className={cn(
                            "px-4 py-3.5 text-sm text-[var(--ea-ink)]",
                            colIdx === 0 && "relative",
                            col.align === "right" ? "text-right tabular-nums" : "text-left",
                            isActionsCol &&
                            "opacity-100 md:translate-x-2 md:opacity-0 md:group-hover:translate-x-0 md:group-hover:opacity-100 md:group-focus-within:translate-x-0 md:group-focus-within:opacity-100 transition-[opacity,transform] duration-150",
                            col.className
                          )}
                        >
                          {colIdx === 0 ? (
                            <span
                              aria-hidden="true"
                              className={cn(
                                "pointer-events-none absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[var(--color-primary)] origin-center transition-transform duration-150",
                                selected ? "scale-y-100" : "scale-y-0 group-hover:scale-y-100 group-focus-within:scale-y-100"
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
          </tbody>
        </table>
      </div>
      {footer ? (
        <div className="border-t border-[var(--ea-divider)] bg-[var(--ea-surface-2)]/40 px-4 py-2.5 text-xs text-[var(--ea-ink-muted)]">
          {footer}
        </div>
      ) : null}
    </div>
  );
}
