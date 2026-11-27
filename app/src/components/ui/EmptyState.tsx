"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { riseIn, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import {
  EmptyIllustration,
  type EmptyIllustrationKind,
} from "@/components/illustrations";
import { type BadgeTone } from "./Badge";
import { Button } from "./Button";

export type EmptyIllustrationType = EmptyIllustrationKind;

const DEFAULT_ILLUSTRATION_TONE: Partial<Record<EmptyIllustrationKind, BadgeTone>> = {
  debts: "rose",
  goals: "emerald",
  investments: "emerald",
  fire: "emerald",
  budgets: "amber",
  tax: "amber",
  notifications: "amber",
};

const EMPTY_ICON_TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "border-[var(--ea-border)] bg-[var(--ea-surface-2)] text-[var(--ea-ink-secondary)]",
  primary: "border-primary/25 bg-primary/10 text-[var(--ea-primary-text)]",
  emerald: "border-accent-emerald/25 bg-accent-emerald/10 text-[var(--ea-emerald-text)]",
  amber: "border-accent-amber/30 bg-accent-amber/10 text-[var(--ea-amber-text)]",
  rose: "border-accent-rose/25 bg-accent-rose/10 text-[var(--ea-rose-text)]",
};

export interface EmptyStateProps {
  icon?: ReactNode;
  iconTone?: BadgeTone;
  illustration?: EmptyIllustrationType;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryAction?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  iconTone,
  illustration = "transactions",
  title,
  description,
  actionLabel,
  onAction,
  secondaryAction,
  className,
}: EmptyStateProps) {
  const { enabled, variants } = useMotionSafe();
  const resolvedTone: BadgeTone = iconTone ?? DEFAULT_ILLUSTRATION_TONE[illustration] ?? "primary";

  return (
    <motion.div
      variants={variants(riseIn)}
      initial={enabled ? "hidden" : false}
      animate={enabled ? "visible" : { opacity: 1, y: 0 }}
      className={cn(
        "relative overflow-hidden rounded-[var(--ea-radius-lg)] ea-surface-sunken p-[var(--space-8)] text-center",
        className
      )}
    >
      <div className="relative z-10 mx-auto max-w-md space-y-4">
        <div className="relative mx-auto flex flex-col items-center">
          <EmptyIllustration kind={illustration} size="md" breathe />
          {icon ? (
            <span
              className={cn(
                "mt-1 inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] border",
                EMPTY_ICON_TONE_CLASSES[resolvedTone]
              )}
            >
              {icon}
            </span>
          ) : null}
        </div>
        <div className="space-y-1.5">
          <h3 className="font-heading text-[length:var(--text-heading)] font-semibold text-[var(--ea-ink)]">{title}</h3>
          <p className="text-[length:var(--text-small)] text-[var(--ea-ink-secondary)] leading-relaxed">{description}</p>
        </div>
        {(actionLabel || secondaryAction) && (
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {actionLabel && onAction ? (
              <Button onClick={onAction} size="md">
                {actionLabel}
              </Button>
            ) : null}
            {secondaryAction}
          </div>
        )}
      </div>
    </motion.div>
  );
}
