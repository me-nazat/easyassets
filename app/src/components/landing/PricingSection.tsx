"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { CheckIcon } from "@heroicons/react/24/outline";
import { useAppCore } from "@/contexts/AppContext";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Money } from "@/components/ui/Money";
import { MicroBurst } from "@/components/ui/motion-primitives";
import { SegmentedControl } from "@/components/ui/SegmentedControl";

interface TierSpec {
  id: "core" | "pro" | "household";
  name: string;
  badge?: string;
  tagline: string;
  monthlyBdt: number;
  annualMonthlyBdt: number;
  cta: string;
  href: string;
  highlighted?: boolean;
  features: string[];
}

const PRICING_TIERS: TierSpec[] = [
  {
    id: "core",
    name: "Core Vault",
    badge: "Always Free",
    tagline: "Essential single-user BDT ledger for daily accounts, budgets, and calendar clarity.",
    monthlyBdt: 0,
    annualMonthlyBdt: 0,
    cta: "Start Free Vault",
    href: "/register",
    features: [
      "Up to 3 wallets, bank accounts & mobile money balances",
      "Full My Month daily cash-flow grid & heatmap",
      "Monthly category budgets & rollover caps",
      "CSV exports & passkey/TOTP security",
    ],
  },
  {
    id: "pro",
    name: "Pro Intelligence",
    badge: "Most Complete",
    tagline: "Multi-currency wealth analytics, tax readiness, and automated bank statement ingestion.",
    monthlyBdt: 290,
    annualMonthlyBdt: 230,
    cta: "Start 30-Day Pro Trial",
    href: "/register?plan=pro",
    highlighted: true,
    features: [
      "Unlimited wallets across BDT + 9 live FX currencies",
      "Bank CSV auto-deduplication & automation rules",
      "BYOK AI Coach + Gemini Vision receipt scanning",
      "Branded PDF & 3-sheet Excel statement exports",
    ],
  },
  {
    id: "household",
    name: "Household & Shared",
    tagline: "Synchronized family workspaces, collaborative trip ledgers, and instant settlement math.",
    monthlyBdt: 540,
    annualMonthlyBdt: 430,
    cta: "Launch Shared Vault",
    href: "/register?plan=household",
    features: [
      "Everything in Pro for up to 6 household members",
      "Shared household permissions & split ratios",
      "Real-time SSE collaborative trip expense rooms",
      "Tax Center deduction vault & scheduled backups",
    ],
  },
];

const COMPARISON_ROWS: Array<{
  capability: string;
  core: string;
  pro: string;
  household: string;
}> = [
    { capability: "Connected Wallets & Accounts", core: "Up to 3", pro: "Unlimited", household: "Unlimited" },
    { capability: "Currencies & Hourly FX Sync", core: "BDT + 2 FX", pro: "All 10 FX", household: "All 10 FX" },
    { capability: "PDF & Multi-Sheet Excel Audit", core: "CSV only", pro: "Included", household: "Included" },
    { capability: "BYOK AI Coach & Receipt OCR", core: "Read preview", pro: "Full BYOK", household: "Shared BYOK" },
    { capability: "Shared Household & Trip Splits", core: "—", pro: "1 active trip", household: "Up to 6 seats" },
  ];

