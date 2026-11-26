"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { fadeUpVariants } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { Button } from "./Button";

export interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryAction?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  secondaryAction,
  className,
}: EmptyStateProps) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      variants={reduced ? undefined : fadeUpVariants}
      initial={reduced ? undefined : "hidden"}
      animate={reduced ? undefined : "visible"}
      className={cn(
        "relative overflow-hidden rounded-[var(--radius-card)] ea-surface p-8 sm:p-10 text-center",
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-48 w-72 rounded-full bg-gradient-to-r from-primary/15 via-gradient-mid/10 to-accent-emerald/15 blur-3xl ea-aurora"
      />
      <div className="relative z-10 mx-auto max-w-md space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 text-primary">
          {icon}
        </div>
        <div className="space-y-1.5">
          <h3 className="font-heading text-lg font-semibold text-[var(--ea-ink)]">{title}</h3>
          <p className="text-sm text-[var(--ea-ink-secondary)] leading-relaxed">{description}</p>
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
