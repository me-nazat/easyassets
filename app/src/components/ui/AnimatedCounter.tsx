"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/currency";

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
 * RequestAnimationFrame-driven numeric counter with tabular numerals and reduced-motion support.
 */
export function AnimatedCounter({
  value,
  currency,
  compact = false,
  decimals,
  prefix = "",
  suffix = "",
  durationMs = 560,
  className,
}: AnimatedCounterProps) {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState<number>(value);
  const prevRef = useRef<number>(0);

  useEffect(() => {
    if (prefersReduced) {
      setTimeout(() => {
        setDisplay(value);
        prevRef.current = value;
      }, 0);
      return;
    }

    const from = prevRef.current;
    const delta = value - from;
    if (Math.abs(delta) < 0.001) {
      setDisplay(value);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / durationMs, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(from + delta * eased);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = value;
        setDisplay(value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs, prefersReduced]);

  const text = currency
    ? formatCurrency(display, currency, { compact, decimals })
    : `${prefix}${new Intl.NumberFormat("en-US", {
        maximumFractionDigits: decimals ?? (Number.isInteger(value) ? 0 : 1),
      }).format(display)}${suffix}`;

  return <span className={cn("tabular-nums", className)}>{text}</span>;
}
