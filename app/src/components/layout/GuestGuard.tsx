"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useAppCore } from "@/contexts/AppContext";
import { Button } from "@/components/ui/Button";
import { MaterialIcon } from "@/components/ui/Icon";

export function GuestGuard({
  children,
  actionLabel = "Sign in to save changes",
}: {
  children: ReactNode;
  actionLabel?: string;
}) {
  const { user, guestMode } = useAppCore();

  if (user) return <>{children}</>;

  return (
    <div className="ea-surface rounded-[var(--ea-radius-lg)] p-5 flex flex-wrap items-center justify-between gap-4 border-[var(--ea-gold-border)] bg-[var(--ea-gold-soft)]">
      <div className="flex items-center gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-[var(--ea-gold-border)] bg-[var(--ea-surface)] text-[var(--ea-primary-text)]">
          <MaterialIcon name="lock" size={16} />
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
