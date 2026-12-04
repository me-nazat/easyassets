"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { useAppCore } from "@/contexts/AppContext";
import { listItem, staggerFast, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { Badge, type BadgeTone } from "./Badge";
import { Button } from "./Button";
import { Card } from "./Card";
import { AppIcon } from "./Icon";
import { PeakCompletionBanner } from "./PeakSuccess";
import { ProgressBar } from "./ProgressBar";

export interface ZeroDataOnboardingCardProps {
  hasAccounts: boolean;
  hasTransactions: boolean;
  hasBudgets: boolean;
  onQuickAdd?: () => void;
  className?: string;
}

export function ZeroDataOnboardingCard({
  hasAccounts,
  hasTransactions,
  hasBudgets,
  onQuickAdd,
  className,
}: ZeroDataOnboardingCardProps) {
  const { enabled, variants } = useMotionSafe();
  const { t } = useAppCore();

  const STEP_ICON_TONE: Record<BadgeTone, string> = {
    primary: "border-[var(--ea-gold-border)] bg-[var(--ea-gold-soft)] text-[var(--ea-primary-text)]",
    ink: "border-black/20 bg-[#16181D] text-[#FAF8F4] dark:border-white/30 dark:bg-[#F5F2EB] dark:text-[#111214]",
    rose: "border-accent-rose/25 bg-accent-rose/10 text-[var(--ea-rose-text)]",
    amber: "border-accent-amber/25 bg-accent-amber/10 text-[var(--ea-amber-text)]",
    emerald: "border-accent-emerald/25 bg-accent-emerald/10 text-[var(--ea-emerald-text)]",
    neutral: "border-[var(--ea-border)] bg-[var(--ea-surface-2)] text-[var(--ea-ink-secondary)]",
  };

  const steps: Array<{
    id: string;
    done: boolean;
    title: string;
    detail: string;
    href: string;
    icon: string;
    tone: BadgeTone;
    cta: string;
    onClick?: () => void;
  }> = [
      {
        id: "account",
        done: hasAccounts,
        title: t("surface.stepAccountTitle"),
        detail: t("surface.stepAccountDetail"),
        href: "/accounts",
        icon: "account_balance_wallet",
        tone: "primary",
        cta: t("surface.stepAccountCta"),
      },
      {
        id: "tx",
        done: hasTransactions,
        title: t("surface.stepTxTitle"),
        detail: t("surface.stepTxDetail"),
        href: "/transactions",
        icon: "receipt_long",
        tone: "rose",
        cta: t("surface.stepTxCta"),
        onClick: onQuickAdd,
      },
      {
        id: "budget",
        done: hasBudgets,
        title: t("surface.stepBudgetTitle"),
        detail: t("surface.stepBudgetDetail"),
        href: "/budget",
        icon: "pie_chart",
        tone: "amber",
        cta: t("surface.stepBudgetCta"),
      },
      {
        id: "coach",
        done: hasAccounts && hasTransactions && hasBudgets,
        title: t("surface.stepCoachTitle"),
        detail: t("surface.stepCoachDetail"),
        href: "/chat",
        icon: "auto_awesome",
        tone: "emerald",
        cta: t("surface.stepCoachCta"),
      },
    ];

  const completedCount = steps.filter((s) => s.done).length;
  const nextStepIdx = steps.findIndex((s) => !s.done);

  return (
    <Card elevated className={cn("space-y-5", className)}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="flex items-center gap-2">
            <Badge tone="primary" dot>
              {t("surface.onboardingBadge")}
            </Badge>
            <span className="text-xs font-semibold tabular-nums text-[var(--ea-ink-muted)]">
              {completedCount} / {steps.length}
            </span>
          </div>
          <h2 className="font-heading text-xl font-semibold text-[var(--ea-ink)]">
            {t("surface.onboardingTitle")}
          </h2>
          <p className="text-sm text-[var(--ea-ink-secondary)]">
            {t("surface.onboardingSubtitle")}
          </p>
        </div>
        <div className="w-full sm:w-48 pt-1">
          <ProgressBar
            value={completedCount}
            max={steps.length}
            tone={completedCount === steps.length ? "emerald" : "primary"}
          />
        </div>
      </div>

      <motion.div
        variants={variants(staggerFast)}
        initial={enabled ? "hidden" : false}
        animate={enabled ? "visible" : { opacity: 1 }}
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        {steps.map((step, idx) => {
          const isUpNext = !step.done && idx === nextStepIdx;
          return (
            <motion.div
              key={step.id}
              variants={variants(listItem)}
              className={cn(
                "flex flex-col justify-between gap-4 rounded-[var(--ea-radius-md)] border p-4 transition-colors duration-[var(--duration-hover)]",
                step.done
                  ? "border-accent-emerald/30 bg-accent-emerald/8"
                  : isUpNext
                    ? "border-[var(--ea-gold-border)] ring-1 ring-[var(--ea-gold-border)] bg-[var(--ea-gold-soft)] shadow-[var(--shadow-soft)]"
                    : "border-[var(--ea-border)] bg-[var(--ea-surface)]"
              )}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="ea-eyebrow text-[var(--ea-ink-muted)] tabular-nums">
                      0{idx + 1}
                    </span>
                    {isUpNext ? (
                      <Badge tone="primary">
                        Up next
                      </Badge>
                    ) : null}
                  </div>
                  <span
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-[var(--radius-control)] border",
                      step.done ? STEP_ICON_TONE.emerald : STEP_ICON_TONE[step.tone]
                    )}
                  >
                    <AppIcon name={step.done ? "check" : step.icon} size={16} />
                  </span>
                </div>
                <h3 className="font-heading text-sm font-semibold text-[var(--ea-ink)]">
                  {step.title}
                </h3>
                <p className="text-xs leading-relaxed text-[var(--ea-ink-muted)]">
                  {step.detail}
                </p>
              </div>

              {step.onClick ? (
                <Button
                  size="sm"
                  variant={isUpNext ? "primary" : "secondary"}
                  onClick={step.onClick}
                  className="w-full"
                >
                  {step.cta}
                </Button>
              ) : (
                <Link href={step.href} className="block">
                  <Button
                    size="sm"
                    variant={isUpNext ? "primary" : "secondary"}
                    className="w-full"
                  >
                    {step.cta}
                  </Button>
                </Link>
              )}
            </motion.div>
          );
        })}
      </motion.div>

      <PeakCompletionBanner
        show={completedCount === steps.length}
        title="Vault setup complete"
        subtitle="Your accounts, ledger, guardrails, and AI advisor are ready."
      />
    </Card>
  );
}
