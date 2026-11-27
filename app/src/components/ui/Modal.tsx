"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { INSTANT_TRANSITION, modalPanelVariants, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { MaterialIcon } from "./Icon";
import { useTactileProps } from "./motion-primitives";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  layoutId?: string;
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
  layoutId,
  maxWidthClassName = "max-w-lg",
}: ModalProps) {
  const { enabled, variants } = useMotionSafe();
  const closeMotion = useTactileProps("iconButton");
  const panelRef = useRef<HTMLDivElement>(null);
  const dialogContainerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    triggerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    // Hide sibling top-level containers from screen readers while modal is open
    const hiddenEls: Array<{ el: Element; prevHidden: string | null }> = [];
    for (const child of Array.from(document.body.children)) {
      if (
        child.contains(dialogContainerRef.current) ||
        child.hasAttribute("data-ea-overlay") ||
        child.hasAttribute("data-sonner-toaster")
      ) {
        continue;
      }
      hiddenEls.push({ el: child, prevHidden: child.getAttribute("aria-hidden") });
      child.setAttribute("aria-hidden", "true");
    }

    const focusTimer = setTimeout(() => {
      const focusables = panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      if (focusables && focusables.length > 0) {
        focusables[0].focus();
      } else {
        panelRef.current?.focus();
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
      for (const { el, prevHidden } of hiddenEls) {
        if (prevHidden === null) el.removeAttribute("aria-hidden");
        else el.setAttribute("aria-hidden", prevHidden);
      }
      triggerRef.current?.focus();
    };
  }, [open, onClose]);

  const content = (
    <AnimatePresence>
      {open ? (
        <div
          ref={dialogContainerRef}
          data-ea-overlay="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title ?? "Dialog"}
        >
          <motion.div
            initial={enabled ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            exit={enabled ? { opacity: 0 } : undefined}
            transition={
              enabled
                ? { duration: MOTION.durations.small, ease: MOTION.easings.standard }
                : INSTANT_TRANSITION
            }
            onClick={onClose}
            className="fixed inset-0 bg-[var(--ea-scrim)] backdrop-blur-[8px]"
          />

          <motion.div
            ref={panelRef}
            tabIndex={-1}
            layoutId={enabled ? layoutId : undefined}
            variants={variants(modalPanelVariants)}
            initial={enabled ? "hidden" : false}
            animate={enabled ? "visible" : { opacity: 1, scale: 1, y: 0 }}
            exit={enabled ? "exit" : undefined}
            transition={enabled ? SPRINGS.smooth : INSTANT_TRANSITION}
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
                <motion.button
                  type="button"
                  onClick={onClose}
                  aria-label="Close modal"
                  {...closeMotion}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)] hover:bg-[var(--ea-surface-hover)] focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)] transition-colors cursor-pointer"
                >
                  <MaterialIcon name="close" size={20} />
                </motion.button>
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

  if (!mounted || typeof document === "undefined") {
    return content;
  }
  return createPortal(content, document.body);
}
