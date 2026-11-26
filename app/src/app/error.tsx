"use client";

import { useEffect } from "react";
import Link from "next/link";
import { EasyAssetsLogo } from "@/components/brand/EasyAssetsLogo";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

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
    <main className="min-h-dvh flex items-center justify-center px-4 py-12 bg-[var(--ea-bg)]">
      <Card elevated className="max-w-md w-full p-8 text-center space-y-5">
        <div className="flex justify-center">
          <EasyAssetsLogo showWordmark={false} size={48} />
        </div>
        <div className="space-y-2">
          <p className="ea-type-caption font-semibold text-[var(--ea-rose-text)]">
            Unexpected interruption
          </p>
          <h1 className="font-heading text-2xl font-semibold text-[var(--ea-ink)]">
            Something went wrong
          </h1>
          <p className="text-sm text-[var(--ea-ink-muted)]">
            EasyAssets caught an unexpected error so your financial workspace remains protected.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Button onClick={reset}>Try again</Button>
          <Link href="/dashboard">
            <Button variant="secondary" className="w-full sm:w-auto">
              Return to Dashboard
            </Button>
          </Link>
        </div>
      </Card>
    </main>
  );
}
