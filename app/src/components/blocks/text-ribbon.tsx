import en from "@/locales/en.json";
import { cn } from "@/lib/utils";

export interface TextRibbonBlockProps {
  text?: string;
  secondaryText?: string;
  tone?: "primary" | "emerald" | "amber" | "neutral";
  skewed?: boolean;
  className?: string;
}

const TONE_MAP: Record<NonNullable<TextRibbonBlockProps["tone"]>, string> = {
  primary: "border-primary/25 bg-primary/10 text-[var(--ea-primary-text)]",
  emerald: "border-accent-emerald/25 bg-accent-emerald/10 text-[var(--ea-emerald-text)]",
  amber: "border-accent-amber/30 bg-accent-amber/10 text-[var(--ea-amber-text)]",
  neutral: "border-[var(--ea-border-strong)] bg-[var(--ea-surface-2)] text-[var(--ea-ink)]",
};

export function TextRibbonBlock({
  text = en.blocks.ribbonText,
  secondaryText = "Zero external telemetry · Local-ready SQLite & Turso sync",
  tone = "primary",
  skewed = false,
  className,
}: TextRibbonBlockProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 rounded-[var(--ea-radius-md)] border px-4 py-2.5",
        skewed ? "-rotate-1" : "",
        TONE_MAP[tone],
        className
      )}
    >
      <span className="font-heading text-xs font-bold uppercase tracking-widest">
        {text}
      </span>
      {secondaryText ? (
        <span className="text-xs font-medium text-[var(--ea-ink-secondary)]">
          {secondaryText}
        </span>
      ) : null}
    </div>
  );
}
