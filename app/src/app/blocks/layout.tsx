import type { ReactNode } from "react";
import { buildRouteMetadata } from "@/lib/route-metadata";

export const metadata = buildRouteMetadata("blocks", "/blocks");

export default function RouteLayout({ children }: { children: ReactNode }) {
  return children;
}
