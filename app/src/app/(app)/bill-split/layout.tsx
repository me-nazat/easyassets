import type { ReactNode } from "react";
import { buildRouteMetadata } from "@/lib/route-metadata";

export const metadata = buildRouteMetadata("billSplit", "/bill-split");

export default function RouteLayout({ children }: { children: ReactNode }) {
  return children;
}
