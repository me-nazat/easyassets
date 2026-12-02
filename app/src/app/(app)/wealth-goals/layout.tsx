import type { ReactNode } from "react";
import { buildRouteMetadata } from "@/lib/route-metadata";

export const metadata = buildRouteMetadata("wealthGoals", "/wealth-goals");

export default function RouteLayout({ children }: { children: ReactNode }) {
  return children;
}
