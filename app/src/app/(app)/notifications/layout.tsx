import type { ReactNode } from "react";
import { buildRouteMetadata } from "@/lib/route-metadata";

export const metadata = buildRouteMetadata("notifications", "/notifications");

export default function RouteLayout({ children }: { children: ReactNode }) {
  return children;
}
