import en from "@/locales/en.json";
import { cn } from "@/lib/utils";

export interface MeasureTick {
  label: string;
  pct: number;
}

export interface MeasureBlockProps {
  label?: string;
  valueLabel?: string;
  deltaLabel?: string;
  percent?: number;
  ticks?: ReadonlyArray<MeasureTick>;
  className?: string;
}

const DEFAULT_TICKS: MeasureTick[] = [
  { label: "0%", pct: 0 },
  { label: "Caution 75%", pct: 75 },
  { label: "Cap 100%", pct: 100 },
];

export function MeasureBlock({
  label = en.blocks.measureLabel,
  valueLabel = "৳8,42,000",
  deltaLabel = en.blocks.measureDelta,
  percent = 68,
  ticks = DEFAULT_TICKS,
  className,
}: MeasureBlockProps) {
  const clamped = Math.min(100, Math.max(0, percent));

  return (
    <div className={cn("ea-surface rounded-[var(--ea-radius-lg)] p-5 space-y-3", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ea-ink-muted)]">
            {label}
          </p>
          <p className="font-heading text-2xl font-bold text-[var(--ea-ink)] tabular-nums">
            {valueLabel}
          </p>
        </div>
        {deltaLabel ? (
          <span className="rounded-[var(--radius-pill)] bg-accent-emerald/10 px-2.5 py-1 text-xs font-semibold text-[var(--ea-emerald-text)]">
            {deltaLabel}
          </span>
        ) : null}
      </div>

      <div className="space-y-2">
        <div
          role="meter"
          aria-valuenow={clamped}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={label}
          className="relative h-3 w-full overflow-hidden rounded-full border border-[var(--ea-border)] bg-[var(--ea-surface-2)]"
        >
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${clamped}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[length:var(--text-caption)] text-[var(--ea-ink-muted)]">
          {ticks.map((tick) => (
            <span key={tick.label} className="font-mono">
              {tick.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
