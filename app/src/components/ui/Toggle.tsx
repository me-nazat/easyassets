"use client";

import { useEffect, useId, useRef, useState } from "react";
import { motion } from "framer-motion";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { MicroBurst, useTactileProps } from "./motion-primitives";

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
  const prevCheckedRef = useRef(checked);
  const [burstKey, setBurstKey] = useState(0);

  useEffect(() => {
    if (!prevCheckedRef.current && checked) {
      setBurstKey((k) => k + 1);
    }
    prevCheckedRef.current = checked;
  }, [checked]);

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
          "ea-focus-outline ea-hit-expand group relative inline-flex h-7 w-12 shrink-0 items-center rounded-[var(--radius-pill)] border transition-[background-color,border-color] duration-[var(--duration-hover)] cursor-pointer px-1",
          "disabled:opacity-45 disabled:cursor-not-allowed disabled:pointer-events-none",
          checked
            ? "bg-primary border-primary hover:brightness-110"
            : "bg-[var(--ea-surface-2)] border-[var(--ea-border-strong)] hover:border-[var(--ea-border-interactive)]"
        )}
      >
        <motion.span
          animate={
            enabled
              ? {
                x: checked ? 20 : 0,
                scaleX: checked ? [1, 1.24, 0.94, 1] : [1, 1.18, 0.96, 1],
                scaleY: checked ? [1, 0.86, 1.04, 1] : [1, 0.9, 1.03, 1],
              }
              : { x: checked ? 20 : 0 }
          }
          transition={
            enabled
              ? {
                x: SPRINGS.snappy,
                scaleX: { duration: MOTION.durations.small, ease: MOTION.easings.smoothOut },
                scaleY: { duration: MOTION.durations.small, ease: MOTION.easings.smoothOut },
              }
              : INSTANT_TRANSITION
          }
          className="relative inline-flex h-5 w-5 items-center justify-center rounded-full bg-white shadow-sm"
        >
          <MicroBurst triggerKey={burstKey} tone="emerald" radius={16} />
        </motion.span>
      </motion.button>
    </div>
  );
}
