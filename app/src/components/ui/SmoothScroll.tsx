"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { cancelFrame, frame } from "motion-dom";
import type Lenis from "lenis";

export type ScrollStrategy = "lenis" | "native" | "auto";

interface SmoothScrollContextValue {
  scrollTo: (
    target: string | number | HTMLElement,
    options?: { offset?: number; immediate?: boolean }
  ) => void;
  pause: () => void;
  resume: () => void;
  active: boolean;
  paused: boolean;
}

export interface ScrollRuntimeTelemetry {
  strategy: ScrollStrategy;
  resolvedStrategy: "lenis" | "native";
  lenisActive: boolean;
  lerp: number | null;
  smoothWheel: boolean;
  wheelMultiplier: number | null;
  touchMultiplier: number | null;
  syncTouch: boolean;
  autoRaf: boolean;
  paused: boolean;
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
  if (attr === "full") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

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

function hasVerticallyScrollableAncestor(node: HTMLElement): boolean {
  let current: HTMLElement | null = node;
  while (current && current !== document.body && current !== document.documentElement) {
    if (current.hasAttribute("data-lenis-prevent")) return true;
    const style = window.getComputedStyle(current);
    const overflowY = style.overflowY;
    if (
      (overflowY === "auto" || overflowY === "scroll") &&
      current.scrollHeight > current.clientHeight + 1
    ) {
      return true;
    }
    current = current.parentElement;
  }
  return false;
}

function resolveAutoStrategy(): "lenis" | "native" {
  if (typeof window === "undefined") return "native";
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const wideViewport = window.innerWidth >= 1024;
  return finePointer && wideViewport ? "lenis" : "native";
}

function subscribeViewportAndPointer(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(pointer: fine)");
  mq.addEventListener("change", onStoreChange);
  window.addEventListener("resize", onStoreChange, { passive: true });
  return () => {
    mq.removeEventListener("change", onStoreChange);
    window.removeEventListener("resize", onStoreChange);
  };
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
      paused: false,
      pause: () => {},
      resume: () => {},
      scrollTo: (target, options) => nativeScrollTo(target, options, true),
    }
  );
}

/**
 * Unified single-instance scroll orchestrator for both marketing and app routes:
 * - Engages Lenis (`lerp: 0.085`, `wheelMultiplier: 0.95`, `touchMultiplier: 1.5`,
 *   `syncTouch: false`, `autoRaf: false`) only on fine pointers at `>= 1024px`.
 * - Driven strictly by Framer Motion's `frame.update(..., true)` loop with `cancelFrame` cleanup.
 * - Stops Lenis automatically whenever a modal, sheet, or command palette (`[data-ea-overlay]`) opens.
 */
