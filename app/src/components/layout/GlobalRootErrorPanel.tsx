"use client";

import Link from "next/link";
import { EasyAssetsLogo } from "@/components/brand/EasyAssetsLogo";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

function VaultRecoverySvg() {
  return (
    <svg
      viewBox="0 0 180 104"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="mx-auto h-24 w-44"
      aria-hidden="true"
    >
      <path d="M16 90H164" stroke="var(--ea-border-strong)" strokeWidth="1.5" strokeLinecap="round" />
      <path
        d="M90 16L130 30V54C130 72.5 113 83.2 90 88C67 83.2 50 72.5 50 54V30L90 16Z"
        fill="var(--ea-surface-2)"
        stroke="var(--ea-border-strong)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M90 36V56" stroke="var(--color-accent-rose)" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="90" cy="65" r="2.5" fill="var(--color-accent-rose)" />
      <path
        d="M40 50C40 41 46 34 54 32"
        stroke="var(--color-primary)"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />
      <path
        d="M140 50C140 41 134 34 126 32"
        stroke="var(--color-accent-emerald)"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />
    </svg>
  );
}

export function GlobalRootErrorPanel({ reset }: { reset: () => void }) {
  return (
    <main className="relative min-h-dvh flex items-center justify-center overflow-hidden px-4 py-12 bg-[var(--ea-bg)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 ea-drafting-grid opacity-25"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-36 left-1/2 h-[400px] w-[680px] -translate-x-1/2 rounded-full opacity-45"
        style={{ background: "radial-gradient(closest-side, var(--ea-gold-glow), transparent 72%)" }}
      />
      <Card tier="hero" padding="lg" className="relative z-10 max-w-md w-full text-center space-y-[var(--space-6)] ea-liquid-sheen">
        <div className="flex justify-center">
          <EasyAssetsLogo showWordmark size={38} />
        </div>
        <VaultRecoverySvg />
        <div className="space-y-2">
          <p className="ea-eyebrow text-[var(--ea-rose-text)]">
            Session Protected · Unexpected Error
          </p>
          <h1 className="font-heading text-[length:var(--text-title)] font-bold text-[var(--ea-ink)]">
            Something interrupted this view
          </h1>
          <p className="text-[length:var(--text-body)] text-[var(--ea-ink-secondary)]">
            Your ledger entries and encrypted vault balances remain intact. Reload this screen or return to the main dashboard.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-1">
          <Button onClick={reset} sheen>Try again</Button>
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
