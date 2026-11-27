"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { useApp } from "@/contexts/AppContext";
import { drawIn, riseIn, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { Button } from "./Button";
import { EmptyState, type EmptyStateProps } from "./EmptyState";
import { MaterialIcon } from "./Icon";
import { RouteSkeleton, type RouteSkeletonPreset } from "./Skeleton";

export interface SurfaceErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

function ErrorIllustrationSvg({ enabled }: { enabled: boolean }) {
  const strokeVariants = enabled ? drawIn : undefined;
  return (
    <svg
      viewBox="0 0 120 84"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="mx-auto h-[84px] w-[120px] shrink-0"
      aria-hidden="true"
    >
      <path
        d="M14 70H106"
        stroke="var(--ea-border-strong)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M60 14L88 26V44C88 57.5 76.2 66.8 60 70C43.8 66.8 32 57.5 32 44V26L60 14Z"
        fill="var(--ea-surface-2)"
        stroke="var(--ea-border-strong)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <motion.path
        variants={strokeVariants}
        initial={enabled ? "hidden" : false}
        animate={enabled ? "visible" : { pathLength: 1, opacity: 1 }}
        d="M60 30V45"
        stroke="var(--color-accent-rose)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="60" cy="53" r="2" fill="var(--color-accent-rose)" />
    </svg>
  );
}

export function SurfaceErrorState({
  title,
  message,
  onRetry,
  retryLabel,
  className,
}: SurfaceErrorStateProps) {
  const { enabled, variants } = useMotionSafe();
  const { t } = useApp();

  const resolvedTitle = title ?? t("surface.errorTitle");
  const resolvedRetry = retryLabel ?? t("common.retry");

  return (
    <motion.div
      role="alert"
      variants={variants(riseIn)}
      initial={enabled ? "hidden" : false}
      animate={enabled ? "visible" : { opacity: 1, y: 0 }}
      className={cn(
        "ea-surface rounded-[var(--ea-radius-lg)] border-accent-rose/25 p-8 sm:p-10 text-center",
        className
      )}
    >
      <div className="mx-auto max-w-md space-y-4">
        <ErrorIllustrationSvg enabled={enabled} />
        <div className="space-y-1.5">
          <h3 className="font-heading text-lg font-semibold text-[var(--ea-ink)]">
            {resolvedTitle}
          </h3>
          <p className="text-sm text-[var(--ea-ink-muted)] leading-relaxed">{message}</p>
        </div>
        {onRetry ? (
          <div className="flex justify-center pt-1">
            <Button
              variant="secondary"
              size="md"
              onClick={onRetry}
              leftIcon={<MaterialIcon name="refresh" size={20} />}
            >
              {resolvedRetry}
            </Button>
          </div>
        ) : null}
      </div>
    </motion.div>
  );
}

export interface SurfaceStateProps {
  loading?: boolean;
  error?: unknown;
  isEmpty?: boolean;
  onRetry?: () => void;
  skeleton?: ReactNode;
  skeletonPreset?: RouteSkeletonPreset;
  emptyProps?: EmptyStateProps;
  empty?: ReactNode;
  className?: string;
  children: ReactNode;
}

/**
 * Standard 4-state data wrapper:
 * loading (shape-matched skeleton) -> error (message + retry preserving surrounding filters)
 * -> empty (crafted SVG + CTA) -> ready (children).
 */
export function SurfaceState({
  loading = false,
  error,
  isEmpty = false,
  onRetry,
  skeleton,
  skeletonPreset = "kpis-cards",
  emptyProps,
  empty,
  className,
  children,
}: SurfaceStateProps) {
  const { t } = useApp();

  if (loading) {
    return (
      <div className={className} aria-busy="true">
        {skeleton ?? <RouteSkeleton preset={skeletonPreset} />}
      </div>
    );
  }

  if (error) {
    const errorMessage =
      error instanceof Error
        ? error.message
        : typeof error === "string"
          ? error
          : t("surface.errorFallback");
    return (
      <SurfaceErrorState
        message={errorMessage}
        onRetry={onRetry}
        className={className}
      />
    );
  }

  if (isEmpty) {
    if (empty) return <div className={className}>{empty}</div>;
    if (emptyProps) return <EmptyState {...emptyProps} className={cn(emptyProps.className, className)} />;
  }

  return <>{children}</>;
}
