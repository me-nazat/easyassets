"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Lenis from "lenis";

interface SmoothScrollContextValue {
  scrollTo: (target: string | number | HTMLElement, options?: { offset?: number; immediate?: boolean }) => void;
  active: boolean;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue | null>(null);

export function useSmoothScroll(): SmoothScrollContextValue {
  const ctx = useContext(SmoothScrollContext);
  return (
    ctx ?? {
      active: false,
      scrollTo: (target, options) => {
        if (typeof window === "undefined") return;
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const behavior: ScrollBehavior = options?.immediate || reduced ? "auto" : "smooth";
        if (typeof target === "number") {
          window.scrollTo({ top: target, behavior });
          return;
        }
        const el =
          typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
        if (!el) return;
        const top = el.getBoundingClientRect().top + window.scrollY + (options?.offset ?? -80);
        window.scrollTo({ top: Math.max(0, top), behavior });
      },
    }
  );
}

/**
 * Global Lenis smooth scrolling controller (lerp 0.1, wheel-only, native touch preserved).
 * Deduplicates automatically when nested and disables under `prefers-reduced-motion`.
 */
export function SmoothScroll({
  children,
  enabled = true,
}: {
  children: ReactNode;
  enabled?: boolean;
}) {
  const parentCtx = useContext(SmoothScrollContext);
  const lenisRef = useRef<Lenis | null>(null);
  const [active, setActive] = useState(false);

  const isRootController = parentCtx === null && enabled;

  useEffect(() => {
    if (!isRootController) return;
    if (typeof window === "undefined") return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;

    const lenis = new Lenis({
      lerp: 0.1,
      wheelMultiplier: 1,
      smoothWheel: true,
      syncTouch: false,
    });
    lenisRef.current = lenis;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActive(true);

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    const onAnchorClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || href.length < 2) return;
      const dest = document.querySelector<HTMLElement>(href);
      if (!dest) return;
      e.preventDefault();
      lenis.scrollTo(dest, { offset: -80 });
      window.history.replaceState(null, "", href);
    };

    const onReduceChange = (ev: MediaQueryListEvent) => {
      if (ev.matches) {
        cancelAnimationFrame(rafId);
        lenis.destroy();
        lenisRef.current = null;
        setActive(false);
      }
    };

    document.addEventListener("click", onAnchorClick);
    mq.addEventListener("change", onReduceChange);

    return () => {
      document.removeEventListener("click", onAnchorClick);
      mq.removeEventListener("change", onReduceChange);
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
      setActive(false);
    };
  }, [isRootController]);

  const scrollTo = useCallback<SmoothScrollContextValue["scrollTo"]>((target, options) => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, {
        offset: options?.offset ?? -80,
        immediate: options?.immediate,
      });
      return;
    }
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior: ScrollBehavior = options?.immediate || reduced ? "auto" : "smooth";
    if (typeof target === "number") {
      window.scrollTo({ top: target, behavior });
      return;
    }
    const el = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY + (options?.offset ?? -80);
    window.scrollTo({ top: Math.max(0, top), behavior });
  }, []);

  if (parentCtx !== null) {
    return <>{children}</>;
  }

  return (
    <SmoothScrollContext.Provider value={{ scrollTo, active }}>
      {children}
    </SmoothScrollContext.Provider>
  );
}
