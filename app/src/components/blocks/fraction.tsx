import en from "@/locales/en.json";
import { cn } from "@/lib/utils";
import { ProgressBar } from "@/components/ui/ProgressBar";

export interface FractionBlockProps {
  label?: string;
  numerator?: number;
  denominator?: number;
  unitPrefix?: string;
  caption?: string;
  className?: string;
}

export function FractionBlock({
  label = en.blocks.fractionLabel,
  numerator = 385000,
  denominator = 500000,
  unitPrefix = "৳",
  caption = "Emergency Fund target locked for Dhaka Q4 readiness",
  className,
}: FractionBlockProps) {
  const safeDenom = Math.max(1, denominator);
  const ratioPct = Math.round((numerator / safeDenom) * 100);
  const remaining = Math.max(0, safeDenom - numerator);

  return (
    <div className={cn("ea-surface rounded-[var(--ea-radius-lg)] p-5 space-y-3", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-semibold text-[var(--ea-ink)]">{label}</p>
        <p className="font-mono text-xs text-[var(--ea-ink-muted)]">
          <strong className="text-base text-[var(--ea-ink)]">
            {unitPrefix}
            {numerator.toLocaleString()}
          </strong>{" "}
          / {unitPrefix}
          {denominator.toLocaleString()} ({ratioPct}%)
        </p>
      </div>
      <ProgressBar value={numerator} max={safeDenom} tone="primary" />
      <div className="flex items-center justify-between text-xs text-[var(--ea-ink-muted)]">
        <span>{caption}</span>
        <span className="font-mono font-medium text-[var(--ea-emerald-text)]">
          {unitPrefix}
          {remaining.toLocaleString()} left
        </span>
      </div>
    </div>
  );
}
