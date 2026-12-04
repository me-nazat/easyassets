"use client";

import { useEffect, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { MotionConfig, MotionGlobalConfig } from "framer-motion";
import { SWRConfig } from "swr";
import { AppProvider, useAppCore } from "@/contexts/AppContext";
import { HeaderHeightProvider } from "@/components/layout/HeaderHeightProvider";
import { IdlePrefetcher } from "@/components/layout/IdlePrefetcher";
import { NavigationProgressBar } from "@/components/layout/NavigationProgressBar";
import { SmoothScroll } from "@/components/ui/SmoothScroll";
import { apiFetch } from "@/lib/client-api";
import { INSTANT_TRANSITION, SPRINGS } from "@/lib/motion";
import { installOriginTracker } from "@/lib/origin-tracker";
import { hydrateVisitFrequencyRegistry } from "@/lib/visit-frequency";

const AppToaster = dynamic(
  () => import("@/components/ui/Toast").then((m) => m.AppToaster),
  { ssr: false }
);

function MotionShell({ children }: { children: ReactNode }) {
  const { motionConfigMode, motionPreference } = useAppCore();
  const skipAnimations = motionPreference === "off";

  useEffect(() => {
    installOriginTracker();
    hydrateVisitFrequencyRegistry();
  }, []);

  useEffect(() => {
    MotionGlobalConfig.skipAnimations = skipAnimations;
  }, [skipAnimations]);

  return (
    <MotionConfig
      reducedMotion={motionConfigMode}
      skipAnimations={skipAnimations}
      transition={motionPreference === "full" ? SPRINGS.smooth : INSTANT_TRANSITION}
    >
      <HeaderHeightProvider>
        <NavigationProgressBar />
        <IdlePrefetcher />
        <SmoothScroll strategy="auto" enabled={motionPreference === "full"}>
          {children}
        </SmoothScroll>
        <AppToaster />
      </HeaderHeightProvider>
    </MotionConfig>
  );
}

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
        <MotionShell>{children}</MotionShell>
      </AppProvider>
    </SWRConfig>
  );
}
