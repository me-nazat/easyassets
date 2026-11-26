"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { drawIn, resolveMotionVariant, riseIn } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { Button } from "./Button";

export type EmptyIllustrationType =
  | "default"
  | "ledger"
  | "chart"
  | "vault"
  | "calendar"
  | "trips";

export interface EmptyStateProps {
  icon?: ReactNode;
  illustration?: EmptyIllustrationType;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryAction?: ReactNode;
  className?: string;
}

function EmptyIllustrationSvg({
  kind,
  reduced,
}: {
  kind: EmptyIllustrationType;
  reduced: boolean | null;
}) {
  const strokeVariants = resolveMotionVariant(drawIn, reduced, "opacity");
  return (
    <svg
      viewBox="0 0 120 84"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="mx-auto h-[84px] w-[120px] shrink-0"
      aria-hidden="true"
    >
      {/* Subtle architectural baseline */}
      <path
        d="M12 72H108"
        stroke="var(--ea-border-strong)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <rect
        x="24"
        y="16"
        width="72"
        height="50"
        rx="10"
        fill="var(--ea-surface-2)"
        stroke="var(--ea-border-strong)"
        strokeWidth="1.5"
      />
      <path
        d="M24 28H96"
        stroke="var(--ea-border-strong)"
        strokeWidth="1.5"
      />
      <circle cx="32" cy="22" r="1.5" fill="var(--ea-ink-muted)" />
      <circle cx="38" cy="22" r="1.5" fill="var(--ea-ink-muted)" />
      <circle cx="44" cy="22" r="1.5" fill="var(--ea-ink-muted)" />

      {kind === "chart" ? (
        <>
          <path
            d="M36 56V46M48 56V38M60 56V42M72 56V34M84 56V40"
            stroke="var(--ea-border-strong)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <motion.path
            variants={strokeVariants}
            initial={reduced ? false : "hidden"}
            animate="visible"
            d="M35 45L48 36L60 40L72 32L84 37"
            stroke="var(--color-primary)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="84" cy="37" r="3" fill="var(--color-accent-emerald)" />
        </>
      ) : kind === "vault" ? (
        <>
          <rect
            x="46"
            y="36"
            width="28"
            height="22"
            rx="5"
            stroke="var(--color-primary)"
            strokeWidth="1.5"
          />
          <path
            d="M52 36V33C52 28.5817 55.5817 25 60 25C64.4183 25 68 28.5817 68 33V36"
            stroke="var(--ea-ink-secondary)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle cx="60" cy="47" r="2.5" stroke="var(--color-accent-emerald)" strokeWidth="1.5" />
        </>
      ) : (
        <>
          <path
            d="M34 39H62M34 48H54M34 57H70"
            stroke="var(--ea-ink-muted)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <rect
            x="72"
            y="36"
            width="16"
            height="14"
            rx="4"
            stroke="var(--color-primary)"
            strokeWidth="1.5"
          />
          <motion.path
            variants={strokeVariants}
            initial={reduced ? false : "hidden"}
            animate="visible"
            d="M76 43L79 46L84 40"
            stroke="var(--color-accent-emerald)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
}

export function EmptyState({
  icon,
  illustration = "default",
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
      variants={resolveMotionVariant(riseIn, reduced, "opacity")}
      initial="hidden"
      animate="visible"
      className={cn(
        "relative overflow-hidden rounded-[var(--ea-radius-lg)] ea-surface p-8 sm:p-10 text-center",
        className
      )}
    >
      <div className="relative z-10 mx-auto max-w-md space-y-4">
        <div className="relative mx-auto flex flex-col items-center">
          <EmptyIllustrationSvg kind={illustration} reduced={reduced} />
          {icon ? (
            <span className="mt-2 inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] text-[var(--ea-primary-text)]">
              {icon}
            </span>
          ) : null}
        </div>
        <div className="space-y-1.5">
          <h3 className="font-heading text-lg font-semibold text-[var(--ea-ink)]">{title}</h3>
          <p className="text-sm text-[var(--ea-ink-muted)] leading-relaxed">{description}</p>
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
