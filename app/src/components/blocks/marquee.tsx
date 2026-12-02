"use client";

import type { ReactNode } from "react";
import { Marquee } from "@/components/ui/Marquee";

export interface MarqueeBlockProps {
  badges?: ReadonlyArray<string>;
  speedSeconds?: number;
  customItems?: ReadonlyArray<ReactNode>;
  className?: string;
}

const DEFAULT_BADGES = [
  "BDT Native (৳)",
  "bKash & Nagad Aware",
  "WebAuthn Passkeys",
  "Zero Spreadsheet Formulas",
  "Tour Split Settlement",
  "100% Privacy Toggle",
];

export function MarqueeBlock({
  badges = DEFAULT_BADGES,
  speedSeconds = 26,
  customItems,
  className,
}: MarqueeBlockProps) {
  const items =
    customItems ??
    badges.map((badge, idx) => (
      <span
        key={`${badge}-${idx}`}
        className="inline-flex items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--ea-border-strong)] bg-[var(--ea-surface-2)] px-4 py-1.5 text-xs font-semibold text-[var(--ea-ink-secondary)]"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-accent-emerald" aria-hidden="true" />
        {badge}
      </span>
    ));

  return <Marquee items={items} speedSeconds={speedSeconds} className={className} />;
}
