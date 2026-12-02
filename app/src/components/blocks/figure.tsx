"use client";

import type { ReactNode } from "react";
import { StatCard } from "@/components/ui/StatCard";
import type { BadgeTone } from "@/components/ui/Badge";

export interface FigureBlockProps {
  label?: string;
  value?: number;
  currency?: string;
  prefix?: string;
  suffix?: string;
  delta?: string;
  deltaTone?: BadgeTone;
  hint?: string;
  sparkline?: ReadonlyArray<number>;
  sparklineTone?: "primary" | "emerald" | "rose" | "amber";
  featured?: boolean;
  compact?: boolean;
  icon?: ReactNode;
  className?: string;
  onClick?: () => void;
}

const DEFAULT_SPARKLINE = [118000, 121500, 119800, 126400, 134000, 142800];

export function FigureBlock({
  label = "Liquid Savings Balance",
  value = 142800,
  currency = "BDT",
  prefix,
  suffix,
  delta = "+12.4% vs Oct",
  deltaTone = "emerald",
  hint = "Combined City Bank & bKash ready balance",
  sparkline = DEFAULT_SPARKLINE,
  sparklineTone = "emerald",
  featured = false,
  compact = false,
  icon,
  className,
  onClick,
}: FigureBlockProps) {
  return (
    <StatCard
      label={label}
      value={value}
      currency={prefix || suffix ? undefined : currency}
      prefix={prefix}
      suffix={suffix}
      delta={delta}
      deltaTone={deltaTone}
      hint={hint}
      sparkline={sparkline}
      sparklineTone={sparklineTone}
      featured={featured}
      compact={compact}
      icon={icon}
      interactive={Boolean(onClick)}
      onClick={onClick}
      className={className}
    />
  );
}
