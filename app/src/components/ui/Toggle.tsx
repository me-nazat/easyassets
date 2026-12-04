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
            ? "bg-[#1A1C20] border-[#141517] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_2px_8px_rgba(17,18,20,0.20)] dark:bg-[#F5F2EB] dark:border-white/60 dark:shadow-[inset_0_1px_0_#ffffff,0_2px_10px_rgba(0,0,0,0.45)]"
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
            "relative inline-flex h-5 w-5 items-center justify-center rounded-full border shadow-[0_2px_6px_rgba(17,18,20,0.28),inset_0_1px_0_rgba(255,255,255,0.85)]",
            checked
              ? "bg-[#FAF8F4] border-black/15 dark:bg-[#111214] dark:border-black/25 dark:shadow-[0_1px_4px_rgba(0,0,0,0.35)]"
              : "bg-[#FFFDF8] border-[var(--ea-border-strong)] dark:bg-[#D5D8DF] dark:border-white/25"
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
