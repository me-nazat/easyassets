"use client";

import type { ReactNode } from "react";

/**
 * Route-level entrance/exit choreography lives cleanly inside AppShell's
 * `RouteTransitionShell` (using frozen `LayoutRouterContext` + `AnimatePresence`),
 * ensuring zero visit-count skips and zero transition flashes across app routes.
 */
export default function AppTemplate({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
