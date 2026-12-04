"use client";

import { useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { INSTANT_TRANSITION, MOTION, riseIn, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { Sparkline } from "@/components/charts/Sparkline";
import { AnimatedCounter } from "./AnimatedCounter";
import { Badge, type BadgeTone } from "./Badge";
import { type CardTier } from "./Card";
import { AppIcon } from "./Icon";
import { AnimatedFocusRing, useCursorTilt, useSpotlight, useTactileProps } from "./motion-primitives";

export interface StatCardProps {
  label: string;
  value: number;
  currency?: string;
  prefix?: string;
  suffix?: string;
  delta?: string;
  deltaTone?: BadgeTone;
  deltaArrow?: "trending_up" | "trending_down" | "arrow_forward";
  deltaTitle?: string;
  hint?: string;
  icon?: ReactNode;
  iconTone?: BadgeTone;
  sparkline?: ReadonlyArray<number>;
  sparklineLabels?: ReadonlyArray<string>;
  sparklineTone?: "primary" | "emerald" | "rose" | "amber";
  tier?: CardTier;
  featured?: boolean;
  compact?: boolean;
  tilt?: boolean;
  frequencyKey?: string;
  /** Only set interactive or provide onClick when the card navigates or opens a detail view */
  interactive?: boolean;
  onClick?: () => void;
  className?: string;
}

const ICON_TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-[var(--ea-surface-2)] text-[var(--ea-ink-secondary)] border-[var(--ea-border)]",
  primary: "bg-[var(--ea-gold-soft)] text-[var(--ea-primary-text)] border-[var(--ea-gold-border)]",
  ink: "bg-[#16181D] text-[#FAF8F4] border-black/20 dark:bg-[#F5F2EB] dark:text-[#111214] dark:border-white/30",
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
  deltaArrow,
  deltaTitle,
  hint,
  icon,
  iconTone,
  sparkline,
  sparklineLabels,
  sparklineTone = "primary",
  tier,
  featured = false,
  compact = false,
  tilt,
  frequencyKey,
  interactive = false,
  onClick,
  className,
}: StatCardProps) {
  const { enabled, skipEntrance, variants } = useMotionSafe({ frequencyKey, threshold: 4 });
  const [isFocusVisible, setIsFocusVisible] = useState(false);
  const isInteractive = Boolean(interactive || onClick);
  const tactileProps = useTactileProps(isInteractive ? "interactiveCard" : "staticCard");

  const resolvedTier: CardTier = tier ?? (featured ? "hero" : compact ? "sunken" : "standard");
  const shouldTilt = Boolean(tilt);
  const tiltCtrl = useCursorTilt({ maxDeg: 3.5, disabled: !shouldTilt || !enabled });
  const spotlightCtrl = useSpotlight({ disabled: resolvedTier === "sunken" });
  const animateEntrance = enabled && !skipEntrance;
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
      initial={animateEntrance ? "hidden" : false}
      animate={animateEntrance ? "visible" : { opacity: 1, y: 0 }}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onFocus={
        isInteractive
          ? (e) => setIsFocusVisible(e.currentTarget.matches(":focus-visible"))
          : undefined
      }
      onBlur={isInteractive ? () => setIsFocusVisible(false) : undefined}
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
      onPointerMove={(e) => {
        spotlightCtrl.handlers.onPointerMove?.(e);
        tiltCtrl.handlers.onPointerMove?.(e);
      }}
      onPointerLeave={(e) => {
        spotlightCtrl.handlers.onPointerLeave?.(e);
        tiltCtrl.handlers.onPointerLeave?.();
      }}
      style={shouldTilt && enabled ? tiltCtrl.tiltStyle : undefined}
      className={cn(
        resolvedTier === "hero"
          ? "ea-surface-hero ea-spotlight ea-liquid-sheen p-[var(--space-6)]"
          : compact
            ? "ea-surface-sunken ea-interactive rounded-[var(--ea-radius-md)] px-[var(--space-4)] py-3"
            : resolvedTier === "sunken"
              ? "ea-surface-sunken ea-interactive rounded-[var(--radius-card)] p-[var(--space-5)]"
              : "ea-paper ea-foil-border ea-spotlight ea-interactive ea-liquid-sheen rounded-[var(--radius-card)] p-[var(--space-6)]",
        "relative min-w-0 flex flex-col justify-between",
        compact ? "gap-2" : "gap-[var(--space-4)]",
        isInteractive
          ? "cursor-pointer focus-visible:outline-none"
          : "",
        className
      )}
    >
      {resolvedTier === "hero" ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-[1.5px] rounded-full bg-gradient-to-r from-transparent via-[var(--ea-gold)]/70 to-transparent"
        />
      ) : null}
      {shouldTilt && enabled ? (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit]"
          style={{ background: tiltCtrl.glareBackground }}
        />
      ) : null}
      {isInteractive ? <AnimatedFocusRing visible={isFocusVisible} /> : null}
      <div className="flex items-start justify-between gap-3">
        <span className="ea-eyebrow text-[var(--ea-ink-muted)] leading-snug">
          {label}
        </span>
        {icon ? (
          <motion.span
            initial={animateEntrance ? { opacity: 0, scale: 0.78, rotate: -10 } : false}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={
              animateEntrance
                ? { delay: 0.08, duration: MOTION.durations.small, ease: MOTION.easings.smoothOut }
                : INSTANT_TRANSITION
            }
            data-icon-tone={resolvedIconTone}
            className={cn(
              "flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-control)] border [&_svg]:h-4 [&_svg]:w-4",
              compact
                ? "border-[var(--ea-gold-border)] bg-[var(--ea-surface)] text-[var(--ea-ink-secondary)]"
                : ICON_TONE_CLASSES[resolvedIconTone]
            )}
          >
            {icon}
          </motion.span>
        ) : null}
      </div>

      <div className="space-y-1">
        <AnimatedCounter
          value={value}
          currency={currency}
          prefix={prefix}
          suffix={suffix}
          frequencyKey={frequencyKey}
          className={cn(
            "font-heading font-semibold text-[var(--ea-ink)] tabular-nums block leading-tight",
            resolvedTier === "hero"
              ? "text-[length:var(--text-title)] tracking-[-0.025em]"
              : compact
                ? "text-[length:calc(var(--text-heading)*1.12)] tracking-[-0.015em]"
                : "text-[length:calc(var(--text-heading)*1.35)] tracking-[-0.015em]"
          )}
        />
        {hint ? (
          <p className="truncate text-[length:var(--text-small)] text-[var(--ea-ink-muted)]">{hint}</p>
        ) : null}
      </div>

      <motion.div
        initial={animateEntrance ? { opacity: 0, y: 4 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={
          animateEntrance
            ? { delay: 0.11, duration: MOTION.durations.small, ease: MOTION.easings.smoothOut }
            : INSTANT_TRANSITION
        }
        className={cn(
          "relative flex flex-wrap items-center justify-between gap-2 min-w-0",
          compact ? "pt-2" : "pt-2.5"
        )}
      >
        <motion.span
          aria-hidden="true"
          initial={animateEntrance ? { scaleX: 0 } : false}
          animate={{ scaleX: 1 }}
          transition={
            animateEntrance
              ? { delay: 0.12, duration: MOTION.durations.standard, ease: MOTION.easings.smoothOut }
              : INSTANT_TRANSITION
          }
          style={{ transformOrigin: "left center" }}
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[var(--ea-divider)]"
        />
        {delta ? (
          <Badge
            tone={deltaTone}
            title={
              deltaTitle ??
              (deltaTone === "emerald" && delta.trim().startsWith("-")
                ? `Favorable decrease (${delta.trim()})`
                : undefined)
            }
            icon={
              <AppIcon
                name={deltaArrow ?? deltaArrowName(delta, deltaTone)}
                size={16}
                className="!w-3.5 !h-3.5"
              />
            }
          >
            <span>{delta}</span>
          </Badge>
        ) : (
          <span />
        )}
        {sparkline && sparkline.length >= 2 ? (
          <Sparkline
            values={sparkline}
            labels={sparklineLabels}
            tone={sparklineTone}
            width={80}
            animate={enabled}
            currency={currency}
            deltaTint="auto"
            invertDelta={resolvedIconTone === "rose"}
            showArea
            showEndDot
            tooltip
            className="max-w-full"
          />
        ) : null}
      </motion.div>
    </motion.div>
  );
}
