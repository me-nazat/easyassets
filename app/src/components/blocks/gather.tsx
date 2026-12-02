import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { cn } from "@/lib/utils";

export interface GatherSource {
  label: string;
  amount: string;
}

export interface GatherBlockProps {
  title?: string;
  sources?: ReadonlyArray<GatherSource>;
  totalLabel?: string;
  totalValue?: string;
  className?: string;
}

const DEFAULT_SOURCES: GatherSource[] = [
  { label: "City Bank Checking", amount: "৳1,42,800" },
  { label: "bKash Wallet", amount: "৳18,450" },
  { label: "Nagad Everyday", amount: "৳9,200" },
];

export function GatherBlock({
  title = "Consolidated Liquidity Inputs",
  sources = DEFAULT_SOURCES,
  totalLabel = "Total Liquid Ready",
  totalValue = "৳1,70,450",
  className,
}: GatherBlockProps) {
  return (
    <div className={cn("ea-surface rounded-[var(--ea-radius-lg)] p-5 space-y-4", className)}>
      {title ? (
        <p className="text-xs font-bold uppercase tracking-widest text-[var(--ea-ink-muted)]">
          {title}
        </p>
      ) : null}
      <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr] md:items-center">
        <div className="space-y-2">
          {sources.map((src) => (
            <div
              key={src.label}
              className="flex items-center justify-between gap-2 rounded-[var(--ea-radius-sm)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] px-3 py-2 text-xs"
            >
              <span className="truncate font-medium text-[var(--ea-ink-secondary)]">
                {src.label}
              </span>
              <span className="font-mono font-semibold text-[var(--ea-ink)]">{src.amount}</span>
            </div>
          ))}
        </div>

        <div className="flex justify-center text-[var(--ea-primary-text)]" aria-hidden="true">
          <ArrowRightIcon className="h-5 w-5 rotate-90 md:rotate-0" />
        </div>

        <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border-interactive)] bg-primary/5 p-4 text-center md:text-left">
          <p className="text-xs font-semibold text-[var(--ea-ink-muted)]">{totalLabel}</p>
          <p className="mt-1 font-heading text-2xl font-bold text-[var(--ea-ink)] tabular-nums">
            {totalValue}
          </p>
        </div>
      </div>
    </div>
  );
}
