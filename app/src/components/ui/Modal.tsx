"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  errorShakeVariants,
  INSTANT_TRANSITION,
  modalPanelVariants,
  MOTION,
  SPRINGS,
  useMotionSafe,
} from "@/lib/motion";
import { computePanelTransformOrigin, getRecentInteractionOrigin } from "@/lib/origin-tracker";
import { cn } from "@/lib/utils";
import { MaterialIcon } from "./Icon";
import { IconButton } from "./Button";
import { RubberBandScroll } from "./motion-primitives";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  layoutId?: string;
  maxWidthClassName?: string;
  loading?: boolean;
  disabled?: boolean;
  /** Increment to trigger an exaggerated lock-shake feedback on invalid submission */
  shakeKey?: number;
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
  loading = false,
  disabled = false,
  shakeKey = 0,
}: ModalProps) {
  const { enabled, variants } = useMotionSafe();
  const modalId = useId();
  const titleId = `${modalId}-title`;
  const descId = `${modalId}-desc`;
  const panelRef = useRef<HTMLDivElement>(null);
  const dialogContainerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const [mounted, setMounted] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const prevShakeKeyRef = useRef(shakeKey);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  useEffect(() => {
    if (shakeKey > prevShakeKeyRef.current) {
      setIsShaking(true);
      const t = window.setTimeout(() => setIsShaking(false), 460);
      prevShakeKeyRef.current = shakeKey;
      return () => window.clearTimeout(t);
    }
    prevShakeKeyRef.current = shakeKey;
  }, [shakeKey]);

  useLayoutEffect(() => {
    if (!open || !panelRef.current || !enabled) return;
    const origin = getRecentInteractionOrigin(700);
    if (!origin) {
      panelRef.current.style.transformOrigin = "50% 50%";
      return;
    }
    const rect = panelRef.current.getBoundingClientRect();
    panelRef.current.style.transformOrigin = computePanelTransformOrigin(rect, origin);
  }, [open, enabled]);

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
          aria-labelledby={title ? titleId : undefined}
          aria-label={title ? undefined : "Dialog"}
          aria-describedby={description ? descId : undefined}
        >
          <motion.div
            initial={enabled ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            exit={
              enabled
                ? {
                  opacity: 0,
                  transition: { duration: MOTION.durations.exitFeedback, ease: MOTION.easings.standard },
                }
                : undefined
            }
            transition={
              enabled
                ? { duration: MOTION.durations.backdrop, ease: MOTION.easings.standard }
                : INSTANT_TRANSITION
            }
            onClick={disabled ? undefined : onClose}
            className="fixed inset-0 bg-[var(--ea-scrim)]"
          />

          <motion.div
            variants={errorShakeVariants}
            animate={enabled && isShaking ? "shake" : "idle"}
            className={cn("relative z-10 w-full flex justify-center", maxWidthClassName)}
          >
            <motion.div
              ref={panelRef}
              tabIndex={-1}
              layoutId={enabled ? layoutId : undefined}
              variants={variants(modalPanelVariants)}
              initial={enabled ? "hidden" : false}
              animate={enabled ? "visible" : { opacity: 1, scale: 1, y: 0 }}
              exit={enabled ? "exit" : undefined}
              transition={enabled ? SPRINGS.gentle : INSTANT_TRANSITION}
              aria-busy={loading || undefined}
              aria-disabled={disabled || undefined}
              className={cn(
                "relative w-full rounded-[var(--ea-radius-lg)] ea-surface-elevated p-6 max-h-[88dvh] flex flex-col overflow-hidden",
                disabled && "opacity-65 pointer-events-none select-none"
              )}
            >
              {loading ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-0.5 ea-skeleton"
                />
              ) : null}
              {(title || description) && (
                <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--ea-divider)]">
                  <div className="space-y-1">
                    {title ? (
                      <h2 id={titleId} className="font-heading text-lg font-semibold text-[var(--ea-ink)]">{title}</h2>
                    ) : null}
                    {description ? (
                      <p id={descId} className="text-xs text-[var(--ea-ink-muted)]">{description}</p>
                    ) : null}
                  </div>
                  <IconButton
                    label="Close modal"
                    tooltipSide="bottom"
                    onClick={onClose}
                    className="h-9 w-9 shrink-0 text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)]"
                  >
                    <MaterialIcon name="close" size={20} />
                  </IconButton>
                </div>
              )}

              <RubberBandScroll data-lenis-prevent className="flex-1 overflow-y-auto py-4">
                {children}
              </RubberBandScroll>

              {footer ? (
                <motion.div
                  initial={enabled ? { opacity: 0, y: 5 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={
                    enabled
                      ? { delay: 0.07, duration: MOTION.durations.small, ease: MOTION.easings.smoothOut }
                      : INSTANT_TRANSITION
                  }
                  className="pt-4 border-t border-[var(--ea-divider)] flex items-center justify-end gap-2"
                >
                  {footer}
                </motion.div>
              ) : null}
            </motion.div>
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
