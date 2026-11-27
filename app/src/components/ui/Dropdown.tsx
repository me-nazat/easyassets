"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { INSTANT_TRANSITION, scaleIn, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useTactileProps } from "./motion-primitives";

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
  className?: string;
}

export function Dropdown({ trigger, items, align = "right", className }: DropdownProps) {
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
    <div ref={rootRef} className={cn("relative inline-block", className)}>
      <div
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setOpen((prev) => !prev);
          }
        }}
      >
        {trigger}
      </div>
      <AnimatePresence>
        {open ? (
          <motion.div
            role="menu"
            variants={variants(scaleIn)}
            initial={enabled ? "hidden" : false}
            animate={enabled ? "visible" : { opacity: 1, scale: 1 }}
            exit={enabled ? "exit" : undefined}
            style={{ transformOrigin: align === "right" ? "top right" : "top left" }}
            transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
            className={cn(
              "absolute z-40 mt-2 min-w-48 rounded-[var(--ea-radius-md)] ea-surface-elevated p-1.5",
              align === "right" ? "right-0" : "left-0"
            )}
          >
            {items.map((item) => (
              <motion.button
                key={item.id}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                whileTap={item.disabled ? undefined : tapProps.whileTap}
                onClick={() => {
                  setOpen(false);
                  item.onSelect();
                }}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-[var(--radius-control)] px-3 py-2 text-left text-xs font-medium cursor-pointer transition-colors duration-150",
                  "hover:bg-[var(--ea-surface-hover)]",
                  "focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]",
                  "disabled:opacity-45 disabled:pointer-events-none",
                  item.danger ? "text-[var(--ea-rose-text)]" : "text-[var(--ea-ink)]"
                )}
              >
                {item.icon ? <span className="shrink-0 flex items-center">{item.icon}</span> : null}
                <span>{item.label}</span>
              </motion.button>
            ))}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
