"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { MaterialIcon } from "@/components/ui/Icon";

export function RouteErrorView({
  error,
  reset,
  routeLabel = "This workspace view",
}: {
  error: Error & { digest?: string };
  reset: () => void;
  routeLabel?: string;
}) {
  useEffect(() => {
    console.error(`[EasyAssets RouteError: ${routeLabel}]`, error.message);
  }, [error, routeLabel]);

  return (
    <div role="alert" className="py-10 flex items-center justify-center">
      <Card tier="hero" padding="lg" className="max-w-lg w-full text-center space-y-5">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-accent-rose/30 bg-accent-rose/10 text-[var(--ea-rose-text)]">
          <MaterialIcon name="warning" size={24} />
        </div>
        <div className="space-y-1.5">
          <p className="ea-eyebrow text-[var(--ea-rose-text)]">
            Route Protected · Shell Intact
          </p>
          <h1 className="font-heading text-xl font-bold text-[var(--ea-ink)]">
            {routeLabel} could not be rendered
          </h1>
          <p className="text-sm text-[var(--ea-ink-secondary)]">
            Your sidebar, top bar, and encrypted ledger remain intact. Retry this section or switch to another workspace.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3 pt-1">
          <Button onClick={reset} sheen>
            Retry View
          </Button>
          <Link href="/dashboard">
            <Button variant="secondary">Return to Dashboard</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
