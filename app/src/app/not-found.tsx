import Link from "next/link";
import { EasyAssetsLogo } from "@/components/brand/EasyAssetsLogo";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export default function NotFoundPage() {
  return (
    <main className="min-h-dvh flex items-center justify-center px-4 py-12 bg-[var(--ea-bg)]">
      <Card elevated className="max-w-md w-full p-8 text-center space-y-5">
        <div className="flex justify-center">
          <EasyAssetsLogo showWordmark={false} size={48} />
        </div>
        <div className="space-y-2">
          <p className="ea-type-caption font-semibold text-[var(--ea-primary-text)]">404</p>
          <h1 className="font-heading text-2xl font-semibold text-[var(--ea-ink)]">
            Page not found
          </h1>
          <p className="text-sm text-[var(--ea-ink-muted)]">
            The EasyAssets ledger route you requested does not exist or has moved.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Link href="/dashboard">
            <Button className="w-full sm:w-auto">Go to Dashboard</Button>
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
