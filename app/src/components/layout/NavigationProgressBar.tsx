"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";

function RouteCommitWatcher({ onCommit }: { onCommit: () => void }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchKey = searchParams?.toString() ?? "";
  const firstMountRef = useRef(true);

  useEffect(() => {
    if (firstMountRef.current) {
      firstMountRef.current = false;
      return;
    }
    onCommit();
  }, [onCommit, pathname, searchKey]);

  return null;
}

/**
 * Keeps the outgoing route cleanly on screen during navigation while indicating
 * active route resolution via a crisp 2px gold progress bar with trickle easing.
 */
export function NavigationProgressBar() {
  const { off } = useMotionSafe();
  const [active, setActive] = useState(false);
  const [progress, setProgress] = useState(0);
  const trickleTimerRef = useRef<number | null>(null);
  const finishTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (trickleTimerRef.current !== null) {
      window.clearInterval(trickleTimerRef.current);
      trickleTimerRef.current = null;
    }
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
  }, []);

  const beginProgress = useCallback(() => {
    clearTimers();
    setActive(true);
    setProgress(0.18);
    trickleTimerRef.current = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 0.86) return prev;
        const step = Math.max(0.015, (0.9 - prev) * 0.24);
        return Math.min(0.86, Number((prev + step).toFixed(3)));
      });
    }, 180);
  }, [clearTimers]);

  const completeProgress = useCallback(() => {
    if (trickleTimerRef.current !== null) {
      window.clearInterval(trickleTimerRef.current);
      trickleTimerRef.current = null;
    }
    setActive((wasActive) => {
      if (!wasActive) return false;
      setProgress(1);
      if (finishTimerRef.current !== null) window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = window.setTimeout(() => {
        setActive(false);
        setProgress(0);
      }, 220);
      return true;
    });
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const link = target?.closest<HTMLAnchorElement>("a[href]");
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      const rawHref = link.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#")) return;
      try {
        const destUrl = new URL(link.href, window.location.href);
        if (destUrl.origin !== window.location.origin) return;
        const currentFull = `${window.location.pathname}${window.location.search}`;
        const nextFull = `${destUrl.pathname}${destUrl.search}`;
        if (currentFull === nextFull) return;
        beginProgress();
      } catch {
        // Ignore malformed URLs
      }
    };

    const onManualStart = () => beginProgress();
    const onManualDone = () => completeProgress();

    document.addEventListener("click", onClick, true);
    window.addEventListener("ea:nav-start", onManualStart);
    window.addEventListener("ea:nav-done", onManualDone);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("ea:nav-start", onManualStart);
      window.removeEventListener("ea:nav-done", onManualDone);
      clearTimers();
    };
  }, [beginProgress, clearTimers, completeProgress]);

  return (
    <>
      <Suspense fallback={null}>
        <RouteCommitWatcher onCommit={completeProgress} />
      </Suspense>
      <div
        role="progressbar"
        aria-hidden={!active}
        aria-label="Route loading progress"
        aria-valuenow={Math.round(progress * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
        className={cn(
          "pointer-events-none fixed inset-x-0 top-0 z-[70] h-[2px] overflow-hidden transition-opacity duration-200",
          active ? "opacity-100" : "opacity-0"
        )}
      >
        <div
          className={cn(
            "h-full w-full origin-left bg-[image:var(--ea-foil-gradient)] shadow-[0_0_8px_rgba(221,176,74,0.55)]",
            !off && "transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          )}
          style={{ transform: `scaleX(${active ? progress : 0})` }}
        />
      </div>
    </>
  );
}
