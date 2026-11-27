"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { riseIn, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { Sparkline } from "@/components/charts/Sparkline";
import { AnimatedCounter } from "./AnimatedCounter";
import { Badge, type BadgeTone } from "./Badge";
import { type CardTier } from "./Card";
import { AppIcon } from "./Icon";
import { useTactileProps } from "./motion-primitives";

export interface StatCardProps {
  label: string;
  value: number;
  currency?: string;
  prefix?: string;
  suffix?: string;
  delta?: string;
  deltaTone?: BadgeTone;
  hint?: string;
  icon?: ReactNode;
  iconTone?: BadgeTone;
  sparkline?: ReadonlyArray<number>;
  sparklineTone?: "primary" | "emerald" | "rose" | "amber";
  tier?: CardTier;
  featured?: boolean;
  /** Only set interactive or provide onClick when the card navigates or opens a detail view */
  interactive?: boolean;
  onClick?: () => void;
  className?: string;
}

const ICON_TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-[var(--ea-surface-2)] text-[var(--ea-ink-secondary)] border-[var(--ea-border)]",
  primary: "bg-primary/12 text-[var(--ea-primary-text)] border-primary/25",
  emerald: "bg-accent-emerald/12 text-[var(--ea-emerald-text)] border-accent-emerald/25",
  amber: "bg-accent-amber/12 text-[var(--ea-amber-text)] border-accent-amber/30",
  rose: "bg-accent-rose/12 text-[var(--ea-rose-text)] border-accent-rose/25",
};

function deltaArrowName(delta: string, tone: BadgeTone): string {
  const trimmed = delta.trim();
  if (trimmed.startsWith("-") || tone === "rose") return "trending_down";
  if (trimmed.startsWith("+") || tone === "emerald") return "trending_up";
  return "arrow_forward";
}

export function StatCard({
  label,
  value,
  currency,
  prefix,
  suffix,
  delta,
  deltaTone = "emerald",
  hint,
  icon,
  iconTone,
  sparkline,
  sparklineTone = "primary",
  tier,
  featured = false,
  interactive = false,
  onClick,
  className,
}: StatCardProps) {
  const { enabled, variants } = useMotionSafe();
  const isInteractive = Boolean(interactive || onClick);
  const tactileProps = useTactileProps(isInteractive ? "interactiveCard" : "staticCard");

  const resolvedTier: CardTier = tier ?? (featured ? "hero" : "standard");
  const resolvedIconTone: BadgeTone =
    iconTone ??
    (sparklineTone === "rose"
      ? "rose"
      : sparklineTone === "emerald"
        ? "emerald"
        : sparklineTone === "amber"
          ? "amber"
          : deltaTone === "neutral"
            ? "primary"
            : deltaTone);

  return (
    <motion.div
      variants={variants(riseIn)}
      initial={enabled ? "hidden" : false}
      animate={enabled ? "visible" : { opacity: 1, y: 0 }}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      {...tactileProps}
      className={cn(
        resolvedTier === "hero"
          ? "ea-surface-hero p-[var(--space-6)]"
          : resolvedTier === "sunken"
            ? "ea-surface-sunken rounded-[var(--radius-card)] p-[var(--space-5)]"
            : "ea-surface rounded-[var(--radius-card)] p-[var(--space-6)]",
        "min-w-0 flex flex-col justify-between gap-[var(--space-4)] transition-colors duration-200",
        isInteractive
          ? "cursor-pointer hover:border-[var(--ea-border-interactive)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]"
          : "",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="ea-eyebrow text-[var(--ea-ink-muted)] leading-snug">
          {label}
        </span>
        {icon ? (
          <span
            data-icon-tone={resolvedIconTone}
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] border",
              ICON_TONE_CLASSES[resolvedIconTone]
            )}
          >
            {icon}
          </span>
        ) : null}
      </div>

      <div className="space-y-1">
        <AnimatedCounter
          value={value}
          currency={currency}
          prefix={prefix}
          suffix={suffix}
          className={cn(
            "font-heading font-semibold text-[var(--ea-ink)] tabular-nums block leading-tight",
            resolvedTier === "hero"
              ? "text-[length:var(--text-title)] tracking-[-0.025em]"
              : "text-[length:calc(var(--text-heading)*1.35)] tracking-[-0.015em]"
          )}
        />
        {hint ? (
          <p className="truncate text-[length:var(--text-small)] text-[var(--ea-ink-muted)]">{hint}</p>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--ea-divider)]">
        {delta ? (
          <Badge tone={deltaTone} icon={<AppIcon name={deltaArrowName(delta, deltaTone)} size={16} className="!w-3.5 !h-3.5" />}>
            <span>{delta}</span>
          </Badge>
        ) : (
          <span />
        )}
        {sparkline && sparkline.length >= 2 ? (
          <Sparkline
            values={sparkline}
            tone={sparklineTone}
            animate={enabled}
            currency={currency}
            deltaTint
            showArea
            showEndDot
            tooltip
          />
        ) : null}
      </div>
    </motion.div>
  );
}
