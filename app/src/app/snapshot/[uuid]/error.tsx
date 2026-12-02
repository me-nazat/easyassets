"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export default function SnapshotError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="min-h-dvh flex items-center justify-center bg-[var(--ea-bg)] p-6">
      <Card elevated className="max-w-md w-full text-center space-y-4 p-8">
        <p className="ea-eyebrow text-[var(--ea-rose-text)]">Snapshot Unavailable</p>
        <h1 className="font-heading text-xl font-semibold text-[var(--ea-ink)]">
          Could not render snapshot
        </h1>
        <p className="text-sm text-[var(--ea-ink-secondary)]">
          This shared snapshot may have expired or failed to decode.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Button onClick={reset} size="sm">Retry</Button>
          <Link href="/">
            <Button variant="secondary" size="sm">Home</Button>
          </Link>
        </div>
      </Card>
    </main>
  );
}
