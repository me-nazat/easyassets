import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface GridTile {
  id: string;
  label: string;
  value: string;
  hint?: string;
}

export interface GridBlockProps {
  columns?: 2 | 3 | 4;
  items?: ReadonlyArray<GridTile>;
  className?: string;
  children?: ReactNode;
}

const DEFAULT_ITEMS: GridTile[] = [
  { id: "nw", label: "Net Worth", value: "৳12,48,000", hint: "+6.4% MoM" },
  { id: "save", label: "Savings Rate", value: "38.2%", hint: "Above 30% floor" },
  { id: "runway", label: "Cash Runway", value: "7.4 mo", hint: "At ৳62k burn/mo" },
  { id: "debt", label: "Debt Ratio", value: "4.1%", hint: "Card clears 28th" },
];

const COL_CLASSES: Record<2 | 3 | 4, string> = {
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4",
};

export function GridBlock({
  columns = 4,
  items = DEFAULT_ITEMS,
  className,
  children,
}: GridBlockProps) {
  return (
    <div className={cn("grid gap-4", COL_CLASSES[columns], className)}>
      {children ??
        items.map((item) => (
          <div
            key={item.id}
            className="ea-surface rounded-[var(--ea-radius-lg)] p-4 space-y-1.5"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ea-ink-muted)]">
              {item.label}
            </p>
            <p className="font-heading text-xl font-bold text-[var(--ea-ink)] tabular-nums">
              {item.value}
            </p>
            {item.hint ? (
              <p className="text-xs text-[var(--ea-emerald-text)]">{item.hint}</p>
            ) : null}
          </div>
        ))}
    </div>
  );
}
