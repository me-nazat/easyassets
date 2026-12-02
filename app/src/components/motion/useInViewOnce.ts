"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Tracks live viewport intersection via IntersectionObserver so ambient
 * animations pause off-screen (M1) and entrance sequences remain lazy.
 * SSR-safe: never reads `window` during render.
 */
export function useInViewOnce<T extends HTMLElement = HTMLDivElement>(options?: {
  rootMargin?: string;
  threshold?: number;
  once?: boolean;
}) {
  const ref = useRef<T | null>(null);
  const [state, setState] = useState({ inView: false, hasEntered: false });

  const rootMargin = options?.rootMargin ?? "0px 0px -40px 0px";
  const threshold = options?.threshold ?? 0.05;
  const once = options?.once ?? false;

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setState({ inView: true, hasEntered: true });
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const intersecting = entry.isIntersecting;
        setState((prev) => ({
          inView: intersecting,
          hasEntered: prev.hasEntered || intersecting,
        }));
        if (intersecting && once) observer.disconnect();
      },
      { rootMargin, threshold }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [rootMargin, threshold, once]);

  return { ref, inView: state.inView, hasEntered: state.hasEntered };
}
