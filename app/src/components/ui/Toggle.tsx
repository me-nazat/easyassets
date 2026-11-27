"use client";

import { useId } from "react";
import { motion } from "framer-motion";
import { INSTANT_TRANSITION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useTactileProps } from "./motion-primitives";

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  id?: string;
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  id,
}: ToggleProps) {
  const autoId = useId();
  const toggleId = id ?? autoId;
  const { enabled } = useMotionSafe();
  const chipTap = useTactileProps("chip", disabled);

  return (
    <div className="flex items-center justify-between gap-4">
      {(label || description) && (
        <label
          htmlFor={toggleId}
          className={cn(
            "space-y-0.5",
            disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
          )}
        >
          {label ? (
            <span className="block text-sm font-medium text-[var(--ea-ink)]">{label}</span>
          ) : null}
          {description ? (
            <span className="block text-xs text-[var(--ea-ink-muted)]">{description}</span>
          ) : null}
        </label>
      )}
      <motion.button
        id={toggleId}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        whileTap={chipTap.whileTap}
        transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
        onClick={() => onChange(!checked)}
        className={cn(
          "group relative inline-flex h-7 w-12 shrink-0 items-center rounded-[var(--radius-pill)] border transition-[background-color,border-color,box-shadow] duration-150 cursor-pointer px-1",
          "focus-visible:outline-none focus-visible:shadow-[var(--ea-focus-ring)]",
          "disabled:opacity-45 disabled:cursor-not-allowed disabled:pointer-events-none",
          checked
            ? "bg-primary border-primary hover:brightness-110"
            : "bg-[var(--ea-surface-2)] border-[var(--ea-border-strong)] hover:border-[var(--ea-border-interactive)]"
        )}
      >
        <motion.span
          animate={{ x: checked ? 20 : 0 }}
          transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
          className="inline-block h-5 w-5 rounded-full bg-white shadow-sm"
        />
      </motion.button>
    </div>
  );
}