export function SmoothScroll({
  children,
  enabled = true,
  strategy = "auto",
}: {
  children: ReactNode;
  enabled?: boolean;
  strategy?: ScrollStrategy;
}) {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);
  const manualPauseCountRef = useRef(0);
  const [lenisActive, setLenisActive] = useState(false);
  const [paused, setPaused] = useState(false);

  const autoResolved = useSyncExternalStore<"lenis" | "native">(
    subscribeViewportAndPointer,
    resolveAutoStrategy,
    () => "native"
  );

  const resolvedStrategy: "lenis" | "native" =
    enabled &&
    !isMotionReduced() &&
    (strategy === "lenis" || (strategy === "auto" && autoResolved === "lenis"))
      ? "lenis"
      : "native";
  const shouldUseLenis = resolvedStrategy === "lenis";

  const syncPauseState = useCallback(() => {
    const hasOverlay =
      typeof document !== "undefined" &&
      document.querySelector('[data-ea-overlay="true"]') !== null;
    const nextPaused = hasOverlay || manualPauseCountRef.current > 0;
    setPaused(nextPaused);
    if (lenisRef.current) {
      if (nextPaused) lenisRef.current.stop();
      else lenisRef.current.start();
    }
    if (typeof window !== "undefined" && window.__EA_SCROLL_STATE__) {
      window.__EA_SCROLL_STATE__.paused = nextPaused;
    }
  }, []);

  const pause = useCallback(() => {
    manualPauseCountRef.current += 1;
    syncPauseState();
  }, [syncPauseState]);

  const resume = useCallback(() => {
    manualPauseCountRef.current = Math.max(0, manualPauseCountRef.current - 1);
    syncPauseState();
  }, [syncPauseState]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    document.documentElement.dataset.scrollStrategy = resolvedStrategy;

    let cancelled = false;
    let instance: Lenis | null = null;
    let frameCallback: ((data: { timestamp: number }) => void) | null = null;
    let overlayObserver: MutationObserver | null = null;
    let resizeObserver: ResizeObserver | null = null;

    if (shouldUseLenis) {
      void import("lenis").then(({ default: LenisCtor }) => {
        if (cancelled) return;
        instance = new LenisCtor({
          lerp: 0.085,
          smoothWheel: true,
          wheelMultiplier: 0.95,
          touchMultiplier: 1.5,
          syncTouch: false,
          autoRaf: false,
          anchors: false,
          autoResize: true,
          prevent: (node: HTMLElement) =>
            Boolean(
              node.closest(
                '[data-lenis-prevent], [data-lenis-prevent-wheel], [data-lenis-prevent-touch], [role="dialog"], [role="listbox"]'
              ) || hasVerticallyScrollableAncestor(node)
            ),
        });
        lenisRef.current = instance;
        setLenisActive(true);
        window.__EA_SCROLL_STATE__ = {
          strategy,
          resolvedStrategy: "lenis",
          lenisActive: true,
          lerp: 0.085,
          smoothWheel: true,
          wheelMultiplier: 0.95,
          touchMultiplier: 1.5,
          syncTouch: false,
          autoRaf: false,
          paused: false,
        };

        frameCallback = (data: { timestamp: number }) => {
          instance?.raf(data.timestamp);
        };
        frame.update(frameCallback, true);

        syncPauseState();

        overlayObserver = new MutationObserver(() => {
          syncPauseState();
        });
        overlayObserver.observe(document.body, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ["data-ea-overlay"],
        });

        if (typeof ResizeObserver !== "undefined") {
          resizeObserver = new ResizeObserver(() => {
            instance?.resize();
          });
          resizeObserver.observe(document.body);
        }
      });
    } else {
      window.__EA_SCROLL_STATE__ = {
        strategy,
        resolvedStrategy: "native",
        lenisActive: false,
        lerp: null,
        smoothWheel: false,
        wheelMultiplier: null,
        touchMultiplier: null,
        syncTouch: false,
        autoRaf: false,
        paused: false,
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
        lenisRef.current.scrollTo(exactDestY, {
          immediate,
          force: true,
          duration: immediate ? 0 : 0.72,
          easing: (t) => 1 - Math.pow(1 - t, 3),
        });
      } else {
        nativeScrollTo(dest, { offset: targetOffset, immediate }, enabled);
      }
      window.history.replaceState(null, "", href);
    };

    document.addEventListener("click", onAnchorClick);

    return () => {
      cancelled = true;
      document.removeEventListener("click", onAnchorClick);
      overlayObserver?.disconnect();
      resizeObserver?.disconnect();
      if (frameCallback) {
        cancelFrame(frameCallback);
      }
      if (instance) {
        instance.destroy();
      }
      lenisRef.current = null;
      setLenisActive(false);
      setPaused(false);
      delete document.documentElement.dataset.scrollStrategy;
    };
  }, [enabled, resolvedStrategy, shouldUseLenis, strategy, syncPauseState]);

  useEffect(() => {
    lenisRef.current?.resize();
  }, [pathname]);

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
        lenisRef.current.scrollTo(target, { offset: lenisOffset, immediate, force: true });
        return;
      }
      nativeScrollTo(target, { offset: baseOffset, immediate }, enabled);
    },
    [enabled]
  );

  return (
    <SmoothScrollContext.Provider value={{ scrollTo, pause, resume, active: enabled && lenisActive, paused }}>
      {children}
    </SmoothScrollContext.Provider>
  );
}