export function PricingSection({
  userSignedIn,
}: {
  userSignedIn: boolean;
}) {
  const { enabled } = useMotionSafe();
  const { t } = useAppCore();
  const [billing, setBilling] = useState<"monthly" | "annual">("annual");
  const [billingBurstKey, setBillingBurstKey] = useState(0);

  return (
    <section
      id="pricing"
      className="border-t border-[var(--ea-divider)] mx-auto max-w-7xl px-4 py-[var(--ea-section-y)] sm:px-6 space-y-[var(--space-8)]"
    >
      {/* Split Header Composition: Title Left, Billing Control Right */}
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="max-w-xl space-y-2">
          <p className="ea-eyebrow text-[var(--ea-primary-text)]">{t("landing.pricingEyebrow")}</p>
          <h2 className="font-heading text-[length:var(--text-title)] sm:text-[2.25rem] font-bold tracking-tight text-[var(--ea-ink)]">
            {t("landing.pricingHeadline")}
          </h2>
          <p className="text-[length:var(--text-body)] text-[var(--ea-ink-secondary)]">
            {t("landing.pricingSub")}
          </p>
        </div>

        <div className="relative flex flex-col items-start md:items-end gap-2">
          <div className="relative inline-flex items-center">
            <SegmentedControl
              layoutId="landing-pricing-billing"
              value={billing}
              onChange={(next) => {
                setBilling(next);
                if (next === "annual") setBillingBurstKey((k) => k + 1);
              }}
              options={[
                { value: "monthly", label: "Monthly" },
                { value: "annual", label: "Annual (Save 20%)" },
              ]}
            />
            <MicroBurst
              triggerKey={billingBurstKey}
              tone="primary"
              radius={22}
              className="right-6 left-auto translate-x-0"
            />
          </div>
          <p className="text-[length:var(--text-small)] text-[var(--ea-ink-muted)] tabular-nums">
            {billing === "annual"
              ? "Billed annually in BDT — cancel anytime."
              : "Billed month-to-month in BDT."}
          </p>
        </div>
      </div>

      {/* Three Real BDT Tiers with Von Restorff Hero Focus & Solid Drawing Tilt */}
      <div className="grid grid-cols-1 gap-[var(--space-5)] lg:grid-cols-12 items-stretch">
        {PRICING_TIERS.map((tier, idx) => {
          const price = billing === "annual" ? tier.annualMonthlyBdt : tier.monthlyBdt;
          const annualTotal = tier.annualMonthlyBdt * 12;

          return (
            <motion.div
              key={tier.id}
              initial={enabled ? { opacity: 0, y: 16 } : false}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={MOTION.viewport.standard}
              transition={
                enabled
                  ? { ...SPRINGS.smooth, delay: idx * MOTION.stagger.cards }
                  : INSTANT_TRANSITION
              }
              className={cn(
                "flex",
                tier.highlighted
                  ? "lg:col-span-5"
                  : tier.id === "core"
                    ? "lg:col-span-3"
                    : "lg:col-span-4"
              )}
            >
              <Card
                variant={tier.highlighted ? "hero" : tier.id === "core" ? "sunken" : "default"}
                tilt={Boolean(tier.highlighted)}
                padding="md"
                className={cn(
                  "flex w-full flex-col justify-between gap-[var(--space-6)] transition-colors duration-[var(--duration-hover)]",
                  tier.highlighted && "ring-1 ring-[var(--ea-gold-border)] border-[var(--ea-gold)]/55 shadow-[var(--ea-elev-3)]"
                )}
              >
                {tier.highlighted ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-6 top-0 h-[3px] rounded-b-full bg-gradient-to-r from-[var(--color-primary)] via-[var(--ea-gold-bright)] to-[var(--color-primary)]"
                  />
                ) : null}
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-heading text-[length:var(--text-heading)] font-semibold text-[var(--ea-ink)]">
                      {tier.name}
                    </h3>
                    {tier.badge ? (
                      <Badge tone={tier.highlighted ? "primary" : "emerald"} dot>
                        {tier.badge}
                      </Badge>
                    ) : null}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-baseline gap-1.5">
                      <AnimatedCounter
                        value={price}
                        currency="BDT"
                        decimals={0}
                        className="font-heading text-[length:var(--text-title)] font-bold tracking-tight text-[var(--ea-ink)]"
                      />
                      <span className="text-[length:var(--text-small)] text-[var(--ea-ink-muted)]">
                        / month
                      </span>
                    </div>
                    <p className="text-[length:var(--text-small)] text-[var(--ea-ink-muted)] tabular-nums min-h-5">
                      {price === 0 ? (
                        "No card required"
                      ) : billing === "annual" ? (
                        <>
                          <Money value={annualTotal} currency="BDT" decimals={0} /> billed yearly
                        </>
                      ) : (
                        "Switch to annual to save 20%"
                      )}
                    </p>
                  </div>

                  <p className="text-[length:var(--text-small)] leading-relaxed text-[var(--ea-ink-secondary)]">
                    {tier.tagline}
                  </p>

                  <ul className="space-y-2.5 pt-2 border-t border-[var(--ea-divider)] text-[length:var(--text-small)] text-[var(--ea-ink-secondary)]">
                    {tier.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <CheckIcon
                          className="h-4 w-4 shrink-0 mt-0.5 text-[var(--ea-emerald-text)]"
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link href={userSignedIn ? "/dashboard" : tier.href}>
                  <Button
                    variant={tier.highlighted ? "primary" : "secondary"}
                    sheen={Boolean(tier.highlighted)}
                    className="w-full"
                  >
                    {userSignedIn ? "Open Dashboard" : tier.cta}
                  </Button>
                </Link>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Sunken Comparison Matrix */}
      <div className="ea-surface-sunken rounded-[var(--radius-card)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[length:var(--text-small)]">
            <thead className="border-b border-[var(--ea-border)] bg-[var(--ea-surface)]/70">
              <tr>
                <th className="px-5 py-3.5 ea-eyebrow text-[var(--ea-ink-muted)]">Capability</th>
                <th className="px-5 py-3.5 ea-eyebrow text-[var(--ea-ink-muted)]">Core Vault</th>
                <th className="px-5 py-3.5 ea-eyebrow text-[var(--ea-primary-text)]">Pro Intelligence</th>
                <th className="px-5 py-3.5 ea-eyebrow text-[var(--ea-ink-muted)]">Household</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ea-divider)]">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.capability} className="even:bg-[var(--ea-surface)]/40">
                  <td className="px-5 py-3 font-medium text-[var(--ea-ink)]">{row.capability}</td>
                  <td className="px-5 py-3 text-[var(--ea-ink-secondary)] tabular-nums">{row.core}</td>
                  <td className="px-5 py-3 font-semibold text-[var(--ea-primary-text)] tabular-nums">
                    {row.pro}
                  </td>
                  <td className="px-5 py-3 text-[var(--ea-ink-secondary)] tabular-nums">
                    {row.household}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
