import Link from "next/link";
import { EasyAssetsLogo } from "@/components/brand/EasyAssetsLogo";

export default function NotFoundPage() {
  return (
    <main className="min-h-dvh flex items-center justify-center px-4 py-12 bg-bg-light dark:bg-bg-dark">
      <div className="ea-surface max-w-md w-full rounded-2xl p-8 text-center space-y-5">
        <div className="flex justify-center">
          <EasyAssetsLogo showWordmark={false} size={48} />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">404</p>
          <h1 className="text-2xl font-bold text-[var(--ea-ink)]">Page not found</h1>
          <p className="text-sm text-[var(--ea-ink-secondary)]">
            The EasyAssets ledger route you requested does not exist or has moved.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Link
            href="/dashboard"
            className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Go to Dashboard
          </Link>
          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-[var(--ea-border)] px-5 text-sm font-medium text-[var(--ea-ink)] hover:bg-[var(--ea-surface-hover)]"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}
