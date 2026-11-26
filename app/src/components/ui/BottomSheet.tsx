"use client";

import { useEffect, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { bottomSheetVariants } from "@/lib/motion";
import { cn } from "@/lib/utils";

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

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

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
            transition={{ duration: reduced ? 0.01 : 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/55 backdrop-blur-sm"
          />

          <motion.div
            variants={reduced ? undefined : bottomSheetVariants}
            initial={reduced ? undefined : "hidden"}
            animate={reduced ? undefined : "visible"}
            exit={reduced ? undefined : "exit"}
            className={cn(
              "relative z-10 w-full max-w-xl rounded-t-3xl sm:rounded-2xl ea-surface-elevated p-5 sm:p-6 max-h-[88dvh] flex flex-col pb-[max(1.25rem,env(safe-area-inset-bottom))]",
              className
            )}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--ea-border-strong)] sm:hidden" />
            {(title || subtitle) && (
              <div className="flex items-start justify-between gap-4 pb-3 border-b border-[var(--ea-border)]">
                <div className="space-y-0.5">
                  {title ? (
                    <h2 className="font-heading text-base font-bold text-[var(--ea-ink)]">{title}</h2>
                  ) : null}
                  {subtitle ? (
                    <p className="text-xs text-[var(--ea-ink-secondary)]">{subtitle}</p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close panel"
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)] hover:bg-[var(--ea-surface-hover)] cursor-pointer"
                >
                  <XMarkIcon className="h-5 w-5" />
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
