"use client";

import { useEffect, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { MotionConfig, MotionGlobalConfig } from "framer-motion";
import { SWRConfig } from "swr";
import { AppProvider, useAppCore } from "@/contexts/AppContext";
import { SmoothScroll } from "@/components/ui/SmoothScroll";
import { apiFetch } from "@/lib/client-api";
import { INSTANT_TRANSITION, SPRINGS } from "@/lib/motion";

const AppToaster = dynamic(
  () => import("@/components/ui/Toast").then((m) => m.AppToaster),
  { ssr: false }
);

function MotionShell({ children }: { children: ReactNode }) {
  const { motionConfigMode, motionPreference } = useAppCore();
  const skipAnimations = motionPreference === "off";

  useEffect(() => {
    MotionGlobalConfig.skipAnimations = skipAnimations;
  }, [skipAnimations]);

  return (
    <MotionConfig
      reducedMotion={motionConfigMode}
      skipAnimations={skipAnimations}
      transition={motionPreference === "full" ? SPRINGS.smooth : INSTANT_TRANSITION}
    >
      <SmoothScroll enabled={motionPreference === "full"}>
        {children}
        <AppToaster />
      </SmoothScroll>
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
