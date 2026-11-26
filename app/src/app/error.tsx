"use client";

import { useEffect } from "react";
import Link from "next/link";
import { EasyAssetsLogo } from "@/components/brand/EasyAssetsLogo";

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

  return (
    <main className="min-h-dvh flex items-center justify-center px-4 py-12 bg-bg-light dark:bg-bg-dark">
      <div className="ea-surface max-w-md w-full rounded-2xl p-8 text-center space-y-5">
        <div className="flex justify-center">
          <EasyAssetsLogo showWordmark={false} size={48} />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-rose">
            Unexpected interruption
          </p>
          <h1 className="text-2xl font-bold text-[var(--ea-ink)]">Something went wrong</h1>
          <p className="text-sm text-[var(--ea-ink-secondary)]">
            EasyAssets caught an unexpected error so your financial workspace remains protected.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover cursor-pointer"
          >
            Try again
          </button>
          <Link
            href="/dashboard"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-[var(--ea-border)] px-5 text-sm font-medium text-[var(--ea-ink)] hover:bg-[var(--ea-surface-hover)]"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
