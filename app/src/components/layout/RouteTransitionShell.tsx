"use client";

import { useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { LayoutRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { AnimatePresence, motion } from "framer-motion";
import { INSTANT_TRANSITION, pageTransitionVariants, useMotionSafe } from "@/lib/motion";
import { useSmoothScroll } from "@/components/ui/SmoothScroll";

/**
 * Freezes Next.js App Router's `LayoutRouterContext` for an exiting subtree so
 * outgoing pages complete their 220ms fade + 8px lift without flashing the new page.
 */
function FrozenRouter({ children }: { children: ReactNode }) {
  const currentContext = useContext(LayoutRouterContext);
  const [frozenContext] = useState(() => currentContext);

  if (!frozenContext) {
    return <>{children}</>;
  }

  return (
    <LayoutRouterContext.Provider value={frozenContext}>
      {children}
    </LayoutRouterContext.Provider>
  );
}

/**
 * App route transition shell (~420ms in / ~220ms out):
 * - Outgoing page fades and lifts 8px cleanly before unmounting.
 * - Forward navigations scroll to top (`0`), while browser back/forward restores
 *   saved scroll offsets (`scrollPositionsRef`) once the exit settles.
 * - Route entrances always play cleanly under `full` motion (never skipped by visit count).
 */
export function RouteTransitionShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { enabled } = useMotionSafe();
  const { scrollTo } = useSmoothScroll();

  const scrollPositionsRef = useRef<Map<string, number>>(new Map());
  const prevPathnameRef = useRef(pathname);
  const isPopStateRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onPopState = () => {
      isPopStateRef.current = true;
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Track last active scroll offset for the route we are leaving
  useEffect(() => {
    const prevPath = prevPathnameRef.current;
    if (prevPath !== pathname) {
      prevPathnameRef.current = pathname;
    }
    const saveCurrentScroll = () => {
      scrollPositionsRef.current.set(pathname, window.scrollY);
    };
    window.addEventListener("scroll", saveCurrentScroll, { passive: true });
    return () => {
      saveCurrentScroll();
      window.removeEventListener("scroll", saveCurrentScroll);
    };
  }, [pathname]);

  const applyScrollRestoration = () => {
    if (typeof window === "undefined") return;
    const isBackOrForward = isPopStateRef.current;
    isPopStateRef.current = false;

    if (isBackOrForward) {
      const saved = scrollPositionsRef.current.get(pathname);
      if (typeof saved === "number") {
        scrollTo(saved, { immediate: true });
      }
      return;
    }

    if (!window.location.hash) {
      scrollTo(0, { immediate: true });
    }
  };

  if (!enabled) {
    return <>{children}</>;
  }

  return (
    <AnimatePresence
      mode="wait"
      initial={false}
      onExitComplete={applyScrollRestoration}
    >
      <motion.div
        key={pathname}
        variants={pageTransitionVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        transition={enabled ? undefined : INSTANT_TRANSITION}
      >
        <FrozenRouter>{children}</FrozenRouter>
      </motion.div>
    </AnimatePresence>
  );
}
