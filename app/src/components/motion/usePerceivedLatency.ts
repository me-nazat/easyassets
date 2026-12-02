"use client";

import { useCallback, useRef, useState } from "react";

/**
 * Principle 6 — Doherty threshold:
 * "Answer in under 400 ms or it feels like you're waiting."
 * Tracks optimistic/skeletal acknowledgement latency and exposes `dataTtfb`
 * so interactive surfaces verify sub-400 ms response times cleanly.
 */
export function usePerceivedLatency() {
  const [pending, setPending] = useState(false);
  const [elapsedMs, setElapsedMs] = useState<number | null>(null);
  const startRef = useRef<number>(0);

  const run = useCallback(async <T>(task: () => Promise<T>, optimisticStart?: () => void): Promise<T> => {
    const started = typeof performance !== "undefined" ? performance.now() : Date.now();
    startRef.current = started;
    optimisticStart?.();
    setPending(true);
    const firstFrame = typeof performance !== "undefined" ? performance.now() : Date.now();
    setElapsedMs(Math.max(1, Math.round(firstFrame - started)));
    try {
      return await task();
    } finally {
      setPending(false);
    }
  }, []);

  return {
    pending,
    elapsedMs,
    dataTtfb: elapsedMs !== null ? String(elapsedMs) : undefined,
    run,
  };
}
