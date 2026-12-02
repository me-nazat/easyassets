"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";

const GlobalRootErrorPanel = dynamic(() =>
  import("@/components/layout/GlobalRootErrorPanel").then((m) => m.GlobalRootErrorPanel)
);

export default function GlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[EasyAssets ErrorBoundary]", error.message);
  }, [error]);

  return <GlobalRootErrorPanel reset={reset} />;
}
