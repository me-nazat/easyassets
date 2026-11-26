"use client";

import type { ReactNode } from "react";
import { SWRConfig } from "swr";
import { AppProvider } from "@/contexts/AppContext";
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
        {children}
        <AppToaster />
      </AppProvider>
    </SWRConfig>
  );
}
