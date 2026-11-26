"use client";

import type { ReactNode } from "react";
import { SWRConfig } from "swr";
import { AppProvider } from "@/contexts/AppContext";
import { SmoothScroll } from "@/components/ui/SmoothScroll";
import { AppToaster } from "@/components/ui/Toast";
import { apiFetch } from "@/lib/client-api";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <SWRConfig
      value={{
        fetcher: (url: string) => apiFetch(url),
        revalidateOnFocus: false,
        dedupingInterval: 4000,
      }}
    >
      <AppProvider>
        <SmoothScroll enabled>
          {children}
          <AppToaster />
        </SmoothScroll>
      </AppProvider>
    </SWRConfig>
  );
}
