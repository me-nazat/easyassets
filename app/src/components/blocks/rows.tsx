"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Table, type TableColumn } from "@/components/ui/Table";
import { Badge, type BadgeTone } from "@/components/ui/Badge";

export interface LedgerRowItem {
  id: string;
  title: string;
  category: string;
  date: string;
  amount: number;
  type: "expense" | "income";
  account?: string;
}

export interface RowsBlockProps {
  rows?: ReadonlyArray<LedgerRowItem>;
  emptyTitle?: string;
  className?: string;
  onRowClick?: (row: LedgerRowItem) => void;
  renderRowAction?: (row: LedgerRowItem) => ReactNode;
}

const DEFAULT_ROWS: LedgerRowItem[] = [
  { id: "r1", title: "Monthly Software Retainer", category: "Salary / Client", date: "Dec 01", amount: 145000, type: "income", account: "City Bank" },
  { id: "r2", title: "Dhanmondi Flat Rent", category: "Housing", date: "Dec 02", amount: 28000, type: "expense", account: "City Bank" },
  { id: "r3", title: "Shwapno Superstore", category: "Groceries & Bazar", date: "Dec 03", amount: 4250, type: "expense", account: "bKash" },
  { id: "r4", title: "DESCO Prepaid Recharge", category: "Utilities", date: "Dec 04", amount: 2400, type: "expense", account: "bKash" },
];

export function RowsBlock({
  rows = DEFAULT_ROWS,
  emptyTitle = "No ledger rows match this filter",
  className,
  onRowClick,
  renderRowAction,
}: RowsBlockProps) {
  const columns: TableColumn<LedgerRowItem>[] = [
    {
      key: "title",
      header: "Entry",
      sortValue: (row) => row.title,
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-[var(--ea-ink)]">{row.title}</p>
          {row.account ? (
            <p className="text-[length:var(--text-caption)] text-[var(--ea-ink-muted)]">
              {row.account}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: "category",
      header: "Category",
      sortValue: (row) => row.category,
      render: (row) => {
        const tone: BadgeTone = row.type === "income" ? "emerald" : "neutral";
        return <Badge tone={tone}>{row.category}</Badge>;
      },
    },
    {
      key: "date",
      header: "Date",
      sortValue: (row) => row.date,
      render: (row) => <span className="font-mono text-xs text-[var(--ea-ink-muted)]">{row.date}</span>,
    },
    {
      key: "amount",
      header: "Amount (BDT)",
      align: "right",
      sortValue: (row) => row.amount,
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-2">
          <span
            className={cn(
              "font-mono font-semibold tabular-nums",
              row.type === "income"
                ? "text-[var(--ea-emerald-text)]"
                : "text-[var(--ea-ink)]"
            )}
          >
            {row.type === "income" ? "+" : "-"}৳{Math.abs(row.amount).toLocaleString()}
          </span>
          {renderRowAction ? renderRowAction(row) : null}
        </div>
      ),
    },
  ];

  if (rows.length === 0) {
    return (
      <div className={cn("ea-surface rounded-[var(--ea-radius-lg)] py-8 text-center text-sm text-[var(--ea-ink-muted)]", className)}>
        {emptyTitle}
      </div>
    );
  }

  return (
    <Table<LedgerRowItem>
      rows={rows}
      columns={columns}
      getRowKey={(row) => row.id}
      onRowClick={onRowClick}
      className={className}
    />
  );
}
