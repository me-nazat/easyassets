"use client";

import { motion } from "framer-motion";
import { INSTANT_TRANSITION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { useInViewOnce } from "@/components/motion/useInViewOnce";
import { cn } from "@/lib/utils";

export interface MelodyNote {
  label: string;
  value: string;
  tone?: "primary" | "emerald" | "amber";
}

export interface MelodyBlockProps {
  title?: string;
  notes?: ReadonlyArray<MelodyNote>;
  className?: string;
}

const DEFAULT_NOTES: MelodyNote[] = [
  { label: "Payday", value: "1st · +৳1,45,000", tone: "emerald" },
  { label: "Housing", value: "3rd · -৳28,000", tone: "primary" },
  { label: "Utility DPS", value: "10th · -৳12,000", tone: "amber" },
  { label: "Reserve Surge", value: "25th · +৳34,500", tone: "emerald" },
];

const DOT_TONES: Record<NonNullable<MelodyNote["tone"]>, string> = {
  primary: "bg-primary",
  emerald: "bg-accent-emerald",
  amber: "bg-accent-amber",
};

export function MelodyBlock({
  title = "Monthly Cash Cadence",
  notes = DEFAULT_NOTES,
  className,
}: MelodyBlockProps) {
  const { enabled } = useMotionSafe();
  const { ref, inView } = useInViewOnce();

  return (
    <div ref={ref} className={cn("ea-surface rounded-[var(--ea-radius-lg)] p-5 space-y-3", className)}>
      {title ? (
        <p className="text-xs font-bold uppercase tracking-widest text-[var(--ea-ink-muted)]">
          {title}
        </p>
      ) : null}
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {notes.map((note, idx) => (
          <motion.div
            key={`${note.label}-${idx}`}
            initial={enabled ? { opacity: 0, y: 10 } : false}
            animate={
              !enabled
                ? undefined
                : inView
                  ? { opacity: 1, y: 0 }
                  : { opacity: 0, y: 10 }
            }
            whileHover={enabled ? { y: -2 } : undefined}
            whileTap={enabled ? { scale: 0.99 } : undefined}
            transition={
              enabled
                ? { ...SPRINGS.snappy, delay: Math.min(idx * 0.05, 0.2) }
                : INSTANT_TRANSITION
            }
            className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] p-3"
          >
            <div className="flex items-center gap-2">
              <span
                className={cn("h-2 w-2 rounded-full", DOT_TONES[note.tone ?? "primary"])}
                aria-hidden="true"
              />
              <span className="text-xs font-semibold text-[var(--ea-ink-secondary)]">
                {note.label}
              </span>
            </div>
            <p className="mt-1.5 font-mono text-sm font-bold text-[var(--ea-ink)]">
              {note.value}
            </p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
