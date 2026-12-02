"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";

const DEFAULT_HEADER_HEIGHT_PX = 65;

/**
 * Single source of truth for sticky header geometry across marketing and app routes.
 * Measures the active `[data-app-header="true"]` (or `<header>`) with ResizeObserver
 * and writes `--app-header-h` and `--app-header-h-mobile` onto `:root`.
 */
export function HeaderHeightProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const rootStyle = document.documentElement.style;

    const syncHeights = () => {
      const desktopHeader =
        document.querySelector<HTMLElement>('[data-app-header="true"]') ??
        document.querySelector<HTMLElement>("header");
      const mobileBar = document.querySelector<HTMLElement>('[data-mobile-bar="true"]');

      const headerRect = desktopHeader?.getBoundingClientRect();
      const headerHeight =
        headerRect && headerRect.height > 0 ? Math.round(headerRect.height) : DEFAULT_HEADER_HEIGHT_PX;

      rootStyle.setProperty("--app-header-h", `${headerHeight}px`);

      if (mobileBar) {
        const mobileRect = mobileBar.getBoundingClientRect();
        if (mobileRect.height > 0) {
          rootStyle.setProperty("--app-header-h-mobile", `${Math.round(mobileRect.height)}px`);
        }
      }
    };

    syncHeights();
    const rafId = window.requestAnimationFrame(syncHeights);

    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => syncHeights()) : null;

    if (observer) {
      const desktopHeader =
        document.querySelector<HTMLElement>('[data-app-header="true"]') ??
        document.querySelector<HTMLElement>("header");
      const mobileBar = document.querySelector<HTMLElement>('[data-mobile-bar="true"]');
      if (desktopHeader) observer.observe(desktopHeader);
      if (mobileBar) observer.observe(mobileBar);
    }

    window.addEventListener("resize", syncHeights, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener("resize", syncHeights);
    };
  }, [pathname]);

  return <>{children}</>;
}
