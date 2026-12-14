"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useMotionValue } from "framer-motion";
import { MOTION, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { Money } from "./Money";

interface AnimatedCounterProps {
  value: number;
  currency?: string;
  compact?: boolean;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
  frequencyKey?: string;
  className?: string;
}

export function resolveCounterDeltaDirection(prev: number, next: number): "up" | "down" | "flat" {
  const diff = next - prev;
  if (Math.abs(diff) < 0.005) return "flat";
  return diff > 0 ? "up" : "down";
}

/**
 * Diff-gated numeric counter with initial rollup, 400ms change tween, and 600ms direction tint.
 * Uses organic slow-in/slow-out easing and honors visit-frequency skip for frequent revisits.
 * Currency values delegate to <Money> so U+09F3 (৳) renders with native Bengali
 * baseline metrics instead of mismatched system fallback.
 */
export function AnimatedCounter({
  value,
  currency,
  compact = false,
  decimals,
  prefix = "",
  suffix = "",
  durationMs,
  frequencyKey,
  className,
}: AnimatedCounterProps) {
  const { enabled, skipEntrance } = useMotionSafe({ frequencyKey, threshold: 4 });
  const [display, setDisplay] = useState<number>(value);
  const [tintDir, setTintDir] = useState<"up" | "down" | null>(null);
  const lastTargetRef = useRef<number | null>(null);
  const tintTimerRef = useRef<number | null>(null);

  const mv = useMotionValue(value);

  useEffect(() => {
    const unsub = mv.on("change", (latest) => {
      const normalized = Math.abs(latest) < 0.0005 ? 0 : latest;
      setDisplay(normalized);
    });
    return () => unsub();
  }, [mv]);

  useEffect(() => {
    return () => {
      if (tintTimerRef.current !== null) {
        window.clearTimeout(tintTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!enabled) {
      lastTargetRef.current = value;
      mv.jump(value);
      return;
    }

    if (lastTargetRef.current === null) {
      lastTargetRef.current = value;
      if (value !== 0 && !skipEntrance) {
        mv.jump(0);
        let completed = false;
        const ctrl = animate(mv, value, {
          duration: (durationMs ?? MOTION.countUp.durationMs) / 1000,
          ease: MOTION.easings.smoothOut,
          onComplete: () => {
            completed = true;
          },
        });
        return () => {
          ctrl.stop();
          if (!completed) {
            lastTargetRef.current = null;
          }
        };
      }
      mv.jump(value);
      return;
    }

    const dir = resolveCounterDeltaDirection(lastTargetRef.current, value);
    if (dir === "flat") {
      if (Math.abs(mv.get() - value) > 0.005) {
        mv.jump(value);
      }
      return;
    }

    lastTargetRef.current = value;
    // Defer state flag off synchronous effect pass cleanly via animation start tick
    const raf = window.requestAnimationFrame(() => {
      setTintDir(dir);
      if (tintTimerRef.current !== null) window.clearTimeout(tintTimerRef.current);
      tintTimerRef.current = window.setTimeout(() => {
        setTintDir(null);
      }, MOTION.durationsMs.tintFade);
    });

    const ctrl = animate(mv, value, {
      duration: (durationMs ?? MOTION.countUp.rerollMs) / 1000,
      ease: MOTION.easings.smoothOut,
    });
    return () => {
      window.cancelAnimationFrame(raf);
      ctrl.stop();
    };
  }, [value, enabled, skipEntrance, mv, durationMs]);

  const effective = enabled ? display : value;
  const safeVal = Math.abs(effective) < 0.0005 ? 0 : effective;
  const tintClass =
    tintDir === "up"
      ? "text-[var(--ea-emerald-text)]"
      : tintDir === "down"
        ? "text-[var(--ea-rose-text)]"
        : undefined;

  if (currency) {
    return (
      <span
        data-counter-tint={tintDir ?? "idle"}
        className={cn(
          "ea-numeric tabular-nums transition-colors duration-[var(--duration-tint)]",
          className,
          tintClass
        )}
      >
        {prefix}
        <Money value={safeVal} currency={currency} compact={compact} decimals={decimals} />
        {suffix}
      </span>
    );
  }

  const text = `${prefix}${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: decimals ?? (Number.isInteger(value) ? 0 : 1),
  }).format(safeVal)}${suffix}`;

  return (
    <span
      data-counter-tint={tintDir ?? "idle"}
      className={cn(
        "ea-numeric tabular-nums transition-colors duration-[var(--duration-tint)]",
        className,
        tintClass
      )}
    >
      {text}
    </span>
  );
}
