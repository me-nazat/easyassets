"use client";

import { useEffect, useRef, useState } from "react";
import { useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { formatCurrency } from "@/lib/currency";
import { MOTION } from "@/lib/motion";
import { cn } from "@/lib/utils";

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
 * Re-animates only when `value` changes meaningfully (ignores unchanged SWR revalidations)
 * and resolves instantaneously when `prefers-reduced-motion` is enabled.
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
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState<number>(value);
  const lastTargetRef = useRef<number>(0);
  const mountedRef = useRef(false);

  const mv = useMotionValue(0);
  const springVal = useSpring(mv, MOTION.countUp.spring);

  useEffect(() => {
    const unsub = springVal.on("change", (latest) => {
      setDisplay(latest);
    });
    return () => unsub();
  }, [springVal]);

  useEffect(() => {
    if (prefersReduced) {
      lastTargetRef.current = value;
      mv.jump(value);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDisplay(value);
      mountedRef.current = true;
      return;
    }

    if (!mountedRef.current) {
      mountedRef.current = true;
      lastTargetRef.current = value;
      mv.jump(0);
      mv.set(value);
      return;
    }

    if (Math.abs(value - lastTargetRef.current) < 0.001) {
      return;
    }

    lastTargetRef.current = value;
    mv.set(value);
  }, [value, prefersReduced, mv]);

  const text = currency
    ? formatCurrency(display, currency, { compact, decimals })
    : `${prefix}${new Intl.NumberFormat("en-US", {
        maximumFractionDigits: decimals ?? (Number.isInteger(value) ? 0 : 1),
      }).format(display)}${suffix}`;

  return <span className={cn("tabular-nums", className)}>{text}</span>;
}
