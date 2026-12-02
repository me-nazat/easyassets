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
import type Lenis from "lenis";

export type ScrollStrategy = "lenis" | "native" | "auto";

interface SmoothScrollContextValue {
  scrollTo: (
    target: string | number | HTMLElement,
    options?: { offset?: number; immediate?: boolean }
  ) => void;
  active: boolean;
}

export interface ScrollRuntimeTelemetry {
  strategy: ScrollStrategy;
  resolvedStrategy: "lenis" | "native";
  lenisActive: boolean;
  lerp: number | null;
  smoothWheel: boolean;
  syncTouch: boolean;
}

declare global {
  interface Window {
    __EA_SCROLL_STATE__?: ScrollRuntimeTelemetry;
  }
}

const SmoothScrollContext = createContext<SmoothScrollContextValue | null>(null);

function isMotionReduced(): boolean {
  if (typeof window === "undefined") return true;
  const attr = document.documentElement.dataset.motion;
  if (attr === "reduced" || attr === "off") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Computes the combined sticky header clearance + breathing gap dynamically
 * from `--app-header-h` and `--ea-anchor-gap` on `:root`.
 */
/**
 * Computes CSS scroll-padding-top + target scroll-margin-top already accounted
 * for by Lenis >= 1.3 when passing an Element directly to `lenis.scrollTo`.
 */
function getElementCssScrollClearance(el: Element): number {
  if (typeof window === "undefined") return 0;
  const targetStyle = window.getComputedStyle(el);
  const rootStyle = window.getComputedStyle(document.documentElement);
  const margin = Number.parseFloat(targetStyle.scrollMarginTop);
  const padding = Number.parseFloat(rootStyle.scrollPaddingTop);
  return (Number.isFinite(margin) ? margin : 0) + (Number.isFinite(padding) ? padding : 0);
}

function getHeaderAnchorOffsetPx(): number {
  if (typeof window === "undefined") return 0;
  const rootStyles = window.getComputedStyle(document.documentElement);
  const headerEl =
    document.querySelector<HTMLElement>('[data-app-header="true"]') ??
    document.querySelector<HTMLElement>("header");
  const measuredVar = Number.parseFloat(rootStyles.getPropertyValue("--app-header-h"));
  const headerH =
    Number.isFinite(measuredVar) && measuredVar > 0
      ? measuredVar
      : Math.round(headerEl?.getBoundingClientRect().height ?? 0);
  const gapVar = Number.parseFloat(rootStyles.getPropertyValue("--ea-anchor-gap"));
  const gap = Number.isFinite(gapVar) ? gapVar : 16;
  return headerH + gap;
}

export { getHeaderAnchorOffsetPx };

function resolveAutoStrategy(): "lenis" | "native" {
  if (typeof window === "undefined") return "native";
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const wideViewport = window.innerWidth >= 1024;
  return finePointer && wideViewport ? "lenis" : "native";
}

function nativeScrollTo(
  target: string | number | HTMLElement,
  options?: { offset?: number; immediate?: boolean },
  enabled = true
) {
  if (typeof window === "undefined") return;
  const behavior: ScrollBehavior =
    options?.immediate || !enabled || isMotionReduced() ? "auto" : "smooth";
  if (typeof target === "number") {
    window.scrollTo({ top: Math.max(0, target), behavior });
    return;
  }
  const el = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
  if (!el) return;
  const offset = options?.offset ?? -getHeaderAnchorOffsetPx();
  const top = el.getBoundingClientRect().top + window.scrollY + offset;
  window.scrollTo({ top: Math.max(0, top), behavior });
}

export function useSmoothScroll(): SmoothScrollContextValue {
  const ctx = useContext(SmoothScrollContext);
  return (
    ctx ?? {
      active: false,
      scrollTo: (target, options) => nativeScrollTo(target, options, true),
    }
  );
}

/**
 * Route-scoped scroll orchestrator supporting `"lenis" | "native" | "auto"`.
 * - Marketing routes use `"lenis"` (`lerp: 0.2`, `smoothWheel: true`, `syncTouch: true`).
 * - App routes use `"native"` with zero wheel interception or Lenis bundle overhead.
 * - Both paths align `#anchor` jumps cleanly to `headerBottom + --ea-anchor-gap`.
 */
export function SmoothScroll({
  children,
  enabled = true,
  strategy = "native",
}: {
  children: ReactNode;
  enabled?: boolean;
  strategy?: ScrollStrategy;
}) {
  const lenisRef = useRef<Lenis | null>(null);
  const [lenisActive, setLenisActive] = useState(false);

  const shouldUseLenis =
    enabled &&
    !isMotionReduced() &&
    (strategy === "lenis" || (strategy === "auto" && resolveAutoStrategy() === "lenis"));

  useEffect(() => {
    if (typeof window === "undefined") return;

    const effectiveStrategy = shouldUseLenis ? "lenis" : "native";
    document.documentElement.dataset.scrollStrategy = effectiveStrategy;

    let cancelled = false;
    let rafId = 0;
    let instance: Lenis | null = null;

    if (shouldUseLenis) {
      void import("lenis").then(({ default: LenisCtor }) => {
        if (cancelled) return;
        instance = new LenisCtor({
          lerp: 0.2,
          smoothWheel: true,
          syncTouch: true,
          anchors: false,
          autoResize: true,
          prevent: (node: HTMLElement) =>
            Boolean(
              node.closest(
                '[data-lenis-prevent], [role="dialog"], [role="listbox"], .overflow-y-auto, .overflow-x-auto'
              )
            ),
        });
        lenisRef.current = instance;
        setLenisActive(true);
        window.__EA_SCROLL_STATE__ = {
          strategy,
          resolvedStrategy: "lenis",
          lenisActive: true,
          lerp: 0.2,
          smoothWheel: true,
          syncTouch: true,
        };

        const tick = (time: number) => {
          if (cancelled || !instance) return;
          instance.raf(time);
          rafId = window.requestAnimationFrame(tick);
        };
        rafId = window.requestAnimationFrame(tick);
      });
    } else {
      window.__EA_SCROLL_STATE__ = {
        strategy,
        resolvedStrategy: "native",
        lenisActive: false,
        lerp: null,
        smoothWheel: false,
        syncTouch: false,
      };
    }

    const onAnchorClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || href.length < 2) return;
      const dest = document.querySelector<HTMLElement>(href);
      if (!dest) return;
      e.preventDefault();

      const targetOffset = -getHeaderAnchorOffsetPx();
      const immediate = !enabled || isMotionReduced();

      if (lenisRef.current) {
        lenisRef.current.resize();
        const exactDestY = Math.max(
          0,
          Math.round(dest.getBoundingClientRect().top + window.scrollY + targetOffset)
        );
        lenisRef.current.scrollTo(exactDestY, { immediate });
      } else {
        nativeScrollTo(dest, { offset: targetOffset, immediate }, enabled);
      }
      window.history.replaceState(null, "", href);
    };

    document.addEventListener("click", onAnchorClick);

    return () => {
      cancelled = true;
      document.removeEventListener("click", onAnchorClick);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (instance) {
        instance.destroy();
      }
      lenisRef.current = null;
      setLenisActive(false);
      delete document.documentElement.dataset.scrollStrategy;
    };
  }, [enabled, strategy, shouldUseLenis]);

  const scrollTo = useCallback<SmoothScrollContextValue["scrollTo"]>(
    (target, options) => {
      const baseOffset = options?.offset ?? -getHeaderAnchorOffsetPx();
      const immediate = options?.immediate || !enabled || isMotionReduced();
      if (lenisRef.current) {
        let lenisOffset = baseOffset;
        if (options?.offset === undefined && typeof target !== "number") {
          const el =
            typeof target === "string"
              ? document.querySelector<HTMLElement>(target)
              : target;
          if (el) {
            lenisOffset += getElementCssScrollClearance(el);
          }
        }
        lenisRef.current.scrollTo(target, { offset: lenisOffset, immediate });
        return;
      }
      nativeScrollTo(target, { offset: baseOffset, immediate }, enabled);
    },
    [enabled]
  );

  return (
    <SmoothScrollContext.Provider value={{ scrollTo, active: enabled && lenisActive }}>
      {children}
    </SmoothScrollContext.Provider>
  );
}
