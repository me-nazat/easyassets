"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useAppCore } from "@/contexts/AppContext";
import { drawIn, INSTANT_TRANSITION, riseIn, SPRINGS, surfaceCrossfadeVariants, useMotionSafe } from "@/lib/motion";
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
  const { t } = useAppCore();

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
  staleNote?: string | null;
  statusLabel?: string;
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
  staleNote,
  statusLabel,
  className,
  children,
}: SurfaceStateProps) {
  const { enabled } = useMotionSafe();
  const { t } = useAppCore();
  const [delayedLoading, setDelayedLoading] = useState(false);

  useEffect(() => {
    if (!loading) {
      const resetTimer = window.setTimeout(() => setDelayedLoading(false), 0);
      return () => window.clearTimeout(resetTimer);
    }
    const timer = window.setTimeout(() => setDelayedLoading(true), 150);
    return () => window.clearTimeout(timer);
  }, [loading]);

  const showSkeleton = loading && delayedLoading;
  const stateKey = loading ? (showSkeleton ? "loading" : "pending") : error ? "error" : isEmpty ? "empty" : "ready";
  const errorMessage =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : t("surface.errorFallback");
  const liveAnnouncement = loading
    ? "Loading section..."
    : error
      ? errorMessage
      : isEmpty
        ? emptyProps?.title ?? "No records available"
        : statusLabel ?? staleNote ?? "Section ready";

  return (
    <motion.div
      layout={enabled ? "size" : false}
      transition={enabled ? SPRINGS.smooth : INSTANT_TRANSITION}
      className={cn("relative", className)}
    >
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>
      {staleNote && stateKey === "ready" ? (
        <div
          role="status"
          className="mb-3 flex items-center justify-between gap-2 rounded-[var(--radius-control)] border border-accent-amber/30 bg-accent-amber/8 px-3 py-1.5 text-xs text-[var(--ea-amber-text)]"
        >
          <span>{staleNote}</span>
          {onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              className="ea-focus-outline font-semibold underline cursor-pointer"
            >
              Refresh
            </button>
          ) : null}
        </div>
      ) : null}
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={stateKey}
          variants={enabled ? surfaceCrossfadeVariants : undefined}
          initial={enabled ? "hidden" : false}
          animate={enabled ? "visible" : { opacity: 1 }}
          exit={enabled ? "exit" : undefined}
          transition={enabled ? undefined : INSTANT_TRANSITION}
          aria-busy={loading || undefined}
        >
          {loading ? (
            showSkeleton ? (
              skeleton ?? <RouteSkeleton preset={skeletonPreset} />
            ) : (
              <div aria-hidden="true" className="opacity-0 pointer-events-none select-none">
                {skeleton ?? <RouteSkeleton preset={skeletonPreset} delayMs={0} />}
              </div>
            )
          ) : error ? (
            <SurfaceErrorState message={errorMessage} onRetry={onRetry} />
          ) : isEmpty ? (
            empty ? (
              empty
            ) : emptyProps ? (
              <EmptyState {...emptyProps} />
            ) : (
              children
            )
          ) : (
            children
          )}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}
