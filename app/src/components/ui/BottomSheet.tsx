"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  AnimatePresence,
  motion,
  useDragControls,
  useMotionValue,
  useTransform,
} from "framer-motion";
import { bottomSheetVariants, INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { MaterialIcon } from "./Icon";
import { IconButton } from "./Button";
import { RubberBandScroll } from "./motion-primitives";

const SHEET_FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  contentLayoutId?: string;
  children: ReactNode;
  loading?: boolean;
  disabled?: boolean;
  className?: string;
}

export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  contentLayoutId,
  children,
  loading = false,
  disabled = false,
  className,
}: BottomSheetProps) {
  const { enabled, variants } = useMotionSafe();
  const dragControls = useDragControls();
  const y = useMotionValue(0);
  const scrimOpacity = useTransform(y, [0, 260], [1, 0.2]);
  const panelRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    y.set(0);
    triggerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const hiddenEls: Array<{ el: Element; prevHidden: string | null }> = [];
    for (const child of Array.from(document.body.children)) {
      if (
        child.contains(containerRef.current) ||
        child.hasAttribute("data-ea-overlay") ||
        child.hasAttribute("data-sonner-toaster")
      ) {
        continue;
      }
      hiddenEls.push({ el: child, prevHidden: child.getAttribute("aria-hidden") });
      child.setAttribute("aria-hidden", "true");
    }

    const focusTimer = setTimeout(() => {
      const focusables = panelRef.current?.querySelectorAll<HTMLElement>(SHEET_FOCUSABLE_SELECTOR);
      if (focusables && focusables.length > 0) {
        focusables[0].focus();
      } else {
        panelRef.current?.focus();
      }
    }, 10);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab" && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(SHEET_FOCUSABLE_SELECTOR)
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

    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKey);
      for (const { el, prevHidden } of hiddenEls) {
        if (prevHidden === null) el.removeAttribute("aria-hidden");
        else el.setAttribute("aria-hidden", prevHidden);
      }
      triggerRef.current?.focus();
    };
  }, [open, onClose, y]);

  const content = (
    <AnimatePresence>
      {open ? (
        <div
          ref={containerRef}
          data-ea-overlay="true"
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title ?? "Sheet"}
        >
          <motion.div
            initial={enabled ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            exit={
              enabled
                ? {
                  opacity: 0,
                  transition: { duration: MOTION.durations.exitSmall, ease: MOTION.easings.standard },
                }
                : undefined
            }
            style={enabled ? { opacity: scrimOpacity } : undefined}
            transition={
              enabled
                ? { duration: MOTION.durations.backdrop, ease: MOTION.easings.standard }
                : INSTANT_TRANSITION
            }
            onClick={disabled ? undefined : onClose}
            className="fixed inset-0 bg-[var(--ea-scrim)]"
          />

          <motion.div
            ref={panelRef}
            tabIndex={-1}
            layoutId={enabled && contentLayoutId ? contentLayoutId : undefined}
            variants={variants(bottomSheetVariants)}
            initial={enabled ? "hidden" : false}
            animate={enabled ? "visible" : { opacity: 1, y: 0, scale: 1 }}
            exit={enabled ? "exit" : undefined}
            style={enabled ? { y } : undefined}
            drag={enabled && !disabled ? "y" : false}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: -18 }}
            dragElastic={{ top: 0.24, bottom: 0.55 }}
            dragTransition={MOTION.drag.sheetBounce}
            transition={enabled ? SPRINGS.gentle : INSTANT_TRANSITION}
            onDragEnd={(_, info) => {
              if (
                !disabled &&
                (info.offset.y > MOTION.drag.dismissOffset ||
                  info.velocity.y > MOTION.drag.dismissVelocity)
              ) {
                onClose();
              }
            }}
            aria-busy={loading || undefined}
            aria-disabled={disabled || undefined}
            className={cn(
              "relative z-10 w-full max-w-xl overflow-hidden rounded-t-[var(--ea-radius-lg)] sm:rounded-[var(--ea-radius-lg)] ea-surface-elevated p-5 sm:p-6 max-h-[88dvh] flex flex-col pb-[max(1.25rem,env(safe-area-inset-bottom))]",
              disabled && "opacity-65 pointer-events-none select-none",
              className
            )}
          >
            {loading ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-0.5 ea-skeleton"
              />
            ) : null}
            <div
              onPointerDown={(e) => {
                if (enabled) dragControls.start(e);
              }}
              aria-label="Drag handle to dismiss"
              className="mx-auto mb-3 flex w-full touch-none select-none cursor-grab items-center justify-center py-1.5 active:cursor-grabbing"
            >
              <span className="h-1 w-10 rounded-[var(--radius-pill)] bg-[var(--ea-border-strong)]" />
            </div>

            {(title || subtitle) && (
              <div
                onPointerDown={(e) => {
                  if (enabled && !(e.target as HTMLElement).closest("button")) {
                    dragControls.start(e);
                  }
                }}
                className="flex items-start justify-between gap-4 pb-3 border-b border-[var(--ea-divider)] touch-none"
              >
                <div className="space-y-0.5">
                  {title ? (
                    <h2 className="font-heading text-base font-semibold text-[var(--ea-ink)]">{title}</h2>
                  ) : null}
                  {subtitle ? (
                    <p className="text-xs text-[var(--ea-ink-muted)]">{subtitle}</p>
                  ) : null}
                </div>
                <IconButton
                  label="Close panel"
                  tooltipSide="bottom"
                  onClick={onClose}
                  className="h-9 w-9 shrink-0 text-[var(--ea-ink-muted)] hover:text-[var(--ea-ink)]"
                >
                  <MaterialIcon name="close" size={20} />
                </IconButton>
              </div>
            )}
            <RubberBandScroll data-lenis-prevent className="flex-1 overflow-y-auto pt-4">{children}</RubberBandScroll>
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
