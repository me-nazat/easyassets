import type { ReactNode } from "react";
import { buildRouteMetadata } from "@/lib/route-metadata";

export const metadata = buildRouteMetadata("benchmarks", "/benchmarks");

export default function RouteLayout({ children }: { children: ReactNode }) {
  return children;
}
