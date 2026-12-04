"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  buildArcTransition,
  INSTANT_TRANSITION,
  MOTION,
  popoverOriginVariants,
  useMotionSafe,
} from "@/lib/motion";
import { cn } from "@/lib/utils";
import { RubberBandScroll, useTactileProps } from "./motion-primitives";

export interface DropdownOption {
  id: string;
  label: string;
  icon?: ReactNode;
  danger?: boolean;
  disabled?: boolean;
  onSelect: () => void;
}

export interface DropdownProps {
  trigger: ReactNode;
  items: DropdownOption[];
  align?: "left" | "right";
  disabled?: boolean;
  loading?: boolean;
  className?: string;
}

export function Dropdown({
  trigger,
  items,
  align = "right",
  disabled = false,
  loading = false,
  className,
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const { enabled, variants } = useMotionSafe();
  const tapProps = useTactileProps("button");

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn("relative inline-block", disabled && "opacity-50 pointer-events-none", className)}>
      <div
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev);
        }}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setOpen((prev) => !prev);
          }
        }}
      >
        {trigger}
      </div>
      <AnimatePresence mode="popLayout">
        {open && !disabled ? (
          <motion.div
            role="menu"
            aria-busy={loading || undefined}
            variants={variants(popoverOriginVariants)}
            initial={enabled ? "hidden" : false}
            animate={enabled ? "visible" : { opacity: 1, scale: 1 }}
            exit={enabled ? "exit" : undefined}
            style={{ transformOrigin: align === "right" ? "top right" : "top left" }}
            className={cn(
              "ea-glass ea-foil-border absolute z-40 mt-2 min-w-48 rounded-[var(--ea-radius-md)] p-1.5",
              align === "right" ? "right-0" : "left-0"
            )}
          >
            {loading ? (
              <div className="space-y-1.5 p-1">
                {[0, 1, 2].map((idx) => (
                  <div key={idx} className="ea-skeleton h-8 w-full rounded-[var(--radius-control)]" />
                ))}
              </div>
            ) : (
              <RubberBandScroll className="max-h-72 overflow-y-auto">
                {items.map((item, idx) => (
                  <motion.button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    disabled={item.disabled}
                    initial={
                      enabled
                        ? {
                            opacity: 0,
                            y: -5,
                            x: align === "right" ? 5 : -5,
                          }
                        : false
                    }
                    animate={{ opacity: 1, y: 0, x: 0 }}
                    transition={
                      enabled
                        ? buildArcTransition(0.16, Math.min(idx, 6) * MOTION.stagger.fast)
                        : INSTANT_TRANSITION
                    }
                    whileTap={item.disabled ? undefined : tapProps.whileTap}
                    onClick={() => {
                      setOpen(false);
                      item.onSelect();
                    }}
                    className={cn(
                      "ea-focus-outline flex w-full min-h-9 items-center gap-2.5 rounded-[var(--radius-control)] px-3 py-2 text-left text-xs font-medium cursor-pointer transition-colors duration-[var(--duration-hover)]",
                      "hover:bg-[var(--ea-gold-soft)] active:bg-[var(--ea-gold-soft)]",
                      "disabled:opacity-45 disabled:pointer-events-none",
                      item.danger ? "text-[var(--ea-rose-text)]" : "text-[var(--ea-ink)]"
                    )}
                  >
                    {item.icon ? <span className="shrink-0 flex items-center">{item.icon}</span> : null}
                    <span>{item.label}</span>
                  </motion.button>
                ))}
              </RubberBandScroll>
            )}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
