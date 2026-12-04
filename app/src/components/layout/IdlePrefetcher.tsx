"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

const MARKETING_PREFETCH_ROUTES = ["/dashboard", "/login", "/register"] as const;
const APP_PREFETCH_ROUTES = [
  "/dashboard",
  "/transactions",
  "/my-month",
  "/analytics",
  "/reports",
  "/settings",
] as const;

/**
 * Prefetches likely next route bundles and heavy chart modules strictly inside
 * `requestIdleCallback` after first paint so initial load and scrolling stay fast.
 */
export function IdlePrefetcher() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined") return;

    let cancelled = false;
    let timeoutId: number | null = null;
    let idleId: number | null = null;

    const runPrefetch = () => {
      if (cancelled) return;
      const isMarketing = pathname === "/" || pathname === "/login" || pathname === "/register";
      const routes = isMarketing ? MARKETING_PREFETCH_ROUTES : APP_PREFETCH_ROUTES;
      for (const route of routes) {
        if (route !== pathname) {
          router.prefetch(route);
        }
      }
      if (!isMarketing) {
        void import("@/components/charts/WealthCharts").catch(() => {});
        void import("@/components/charts/ActivityHeatmap").catch(() => {});
      }
    };

    const scheduleIdle = () => {
      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(runPrefetch, { timeout: 2500 });
      } else {
        timeoutId = window.setTimeout(runPrefetch, 900);
      }
    };

    if (document.readyState === "complete") {
      timeoutId = window.setTimeout(scheduleIdle, 600);
    } else {
      window.addEventListener("load", scheduleIdle, { once: true });
    }

    return () => {
      cancelled = true;
      window.removeEventListener("load", scheduleIdle);
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      if (idleId !== null && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
      }
    };
  }, [pathname, router]);

  return null;
}
