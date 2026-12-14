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
  loading?: boolean;
  id?: string;
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  loading = false,
  id,
}: ToggleProps) {
  const autoId = useId();
  const toggleId = id ?? autoId;
  const { enabled } = useMotionSafe();
  const isDisabled = Boolean(disabled || loading);
  const chipTap = useTactileProps("chip", isDisabled);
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
            isDisabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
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
        aria-busy={loading || undefined}
        disabled={isDisabled}
        whileTap={chipTap.whileTap}
        transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
        onClick={() => onChange(!checked)}
        className={cn(
          "ea-focus-outline ea-hit-expand group relative inline-flex h-7 w-12 shrink-0 items-center rounded-[var(--radius-pill)] border transition-[background-color,border-color,box-shadow] duration-[var(--duration-hover)] cursor-pointer px-1",
          "disabled:opacity-45 disabled:cursor-not-allowed disabled:pointer-events-none",
          checked
            ? "bg-[var(--ea-ink)] border-[var(--ea-ink)] shadow-[inset_0_1px_0_rgba(255,254,250,0.14),var(--ea-shadow-thumb)] dark:shadow-[inset_0_1px_0_rgba(232,211,160,0.16),var(--ea-shadow-thumb)]"
            : "bg-[var(--ea-surface-sunken)] border-[var(--ea-border-strong)] hover:border-[var(--ea-border-interactive)]"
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
          className={cn(
            "relative inline-flex h-5 w-5 items-center justify-center rounded-full border shadow-[var(--ea-shadow-thumb)]",
            checked
              ? "bg-[var(--ea-surface)] border-[var(--ea-border)] shadow-[var(--ea-shadow-thumb),inset_0_1px_0_rgba(255,254,250,0.7)] dark:bg-[var(--ea-surface-3)] dark:border-[var(--ea-border-strong)]"
              : "bg-[var(--ea-surface-3)] border-[var(--ea-border-strong)]"
          )}
        >
          {loading ? (
            <span
              aria-hidden="true"
              className="h-3 w-3 animate-spin rounded-full border-[1.5px] border-[var(--ea-border-strong)] border-t-[var(--ea-ink)]"
            />
          ) : null}
          <MicroBurst triggerKey={burstKey} tone="primary" radius={16} />
        </motion.span>
      </motion.button>
    </div>
  );
}
