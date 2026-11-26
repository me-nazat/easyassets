"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { INSTANT_TRANSITION, modalPanelVariants, MOTION, resolveMotionVariant } from "@/lib/motion";
import { MaterialIcon } from "./Icon";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  maxWidthClassName?: string;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidthClassName = "max-w-lg",
}: ModalProps) {
  const reduced = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    triggerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const focusTimer = setTimeout(() => {
      const focusables = panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      if (focusables && focusables.length > 0) {
        focusables[0].focus();
      }
    }, 10);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab" && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
      triggerRef.current?.focus();
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title ?? "Dialog"}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={
              reduced
                ? INSTANT_TRANSITION
                : { duration: MOTION.durations.small, ease: MOTION.easings.standard }
            }
            onClick={onClose}
            className="fixed inset-0 bg-[var(--ea-scrim)] backdrop-blur-[8px]"
          />

          <motion.div
            ref={panelRef}
            variants={resolveMotionVariant(modalPanelVariants, reduced, "opacity")}
            initial="hidden"
            animate="visible"
            exit="exit"
            className={cn(
              "relative z-10 w-full rounded-[var(--ea-radius-lg)] ea-surface-elevated p-6 max-h-[88dvh] flex flex-col",
              maxWidthClassName
            )}
          >
            {(title || description) && (
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--ea-divider)]">
                <div className="space-y-1">
                  {title ? (
                    <h2 className="font-heading text-lg font-semibold text-[var(--ea-ink)]">{title}</h2>
                  ) : null}
                  {description ? (
                    <p className="text-xs text-[var(--ea-ink-muted)]">{description}</p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close modal"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)] hover:bg-[var(--ea-surface-hover)] active:scale-[0.97] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] transition-colors cursor-pointer"
                >
                  <MaterialIcon name="close" size={20} />
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto py-4">{children}</div>

            {footer ? (
              <div className="pt-4 border-t border-[var(--ea-divider)] flex items-center justify-end gap-2">
                {footer}
              </div>
            ) : null}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
