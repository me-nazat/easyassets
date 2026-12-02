import type { BlockMeta } from "@/blocks/types";
import type { RowsBlockProps } from "./rows";

const DEFAULT_ROWS = [
  { id: "r1", title: "Monthly Software Retainer", category: "Salary / Client", date: "Dec 01", amount: 145000, type: "income" as const, account: "City Bank" },
  { id: "r2", title: "Dhanmondi Flat Rent", category: "Housing", date: "Dec 02", amount: 28000, type: "expense" as const, account: "City Bank" },
  { id: "r3", title: "Shwapno Superstore", category: "Groceries & Bazar", date: "Dec 03", amount: 4250, type: "expense" as const, account: "bKash" },
  { id: "r4", title: "DESCO Prepaid Recharge", category: "Utilities", date: "Dec 04", amount: 2400, type: "expense" as const, account: "bKash" },
];

export const rowsMeta: BlockMeta<RowsBlockProps> = {
  id: "rows",
  name: "Rows",
  category: "data",
  summary: "Sortable financial entry table formatted for BDT amounts, categories, and account badges.",
  status: "live",
  frame: "panel",
  since: "1.0.0",
  keywords: ["rows", "table", "ledger", "transactions", "list"],
  props: [
    { kind: "json", name: "rows", default: DEFAULT_ROWS, label: "Ledger rows JSON" },
    { kind: "string", name: "emptyTitle", default: "No ledger rows match this filter", label: "Empty copy" },
  ],
  defaultProps: {
    rows: DEFAULT_ROWS,
    emptyTitle: "No ledger rows match this filter",
  },
  example: {
    rows: DEFAULT_ROWS.slice(0, 3),
    emptyTitle: "No matching entries in selected date window",
  },
};
