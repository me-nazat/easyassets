"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { riseIn, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import {
  EmptyIllustration,
  type EmptyIllustrationKind,
} from "@/components/illustrations/EmptyIllustrations";
import { type BadgeTone } from "./Badge";
import { Button } from "./Button";

export type EmptyIllustrationType = EmptyIllustrationKind;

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

export function EmptyState(props: EmptyStateProps) {
  const {
    illustration = "transactions",
    title,
    description,
    actionLabel,
    onAction,
    secondaryAction,
    className,
  } = props;
  const { enabled, variants } = useMotionSafe();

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
