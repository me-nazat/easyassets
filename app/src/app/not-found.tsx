import Link from "next/link";
import { EasyAssetsLogo } from "@/components/brand/EasyAssetsLogo";
import { EmptyIllustration } from "@/components/illustrations/EmptyIllustrations";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export default function NotFoundPage() {
  return (
    <main className="min-h-dvh flex items-center justify-center px-4 py-12 bg-[var(--ea-bg)]">
      <Card tier="hero" padding="lg" className="relative z-10 max-w-md w-full text-center space-y-[var(--space-6)]">
        <div className="flex justify-center">
          <EasyAssetsLogo showWordmark size={38} />
        </div>
        <div className="flex justify-center">
          <EmptyIllustration kind="search" size="md" />
        </div>
        <div className="space-y-2">
          <p className="ea-eyebrow text-[var(--ea-primary-text)]">404 · Route Missing</p>
          <h1 className="font-heading text-[length:var(--text-title)] font-bold text-[var(--ea-ink)]">
            This ledger view does not exist
          </h1>
          <p className="text-[length:var(--text-body)] text-[var(--ea-ink-secondary)]">
            The EasyAssets path you opened has been consolidated or removed. Return to your workspace to continue tracking in Taka.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-1">
          <Link href="/dashboard">
            <Button className="w-full sm:w-auto" sheen>Go to Dashboard</Button>
          </Link>
          <Link href="/">
            <Button variant="secondary" className="w-full sm:w-auto">
              Back to Home
            </Button>
          </Link>
        </div>
      </Card>
    </main>
  );
}
