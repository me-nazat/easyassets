import type { ReactNode } from "react";
import { buildRouteMetadata } from "@/lib/route-metadata";

export const metadata = buildRouteMetadata("accounts", "/accounts");

export default function RouteLayout({ children }: { children: ReactNode }) {
  return children;
}
