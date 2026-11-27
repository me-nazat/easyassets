"use client";

import { useEffect, useRef, useState } from "react";
import { useMotionValue, useSpring } from "framer-motion";
import { SPRINGS, useMotionSafe } from "@/lib/motion";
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
  className?: string;
}

/**
 * Spring-driven numeric counter with tabular numerals.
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
  className,
}: AnimatedCounterProps) {
  const { enabled } = useMotionSafe();
  const [display, setDisplay] = useState<number>(value);
  const lastTargetRef = useRef<number | null>(null);

  const mv = useMotionValue(value);
  const springVal = useSpring(mv, {
    stiffness: SPRINGS.counter.stiffness,
    damping: SPRINGS.counter.damping,
    mass: SPRINGS.counter.mass,
  });

  useEffect(() => {
    const unsub = springVal.on("change", (latest) => {
      const normalized = Math.abs(latest) < 0.0005 ? 0 : latest;
      setDisplay(normalized);
    });
    return () => unsub();
  }, [springVal]);

  useEffect(() => {
    if (!enabled) {
      lastTargetRef.current = value;
      mv.jump(value);
      return;
    }

    if (lastTargetRef.current === null) {
      lastTargetRef.current = value;
      if (value !== 0) {
        mv.jump(0);
        mv.set(value);
      } else {
        mv.jump(0);
      }
      return;
    }

    if (Math.abs(value - lastTargetRef.current) < 0.0005) {
      return;
    }

    lastTargetRef.current = value;
    mv.set(value);
  }, [value, enabled, mv]);

  const effective = enabled ? display : value;
  const safeVal = Math.abs(effective) < 0.0005 ? 0 : effective;

  if (currency) {
    return (
      <span className={cn("tabular-nums", className)}>
        {prefix}
        <Money value={safeVal} currency={currency} compact={compact} decimals={decimals} />
        {suffix}
      </span>
    );
  }

  const text = `${prefix}${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: decimals ?? (Number.isInteger(value) ? 0 : 1),
  }).format(safeVal)}${suffix}`;

  return <span className={cn("tabular-nums", className)}>{text}</span>;
}
