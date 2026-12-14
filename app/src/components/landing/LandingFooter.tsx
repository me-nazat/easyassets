"use client";

import Link from "next/link";
import type { useLandingPage } from "@/hooks/useLandingPage";
import { EasyAssetsLogo } from "@/components/brand/EasyAssetsLogo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PeakCompletionBanner } from "@/components/ui/PeakSuccess";

type LandingVm = ReturnType<typeof useLandingPage>;

const FOOTER_COLUMNS = [
  {
    headingKey: "landing.footerPlatform",
    links: [
      { labelKey: "nav.dashboard", href: "/dashboard" },
      { labelKey: "nav.transactions", href: "/transactions" },
      { labelKey: "nav.myMonth", href: "/my-month" },
      { labelKey: "nav.budget", href: "/budget" },
    ],
  },
  {
    headingKey: "landing.footerPlanning",
    links: [
      { labelKey: "nav.forecast", href: "/forecast" },
      { labelKey: "nav.fire", href: "/fire" },
      { labelKey: "nav.networth", href: "/networth" },
      { labelKey: "nav.debts", href: "/debts" },
    ],
  },
  {
    headingKey: "landing.footerCollaboration",
    links: [
      { labelKey: "nav.billSplit", href: "/bill-split" },
      { labelKey: "nav.tours", href: "/tours" },
      { labelKey: "nav.household", href: "/household" },
      { labelKey: "nav.chat", href: "/chat" },
    ],
  },
  {
    headingKey: "landing.footerCraft",
    links: [
      { labelKey: "landing.footerSettings", href: "/settings" },
      { labelKey: "nav.motionLab", href: "/motion-lab" },
      { labelKey: "landing.footerBlocks", href: "/blocks" },
      { labelKey: "landing.footerCreateVault", href: "/register" },
    ],
  },
];

export function LandingFooter({ vm }: { vm: LandingVm }) {
  const { t } = vm;

  return (
    <footer className="ea-cv-section border-t border-[var(--ea-divider)] bg-[var(--ea-surface)] py-12">
      <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-4">
            <EasyAssetsLogo />
            <p className="max-w-sm text-[length:var(--text-small)] leading-relaxed text-[var(--ea-ink-secondary)]">
              {t("tagline")}
            </p>
            <form onSubmit={vm.handleDigestSubmit} className="max-w-sm space-y-2">
              <p className="ea-eyebrow text-[var(--ea-ink-muted)]">{t("landing.footerUpdates")}</p>
              {vm.digestSubscribed ? (
                <PeakCompletionBanner
                  show={vm.digestSubscribed}
                  title={t("landing.footerSubscribedTitle")}
                  subtitle={t("landing.footerSubscribedBody")}
                />
              ) : (
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <Input
                      type="email"
                      aria-label={t("landing.footerEmailAria")}
                      value={vm.digestEmail}
                      onChange={(event) => {
                        vm.setDigestEmail(event.target.value);
                        if (vm.digestError) vm.setDigestError(undefined);
                      }}
                      error={vm.digestError}
                      placeholder={t("landing.footerEmailPlaceholder")}
                      className="h-10 text-xs"
                    />
                  </div>
                  <Button type="submit" size="sm" variant="secondary" className="h-10 shrink-0">
                    {t("landing.footerSubscribe")}
                  </Button>
                </div>
              )}
            </form>
          </div>
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 lg:col-span-8">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.headingKey} className="space-y-2.5">
                <p className="ea-eyebrow text-[var(--ea-ink)]">{t(col.headingKey)}</p>
                <ul className="space-y-2 text-[length:var(--text-small)] text-[var(--ea-ink-secondary)]">
                  {col.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="ea-focus-outline transition-colors hover:text-[var(--ea-primary-text)]"
                      >
                        {t(link.labelKey)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--ea-divider)] pt-6 text-xs text-[var(--ea-ink-muted)]">
          <span>{t("landing.footerCopy")}</span>
          <a
            href="/api/health"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--ea-border)] bg-[var(--ea-bg)] px-3 py-1 text-[11px] font-medium transition-colors hover:border-[var(--ea-border-interactive)]"
          >
            <span className="inline-flex h-2 w-2 rounded-full bg-accent-emerald" aria-hidden="true" />
            <span>{t("landing.footerStatus")}</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
