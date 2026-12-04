"use client";

import { useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { CHART_EASE } from "@/lib/chart-motion";
import { INSTANT_TRANSITION, MOTION, SPRINGS, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { TrustSchematicMark } from "@/components/illustrations";
import { FeatureCard3D } from "@/components/landing/FeatureCard3D";
import { AppIcon } from "@/components/ui/Icon";
import { Money } from "@/components/ui/Money";
import { PeakCheckSeal } from "@/components/ui/PeakSuccess";
import { MicroBurst, useTactileProps } from "@/components/ui/motion-primitives";

const SPEND_PATH = "M 10,74 L 54,58 L 98,64 L 142,42 L 186,48 L 230,31 L 270,34";
const SPEND_AREA_PATH = `${SPEND_PATH} L 270,82 L 10,82 Z`;

export function BentoCapabilities() {
  const { enabled } = useMotionSafe();
  const chipMotion = useTactileProps("chip");
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(10);
  const [vaultHovered, setVaultHovered] = useState(false);
  const [fireSavings, setFireSavings] = useState(45000);
  const [settleStep, setSettleStep] = useState<0 | 1>(0);
  const [settleBurstKey, setSettleBurstKey] = useState(0);
  const [spendEntered, setSpendEntered] = useState(false);
  const [fireEntered, setFireEntered] = useState(false);

  const CALENDAR_SAMPLES = Array.from({ length: 14 }, (_, idx) => {
    const dayLabel = `${idx + 5} Nov`;
    const hasIn = idx === 2 || idx === 9 || idx === 10;
    const hasOut = idx % 2 === 1 || idx === 10;
    const incomeBdt = idx === 10 ? 42000 : idx === 2 ? 18500 : idx === 9 ? 12000 : 0;
    const expenseBdt = idx === 10 ? 4250 : idx % 2 === 1 ? 1450 + idx * 180 : 0;
    const titleIn = idx === 10 ? "Advisory Retainer" : idx === 2 ? "Client Deposit" : "Dividend Credit";
    const titleOut = idx === 10 ? "Unimart Groceries" : "Daily Spend";
    return { idx, dayLabel, hasIn, hasOut, incomeBdt, expenseBdt, titleIn, titleOut };
  });
  const activeDay = CALENDAR_SAMPLES[selectedDayIdx] ?? CALENDAR_SAMPLES[10];

  const projectedFireAge = Math.max(
    36,
    Math.round(54 - (fireSavings / 10000) * 1.9)
  );
  const fireEndY = Math.max(12, Math.round(78 - ((fireSavings - 15000) / 85000) * 58));
  const fireCurve = `M 8,74 C 68,68 134,54 196,42 S 266,${fireEndY + 10} 312,${fireEndY}`;
  const fireArea = `${fireCurve} L 312,82 L 8,82 Z`;

  const spendReady = !enabled || spendEntered;
  const fireReady = !enabled || fireEntered;

  return (
    <div className="grid grid-cols-1 gap-[var(--space-4)] lg:grid-cols-12 lg:auto-rows-[minmax(196px,auto)]">
      {/* 1. Wide (8 cols): BDT Budgets & Spending Trend */}
      <FeatureCard3D delay={0.02} elevated className="lg:col-span-8">
        <motion.div
          onViewportEnter={() => setSpendEntered(true)}
          viewport={{ once: true, amount: 0.35 }}
          className="grid grid-cols-1 gap-6 md:grid-cols-12 items-center h-full"
        >
          <div className="md:col-span-6 space-y-3">
            <div className="flex items-center gap-2">
              <TrustSchematicMark kind="taka" className="text-[var(--ea-primary-text)]" />
              <span className="ea-eyebrow text-[var(--ea-primary-text)]">
                BDT Budgets &amp; Cash Velocity
              </span>
            </div>
            <h3 className="font-heading text-[length:var(--text-heading)] font-semibold text-[var(--ea-ink)]">
              Category guardrails tied directly to daily spend
            </h3>
            <p className="text-[length:var(--text-small)] text-[var(--ea-ink-secondary)] leading-relaxed">
              Monitor groceries, rent, utilities, and multi-currency card spend against monthly BDT caps with instant rollover toggles and pace warnings.
            </p>
            <div className="space-y-1.5 pt-2">
              <div className="flex justify-between text-xs tabular-nums">
                <span className="font-semibold text-[var(--ea-ink)]">Food &amp; Groceries</span>
                <span className="text-[var(--ea-ink-secondary)]">
                  <Money value={21400} currency="BDT" decimals={0} /> /{" "}
                  <Money value={28000} currency="BDT" decimals={0} />
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--ea-surface)] overflow-hidden border border-[var(--ea-border)]">
                <motion.div
                  initial={enabled ? { scaleX: 0 } : false}
                  animate={{ scaleX: spendReady ? 21400 / 28000 : 0 }}
                  transition={
                    enabled
                      ? { duration: 0.96, ease: MOTION.easings.smoothOut }
                      : INSTANT_TRANSITION
                  }
                  style={{ transformOrigin: "left center" }}
                  className="h-full w-full rounded-full bg-[linear-gradient(90deg,var(--ea-primary-text),var(--color-accent-emerald))]"
                />
              </div>
            </div>
          </div>

          <div className="md:col-span-6 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface)] p-4 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--ea-ink-muted)]">
              <span>12-Month Spend vs Limit</span>
              <span className="text-[var(--ea-emerald-text)] tabular-nums">−8.4% MoM</span>
            </div>
            <svg viewBox="0 0 280 96" className="w-full h-24 overflow-visible" aria-hidden="true">
              <defs>
                <linearGradient id="ea-bento-spend-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--ea-gold)" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="var(--ea-gold)" stopOpacity="0" />
                </linearGradient>
              </defs>
              <line x1="0" y1="24" x2="280" y2="24" stroke="var(--ea-grid-line)" />
              <line x1="0" y1="54" x2="280" y2="54" stroke="var(--ea-grid-line)" />
              <line x1="0" y1="82" x2="280" y2="82" stroke="var(--ea-grid-line)" />
              <motion.line
                x1="0"
                y1="38"
                x2="280"
                y2="38"
                stroke="var(--ea-primary-text)"
                strokeDasharray="4 4"
                initial={enabled ? { pathLength: 0, opacity: 0 } : false}
                animate={{
                  pathLength: spendReady ? 1 : 0,
                  opacity: spendReady ? 0.55 : 0,
                }}
                transition={
                  enabled
                    ? { duration: 0.72, delay: 0.12, ease: CHART_EASE }
                    : INSTANT_TRANSITION
                }
              />
              <motion.path
                d={SPEND_AREA_PATH}
                fill="url(#ea-bento-spend-area)"
                initial={enabled ? { opacity: 0 } : false}
                animate={{ opacity: spendReady ? 1 : 0 }}
                transition={
                  enabled
                    ? { duration: 0.52, delay: 0.36, ease: CHART_EASE }
                    : INSTANT_TRANSITION
                }
              />
              <motion.path
                d={SPEND_PATH}
                fill="none"
                stroke="var(--ea-gold)"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={enabled ? { pathLength: 0, opacity: 0.25 } : false}
                animate={{
                  pathLength: spendReady ? 1 : 0,
                  opacity: spendReady ? 1 : 0.25,
                }}
                transition={
                  enabled
                    ? {
                        pathLength: { duration: 0.98, ease: CHART_EASE },
                        opacity: { duration: 0.2, ease: CHART_EASE },
                      }
                    : INSTANT_TRANSITION
                }
              />
              {enabled ? (
                <motion.circle
                  cx={270}
                  cy={34}
                  r={7}
                  fill="var(--ea-gold)"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={
                    spendReady
                      ? { scale: [0.6, 1.55, 1], opacity: [0, 0.35, 0] }
                      : { scale: 0, opacity: 0 }
                  }
                  transition={{ duration: 0.65, delay: 0.85, ease: CHART_EASE }}
                  style={{ transformOrigin: "270px 34px" }}
                />
              ) : null}
              <motion.circle
                cx={270}
                cy={34}
                r={3.5}
                fill="var(--ea-gold)"
                stroke="var(--ea-surface)"
                strokeWidth="1.5"
                initial={enabled ? { scale: 0, opacity: 0 } : false}
                animate={{
                  scale: spendReady ? 1 : 0,
                  opacity: spendReady ? 1 : 0,
                }}
                transition={
                  enabled
                    ? { ...SPRINGS.bouncy, delay: 0.82 }
                    : INSTANT_TRANSITION
                }
                style={{ transformOrigin: "270px 34px" }}
              />
            </svg>
          </div>
        </motion.div>
      </FeatureCard3D>

      {/* 2. Tall Vertical Card (4 cols × 2 rows): Interactive My Month Matrix */}
      <FeatureCard3D delay={0.06} className="lg:col-span-4 lg:row-span-2">
        <div className="flex h-full flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <TrustSchematicMark kind="local" className="text-[var(--ea-primary-text)]" />
              <span className="ea-eyebrow text-[var(--ea-primary-text)]">
                Daily Calendar Grid
              </span>
            </div>
            <h3 className="font-heading text-[length:var(--text-subheading)] font-semibold text-[var(--ea-ink)]">
              My Month
            </h3>
            <p className="text-[length:var(--text-small)] text-[var(--ea-ink-secondary)] leading-relaxed">
              Click any date cell to inspect inflows, outflows, and its cash-flow ratio bar inline.
            </p>
          </div>

          <div className="space-y-2.5">
            <LayoutGroup id="bento-cal-matrix">
              <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/55 p-3 grid grid-cols-7 gap-1.5">
                {CALENDAR_SAMPLES.map((cell) => {
                  const isSelected = cell.idx === selectedDayIdx;
                  return (
                    <motion.button
                      key={cell.idx}
                      type="button"
                      aria-pressed={isSelected}
                      aria-label={`Inspect ${cell.dayLabel}`}
                      {...chipMotion}
                      onClick={() => setSelectedDayIdx(cell.idx)}
                      className={cn(
                        "ea-focus-outline relative rounded-[var(--ea-radius-sm)] border px-1.5 py-1.5 text-center space-y-1 cursor-pointer transition-colors duration-[var(--duration-hover)]",
                        isSelected
                          ? "border-transparent text-[var(--ea-ink)]"
                          : "border-[var(--ea-border)] bg-[var(--ea-surface)] hover:border-[var(--ea-border-interactive)]"
                      )}
                    >
                      {isSelected ? (
                        <motion.span
                          layoutId={enabled ? "bento-cal-selected" : undefined}
                          transition={enabled ? SPRINGS.liquid : INSTANT_TRANSITION}
                          className="absolute inset-0 rounded-[var(--ea-radius-sm)] border border-[var(--ea-border-strong)] bg-[var(--ea-surface)] shadow-[var(--ea-elev-1)]"
                        />
                      ) : null}
                      <span className="relative z-10 block text-[11px] font-bold tabular-nums text-[var(--ea-ink)]">
                        {cell.idx + 5}
                      </span>
                      <span className="relative z-10 flex h-[3px] w-full rounded-full bg-[var(--ea-surface-2)] overflow-hidden">
                        {cell.hasIn ? (
                          <span className="h-full flex-1 bg-accent-emerald" />
                        ) : null}
                        {cell.hasOut ? (
                          <span className="h-full flex-1 bg-accent-rose" />
                        ) : null}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </LayoutGroup>

            <div className="flex items-center justify-between px-1 text-[11px] text-[var(--ea-ink-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-accent-emerald" aria-hidden="true" />
                Income
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-accent-rose" aria-hidden="true" />
                Expense
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-flex h-2 w-3 overflow-hidden rounded-full" aria-hidden="true">
                  <span className="flex-1 bg-accent-emerald" />
                  <span className="flex-1 bg-accent-rose" />
                </span>
                Both
              </span>
            </div>
          </div>

          <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border-strong)] bg-[var(--ea-surface-2)]/70 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold tabular-nums text-[var(--ea-ink)]">{activeDay.dayLabel} Ledger</span>
              <span className="ea-eyebrow text-[var(--ea-primary-text)]">
                Selected
              </span>
            </div>
            <div className="space-y-1 text-xs tabular-nums">
              {activeDay.incomeBdt > 0 ? (
                <p className="font-semibold text-[var(--ea-emerald-text)]">
                  +<Money value={activeDay.incomeBdt} currency="BDT" decimals={0} /> · {activeDay.titleIn}
                </p>
              ) : null}
              {activeDay.expenseBdt > 0 ? (
                <p className="font-semibold text-[var(--ea-rose-text)]">
                  −<Money value={activeDay.expenseBdt} currency="BDT" decimals={0} /> · {activeDay.titleOut}
                </p>
              ) : null}
              {activeDay.incomeBdt === 0 && activeDay.expenseBdt === 0 ? (
                <p className="text-[var(--ea-ink-muted)]">No entries scheduled on {activeDay.dayLabel}</p>
              ) : null}
            </div>
          </div>
        </div>
      </FeatureCard3D>

      {/* 3. Narrow Left-Mid (4 cols): Grounded AI Coach & Gemini Vision */}
      <FeatureCard3D delay={0.1} className="lg:col-span-4">
        <div className="flex h-full flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <TrustSchematicMark kind="ai" className="text-[var(--ea-primary-text)]" />
              <span className="ea-eyebrow text-[var(--ea-primary-text)]">
                BYOK Intelligence
              </span>
            </div>
            <h3 className="font-heading text-[length:var(--text-subheading)] font-semibold text-[var(--ea-ink)]">
              Gemini Vision &amp; AI Coach
            </h3>
            <p className="text-[length:var(--text-small)] text-[var(--ea-ink-secondary)] leading-relaxed">
              Scan paper receipts or ask budget questions grounded in your actual balances.
            </p>
          </div>

          <div className="space-y-2 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/40 p-3 text-xs">
            <motion.div
              initial={enabled ? { opacity: 0, y: 6 } : false}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={MOTION.viewport.standard}
              transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
              className="w-full rounded-[var(--radius-control)] border border-black/15 bg-[#16181D] text-[#FAF8F4] dark:border-white/15 dark:bg-[#F5F2EB] dark:text-[#111214] px-3 py-2 flex items-center justify-between gap-2 shadow-[var(--shadow-soft)]"
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <span className="h-1.5 w-1.5 rounded-full bg-accent-emerald shrink-0" aria-hidden="true" />
                <span className="truncate font-medium">Scanned Unimart</span>
              </span>
              <span className="font-bold tabular-nums shrink-0">
                <Money value={2850} currency="BDT" decimals={0} />
              </span>
            </motion.div>
            <motion.div
              initial={enabled ? { opacity: 0, y: 6 } : false}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={MOTION.viewport.standard}
              transition={enabled ? { ...SPRINGS.snappy, delay: 0.14 } : INSTANT_TRANSITION}
              className="w-full rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface)] px-3 py-2 text-[var(--ea-ink)] flex items-center justify-between gap-2"
            >
              <span className="truncate">Categorized under Food</span>
              <span className="text-[11px] font-semibold text-[var(--ea-primary-text)] tabular-nums shrink-0">82% cap</span>
            </motion.div>
          </div>
        </div>
      </FeatureCard3D>

      {/* 4. Narrow Mid-Center (4 cols): Passkey / FIDO2 Scanning Shield (hover scan only) */}
      <FeatureCard3D
        delay={0.14}
        className="lg:col-span-4"
      >
        <div
          onMouseEnter={() => setVaultHovered(true)}
          onMouseLeave={() => setVaultHovered(false)}
          onFocus={() => setVaultHovered(true)}
          onBlur={() => setVaultHovered(false)}
          className="flex items-center justify-between gap-4 h-full"
        >
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <TrustSchematicMark kind="vault" className="text-[var(--ea-primary-text)]" />
              <span className="ea-eyebrow text-[var(--ea-primary-text)]">
                Private Vault
              </span>
            </div>
            <h3 className="font-heading text-[length:var(--text-subheading)] font-semibold text-[var(--ea-ink)]">
              Passkeys &amp; Encrypted Vault
            </h3>
            <p className="text-[length:var(--text-small)] text-[var(--ea-ink-secondary)] leading-relaxed">
              Biometric passkeys, authenticator-app verification, and private balance protection built in.
            </p>
          </div>

          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-[var(--ea-radius-md)] border border-[var(--ea-border-strong)] bg-[var(--ea-surface-2)] overflow-hidden">
            <AppIcon name="verified_user" size={24} className="text-[var(--ea-primary-text)] relative z-10" />
            {enabled ? (
              <motion.div
                aria-hidden="true"
                initial={false}
                animate={
                  vaultHovered
                    ? { y: [-26, 26, -26], opacity: [0.35, 1, 0.35] }
                    : { y: 0, opacity: 0.25 }
                }
                transition={
                  vaultHovered
                    ? { duration: 0.28, ease: MOTION.easings.standard }
                    : { duration: MOTION.durations.small }
                }
                className="absolute inset-x-2 h-px bg-gradient-to-r from-transparent via-accent-emerald to-transparent"
              />
            ) : null}
          </div>
        </div>
      </FeatureCard3D>

      {/* 5. Wide Bottom-Left (7 cols): Interactive FIRE Curve Slider */}
      <FeatureCard3D delay={0.18} className="lg:col-span-7">
        <motion.div
          onViewportEnter={() => setFireEntered(true)}
          viewport={{ once: true, amount: 0.35 }}
          className="grid grid-cols-1 gap-6 md:grid-cols-12 items-center h-full"
        >
          <div className="md:col-span-6 space-y-3">
            <div className="flex items-center gap-2">
              <TrustSchematicMark kind="fx" className="text-[var(--ea-primary-text)]" />
              <span className="ea-eyebrow text-[var(--ea-primary-text)]">
                Interactive Scenarios
              </span>
            </div>
            <h3 className="font-heading text-[length:var(--text-subheading)] font-semibold text-[var(--ea-ink)]">
              Interactive FIRE Horizon Modeling
            </h3>
            <p className="text-[length:var(--text-small)] text-[var(--ea-ink-secondary)] leading-relaxed">
              Stress-test Lean, Regular, and Fat FIRE timelines instantaneously without waiting on server round-trips.
            </p>
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-xs tabular-nums">
                <label htmlFor="landing-fire-slider" className="font-semibold text-[var(--ea-ink)]">
                  Savings: <Money value={fireSavings} currency="BDT" decimals={0} />
                </label>
                <span className="font-bold text-[var(--ea-emerald-text)]">
                  Age {projectedFireAge}
                </span>
              </div>
              <input
                id="landing-fire-slider"
                type="range"
                min={15000}
                max={100000}
                step={5000}
                value={fireSavings}
                onChange={(e) => setFireSavings(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>
          </div>

          <div className="md:col-span-6 rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/40 p-4 space-y-2">
            <div className="flex justify-between text-[11px] text-[var(--ea-ink-muted)] tabular-nums">
              <span>Compounding Curve</span>
              <span className="text-[var(--ea-ink)] font-semibold">9% annual return</span>
            </div>
            <svg viewBox="0 0 320 84" className="w-full h-24 overflow-visible" aria-hidden="true">
              <defs>
                <linearGradient id="ea-bento-fire-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-accent-emerald)" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="var(--color-accent-emerald)" stopOpacity="0" />
                </linearGradient>
              </defs>
              <line x1="0" y1="22" x2="320" y2="22" stroke="var(--ea-grid-line)" />
              <line x1="0" y1="52" x2="320" y2="52" stroke="var(--ea-grid-line)" />
              <line
                x1="0"
                y1="28"
                x2="320"
                y2="28"
                stroke="var(--color-accent-emerald)"
                strokeDasharray="4 4"
                strokeOpacity="0.45"
              />
              <motion.path
                d={fireArea}
                fill="url(#ea-bento-fire-area)"
                initial={enabled ? { opacity: 0 } : false}
                animate={{ d: fireArea, opacity: fireReady ? 1 : 0 }}
                transition={
                  enabled
                    ? {
                        d: { duration: 0.14, ease: CHART_EASE },
                        opacity: { duration: 0.5, delay: 0.35, ease: CHART_EASE },
                      }
                    : INSTANT_TRANSITION
                }
              />
              <motion.path
                d={fireCurve}
                fill="none"
                stroke="var(--color-accent-emerald)"
                strokeWidth="2.5"
                strokeLinecap="round"
                initial={enabled ? { pathLength: 0, opacity: 0.25 } : false}
                animate={{
                  d: fireCurve,
                  pathLength: fireReady ? 1 : 0,
                  opacity: fireReady ? 1 : 0.25,
                }}
                transition={
                  enabled
                    ? {
                        d: { duration: 0.14, ease: CHART_EASE },
                        pathLength: { duration: 0.95, ease: CHART_EASE },
                        opacity: { duration: 0.2, ease: CHART_EASE },
                      }
                    : INSTANT_TRANSITION
                }
              />
              <motion.circle
                cx={312}
                cy={fireEndY}
                r={3.5}
                fill="var(--color-accent-emerald)"
                stroke="var(--ea-surface)"
                strokeWidth="1.5"
                initial={enabled ? { scale: 0, opacity: 0 } : false}
                animate={{
                  cy: fireEndY,
                  scale: fireReady ? 1 : 0,
                  opacity: fireReady ? 1 : 0,
                }}
                transition={
                  enabled
                    ? {
                        cy: { duration: 0.14, ease: CHART_EASE },
                        scale: { ...SPRINGS.bouncy, delay: fireEntered ? 0.72 : 0 },
                        opacity: { duration: 0.25, delay: fireEntered ? 0.72 : 0 },
                      }
                    : INSTANT_TRANSITION
                }
                style={{ transformOrigin: `312px ${fireEndY}px` }}
              />
            </svg>
          </div>
        </motion.div>
      </FeatureCard3D>

      {/* 6. Medium Bottom-Right (5 cols): Bill Splits & SSE Trip Ledgers */}
      <FeatureCard3D delay={0.22} className="lg:col-span-5">
        <div className="flex flex-col justify-between gap-4 h-full">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <TrustSchematicMark kind="fido" className="text-[var(--ea-primary-text)]" />
                <span className="ea-eyebrow text-[var(--ea-primary-text)]">
                  Shared Workspaces
                </span>
              </div>
              <h3 className="font-heading text-[length:var(--text-subheading)] font-semibold text-[var(--ea-ink)]">
                Bill Splits &amp; Trip Ledgers
              </h3>
              <p className="text-[length:var(--text-small)] text-[var(--ea-ink-secondary)] leading-relaxed">
                Minimal settlement transfers across equal, percentage, or custom Taka shares with live SSE sync.
              </p>
            </div>
            <motion.button
              type="button"
              {...chipMotion}
              onClick={() => {
                setSettleStep((s) => {
                  const next = s === 0 ? 1 : 0;
                  if (next === 1) setSettleBurstKey((k) => k + 1);
                  return next;
                });
              }}
              className="ea-hit-expand relative shrink-0 rounded-[var(--radius-control)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--ea-ink)] hover:border-[var(--ea-border-interactive)] cursor-pointer"
            >
              <MicroBurst triggerKey={settleBurstKey} tone="emerald" radius={18} />
              {settleStep === 0 ? "Settle" : "Reset"}
            </motion.button>
          </div>

          <div className="rounded-[var(--ea-radius-md)] border border-[var(--ea-border)] bg-[var(--ea-surface-2)]/40 px-4 py-3 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-semibold text-[var(--ea-ink)]">Tariq</span>
              <AppIcon name="arrow_forward" size={16} className="text-[var(--ea-ink-muted)]" />
              <span className="font-semibold text-[var(--ea-ink)]">Nadia</span>
              <span className="truncate text-[var(--ea-ink-muted)]">· Cox’s Bazar</span>
            </div>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={settleStep}
                initial={enabled ? { opacity: 0, scale: 0.9, y: 4 } : false}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={enabled ? { opacity: 0, scale: 0.9, y: -4 } : undefined}
                transition={enabled ? SPRINGS.snappy : INSTANT_TRANSITION}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] px-2.5 py-0.5 font-semibold tabular-nums",
                  settleStep === 1
                    ? "bg-accent-emerald/15 text-[var(--ea-emerald-text)]"
                    : "bg-[var(--ea-surface)] border border-[var(--ea-border-strong)] text-[var(--ea-ink-secondary)]"
                )}
              >
                {settleStep === 1 ? (
                  <>
                    <PeakCheckSeal size={15} show />
                    <span>
                      Settled · <Money value={0} currency="BDT" decimals={0} />
                    </span>
                  </>
                ) : (
                  <>
                    <Money value={1450} currency="BDT" decimals={0} /> due
                  </>
                )}
              </motion.span>
            </AnimatePresence>
          </div>
        </div>
      </FeatureCard3D>
    </div>
  );
}
