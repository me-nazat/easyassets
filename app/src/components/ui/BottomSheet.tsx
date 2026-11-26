"use client";

import { useEffect, type ReactNode } from "react";
import {
  AnimatePresence,
  motion,
  useDragControls,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "framer-motion";
import { bottomSheetVariants, INSTANT_TRANSITION, MOTION, resolveMotionVariant } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { MaterialIcon } from "./Icon";

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
}

export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  className,
}: BottomSheetProps) {
  const reduced = useReducedMotion();
  const dragControls = useDragControls();
  const y = useMotionValue(0);
  const scrimOpacity = useTransform(y, [0, 260], [1, 0.25]);

  useEffect(() => {
    if (!open) return;
    y.set(0);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, y]);

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title ?? "Sheet"}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={reduced ? undefined : { opacity: scrimOpacity }}
            transition={
              reduced
                ? INSTANT_TRANSITION
                : { duration: MOTION.durations.small, ease: MOTION.easings.standard }
            }
            onClick={onClose}
            className="fixed inset-0 bg-[var(--ea-scrim)] backdrop-blur-[8px]"
          />

          <motion.div
            variants={resolveMotionVariant(bottomSheetVariants, reduced, "opacity")}
            initial="hidden"
            animate="visible"
            exit="exit"
            style={reduced ? undefined : { y }}
            drag={reduced ? false : "y"}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={MOTION.drag.sheetConstraints}
            dragElastic={MOTION.drag.sheetElastic}
            onDragEnd={(_, info) => {
              if (
                info.offset.y > MOTION.drag.dismissOffset ||
                info.velocity.y > MOTION.drag.dismissVelocity
              ) {
                onClose();
              }
            }}
            className={cn(
              "relative z-10 w-full max-w-xl rounded-t-[var(--ea-radius-lg)] sm:rounded-[var(--ea-radius-lg)] ea-surface-elevated p-5 sm:p-6 max-h-[88dvh] flex flex-col pb-[max(1.25rem,env(safe-area-inset-bottom))]",
              className
            )}
          >
            <div
              onPointerDown={(e) => {
                if (!reduced) dragControls.start(e);
              }}
              className="mx-auto mb-3 flex w-full cursor-grab items-center justify-center py-1 active:cursor-grabbing sm:hidden"
            >
              <span className="h-1 w-10 rounded-[var(--radius-pill)] bg-[var(--ea-border-strong)]" />
            </div>

            {(title || subtitle) && (
              <div className="flex items-start justify-between gap-4 pb-3 border-b border-[var(--ea-divider)]">
                <div className="space-y-0.5">
                  {title ? (
                    <h2 className="font-heading text-base font-semibold text-[var(--ea-ink)]">{title}</h2>
                  ) : null}
                  {subtitle ? (
                    <p className="text-xs text-[var(--ea-ink-muted)]">{subtitle}</p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close panel"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)] hover:bg-[var(--ea-surface-hover)] active:scale-[0.97] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] transition-colors cursor-pointer"
                >
                  <MaterialIcon name="close" size={20} />
                </button>
              </div>
            )}
            <div className="flex-1 overflow-y-auto pt-4">{children}</div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
