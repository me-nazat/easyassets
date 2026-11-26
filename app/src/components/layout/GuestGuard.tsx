"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { LockClosedIcon } from "@heroicons/react/24/outline";
import { useApp } from "@/contexts/AppContext";
import { Button } from "@/components/ui/Button";

export function GuestGuard({
  children,
  actionLabel = "Sign in to save changes",
}: {
  children: ReactNode;
  actionLabel?: string;
}) {
  const { user, guestMode } = useApp();

  if (user) return <>{children}</>;

  return (
    <div className="ea-surface rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 border-primary/25 bg-primary/5">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <LockClosedIcon className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm font-semibold text-[var(--ea-ink)]">
            {guestMode ? "Guest Preview Mode" : "Account Required"}
          </p>
          <p className="text-xs text-[var(--ea-ink-secondary)]">
            {actionLabel}. Sample analytics stay visible while mutations require authentication.
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Link href="/login">
          <Button size="sm" variant="secondary">
            Sign in
          </Button>
        </Link>
        <Link href="/register">
          <Button size="sm">Create vault</Button>
        </Link>
      </div>
    </div>
  );
}
